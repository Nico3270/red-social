import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  assertSmokeDatabaseEnvironment,
  assertSmokeApplicationEnvironment,
  assertSmokeDatabaseIdentity,
} from "./smoke-database-safety.mjs";
const valid = {
  DATABASE_URL:
    "postgresql://smoke_ci:smoke_ci_only@127.0.0.1:55439/myckeo_smoke_123_1?schema=public",
  SMOKE_DB_ISOLATED: "1",
  SMOKE_RUN_ID: "123",
  SMOKE_RUN_ATTEMPT: "1",
  SMOKE_DB_PORT: "55439",
};
test("explicit disposable URL passes the preconnection gate", () => {
  assert.equal(
    assertSmokeDatabaseEnvironment(valid).name,
    "myckeo_smoke_123_1",
  );
});
for (const [name, patch] of Object.entries({
  missing: { DATABASE_URL: undefined },
  production: {
    DATABASE_URL:
      "postgresql://real_user:sentinel-secret@production.example.invalid/app",
  },
  remoteWithTestName: {
    DATABASE_URL: valid.DATABASE_URL.replace(
      "127.0.0.1",
      "remote.example.invalid",
    ),
  },
  sharedLocalDatabase: {
    DATABASE_URL: valid.DATABASE_URL.replace("myckeo_smoke_123_1", "app"),
  },
  wrongPort: { SMOKE_DB_PORT: "5432" },
  wrongRun: { SMOKE_RUN_ID: "456" },
  absentIsolation: { SMOKE_DB_ISOLATED: undefined },
  urlOverride: {
    SMOKE_DATABASE_URL:
      "postgresql://sentinel-secret@remote.example.invalid/app",
  },
  parameterOverride: {
    DATABASE_URL: valid.DATABASE_URL + "&host=production.example.invalid",
  },
  encodedSocketOverride: {
    DATABASE_URL: valid.DATABASE_URL + "&host=%2Fvar%2Frun%2Fpostgresql",
  },
})) {
  test(`rejects ${name} before any database query, without exposing URL`, async () => {
    let queries = 0;
    const client = {
      $queryRawUnsafe: async () => {
        queries++;
      },
    };
    await assert.rejects(
      assertSmokeDatabaseIdentity(client, { ...valid, ...patch }),
      (error) => {
        assert.match(error.message, /SMOKE_DATABASE_(MISSING|UNAUTHORIZED)/);
        assert.doesNotMatch(error.message, /sentinel-secret|postgresql:\/\//);
        return true;
      },
    );
    assert.equal(queries, 0);
  });
}
test("server marker, role, database and PG major must all match", async () => {
  const row = {
    database: "myckeo_smoke_123_1",
    role: "smoke_ci",
    version: "160014",
    marker: "myckeo-public-smoke:123:1",
  };
  await assertSmokeDatabaseIdentity(
    { $queryRawUnsafe: async () => [row] },
    valid,
  );
  for (const patch of [
    { marker: null },
    { role: "postgres" },
    { database: "app" },
    { version: "150000" },
    { version: undefined },
    { version: "not-a-version" },
  ]) {
    await assert.rejects(
      assertSmokeDatabaseIdentity(
        { $queryRawUnsafe: async () => [{ ...row, ...patch }] },
        valid,
      ),
      /IDENTITY_REJECTED/,
    );
  }
});
test("connection errors are redacted", async () => {
  await assert.rejects(
    assertSmokeDatabaseIdentity(
      {
        $queryRawUnsafe: async () => {
          throw new Error("sentinel-secret");
        },
      },
      valid,
    ),
    (error) => {
      assert.doesNotMatch(error.message, /sentinel-secret/);
      return true;
    },
  );
});
test("smoke env check never loads .env or falls back to SMOKE_DATABASE_URL", () => {
  const cwd = mkdtempSync(join(tmpdir(), "myckeo-smoke-safety-"));
  try {
    writeFileSync(
      join(cwd, ".env"),
      "DATABASE_URL=postgresql://sentinel-secret@production.example.invalid/app\n",
    );
    const check = fileURLToPath(new URL("./check-env.mjs", import.meta.url));
    const result = spawnSync(process.execPath, [check, "smoke"], {
      cwd,
      encoding: "utf8",
      env: { PATH: process.env.PATH, SMOKE_DATABASE_URL: valid.DATABASE_URL },
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /SMOKE_DATABASE_MISSING/);
    assert.doesNotMatch(
      result.stdout + result.stderr,
      /sentinel-secret|postgresql:\/\//,
    );
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("schema and fixture CLI entry points reject an unauthorized URL without disclosing it", () => {
  const cwd = fileURLToPath(new URL("../", import.meta.url));
  const env = {
    ...process.env,
    ...valid,
    DATABASE_URL:
      "postgresql://real_user:sentinel-secret@production.example.invalid/app",
  };
  for (const [command, args] of [
    [process.execPath, ["scripts/prepare-smoke-database.mjs"]],
    [
      process.execPath,
      ["node_modules/tsx/dist/cli.mjs", "e2e/smoke/generate-fixtures.ts"],
    ],
  ]) {
    const result = spawnSync(command, args, { cwd, env, encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(result.stdout + result.stderr, /SMOKE_DATABASE_UNAUTHORIZED/);
    assert.doesNotMatch(
      result.stdout + result.stderr,
      /sentinel-secret|postgresql:\/\//,
    );
  }
});

test("only the owned loopback app is allowed; CI never reuses another server", () => {
  assert.equal(
    assertSmokeApplicationEnvironment({}).baseURL,
    "http://127.0.0.1:3100",
  );
  for (const env of [
    { SMOKE_HOST: "remote.example.invalid" },
    { SMOKE_PORT: "3100; false" },
    { SMOKE_BASE_URL: "https://production.example.invalid" },
    { CI: "true", SMOKE_BASE_URL: "http://127.0.0.1:3100" },
    { SMOKE_BASE_URL: "http://127.0.0.1:3100" },
  ])
    assert.throws(
      () => assertSmokeApplicationEnvironment(env),
      /SMOKE_APPLICATION_UNAUTHORIZED/,
    );
});
