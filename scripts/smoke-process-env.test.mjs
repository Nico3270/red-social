import { test } from "node:test";
import assert from "node:assert/strict";
import { smokeProcessEnvironment } from "./smoke-process-env.mjs";

const valid = {
  DATABASE_URL: "postgresql://smoke_ci:smoke_ci_only@127.0.0.1:5432/myckeo_smoke_123_1?schema=public",
  SMOKE_DB_ISOLATED: "1", SMOKE_RUN_ID: "123", SMOKE_RUN_ATTEMPT: "1",
  SMOKE_DB_PORT: "5432", SMOKE_HOST: "127.0.0.1", SMOKE_PORT: "3217",
  PATH: "/usr/bin", HOME: "/tmp/smoke-home",
};

test("build and browser runner inherit only platform paths and verified smoke values", () => {
  const env = smokeProcessEnvironment({
    ...valid, OPENAI_API_KEY: "forbidden-shell-value", AUTH_SECRET: "forbidden-shell-value",
    MYCKEO_ADMIN_KEY: "forbidden-shell-value", BREVO_API_KEY: "forbidden-shell-value",
    AWS_SECRET_ACCESS_KEY: "forbidden-shell-value", NODE_OPTIONS: "--require=/tmp/injected.cjs",
    SITE_URL: "https://untrusted.invalid", SMOKE_EXPECTED_TESTS: "14",
  });
  assert.equal(env.DATABASE_URL, valid.DATABASE_URL);
  assert.equal(env.AUTH_URL, "http://127.0.0.1:3217");
  assert.equal(env.SMOKE_EXPECTED_TESTS, "14");
  assert.equal(env.PATH, valid.PATH);
  assert.equal(env.CI, "true");
  assert.equal(env.NODE_OPTIONS, undefined);
  assert.equal(env.BREVO_API_KEY, undefined);
  assert.equal(env.SITE_URL, undefined);
  assert.doesNotMatch(JSON.stringify(env), /forbidden-shell-value/);
});

test("process environment creation rejects missing and unauthorized database URLs", () => {
  assert.throws(() => smokeProcessEnvironment({ ...valid, DATABASE_URL: undefined }));
  assert.throws(() => smokeProcessEnvironment({ ...valid, DATABASE_URL: "postgresql://user:synthetic@remote.invalid/production" }));
  assert.throws(() => smokeProcessEnvironment({ ...valid, SMOKE_BASE_URL: "https://remote.invalid" }));
});
