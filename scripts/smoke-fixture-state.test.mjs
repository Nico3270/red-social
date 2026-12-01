import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fingerprintSmokeDatabase,
  verifySmokeFixtureState,
} from "./smoke-fixture-state.mjs";
const identity = {
  name: "myckeo_smoke_123_1",
  marker: "myckeo-public-smoke:123:1",
};
const actual = {
  digest: "a".repeat(64),
  contentDigest: "c".repeat(64),
  counts: { Negocio: 3, Product: 7 },
};
const saved = {
  version: 1,
  database: identity.name,
  marker: identity.marker,
  ...actual,
};

test("exact recorded state can be reused without mutations", () => {
  assert.doesNotThrow(() => verifySmokeFixtureState(saved, identity, actual));
});
test("missing, malformed or foreign state is rejected", () => {
  for (const state of [
    null,
    {},
    { ...saved, version: 0 },
    { ...saved, database: "shared" },
    { ...saved, marker: "other-run" },
    { ...saved, digest: "not-a-digest" },
    { ...saved, contentDigest: undefined },
  ]) {
    assert.throws(
      () => verifySmokeFixtureState(state, identity, actual),
      /SMOKE_FIXTURE_STATE_REJECTED/,
    );
  }
});
test("changed values or additional rows cannot be silently reused or reset", () => {
  assert.throws(
    () =>
      verifySmokeFixtureState(saved, identity, {
        ...actual,
        digest: "b".repeat(64),
      }),
    /STATE_REJECTED/,
  );
  assert.throws(
    () =>
      verifySmokeFixtureState(saved, identity, {
        ...actual,
        counts: { ...actual.counts, Order: 1 },
      }),
    /STATE_REJECTED/,
  );
});
test("fingerprint covers every public table using read-only SQL and escaped identifiers", async () => {
  const queries = [];
  const tx = {
    $queryRawUnsafe: async (sql) => {
      queries.push(sql);
      if (sql.includes("pg_tables"))
        return [{ tablename: 'Odd"Table' }, { tablename: "Product" }];
      return [{ rows: [{ id: "synthetic" }] }];
    },
  };
  const first = await fingerprintSmokeDatabase(tx);
  const second = await fingerprintSmokeDatabase(tx);
  assert.deepEqual(first, second);
  assert.deepEqual(first.counts, { 'Odd"Table': 1, Product: 1 });
  assert.match(queries[1], /public\."Odd""Table"/);
  assert.ok(queries.every((sql) => sql.trimStart().startsWith("SELECT")));
  assert.ok(
    queries.every(
      (sql) => !/\b(INSERT|UPDATE|DELETE|TRUNCATE|DROP)\b/.test(sql),
    ),
  );
});

// The full digest detects every write; only the cross-run content digest excludes
// generated timestamps, so it can establish reproducibility across fresh databases.
test("timestamps differ across fresh runs while semantic fixture content stays identical", async () => {
  let timestamp = "2026-01-01";
  const tx = {
    $queryRawUnsafe: async (sql) =>
      sql.includes("pg_tables")
        ? [{ tablename: "Product" }]
        : [
            {
              rows: [
                {
                  id: "smoke-product",
                  createdAt: timestamp,
                  updatedAt: timestamp,
                  slug: "smoke-product",
                },
              ],
            },
          ],
  };
  const first = await fingerprintSmokeDatabase(tx);
  timestamp = "2026-01-02";
  const second = await fingerprintSmokeDatabase(tx);
  assert.notEqual(first.digest, second.digest);
  assert.equal(first.contentDigest, second.contentDigest);
  assert.throws(
    () =>
      verifySmokeFixtureState(
        {
          version: 1,
          database: identity.name,
          marker: identity.marker,
          ...first,
        },
        identity,
        second,
      ),
    /STATE_REJECTED/,
  );
});
