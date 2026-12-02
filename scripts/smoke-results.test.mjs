import { test } from "node:test";
import assert from "node:assert/strict";
import { assertSmokeResults } from "./smoke-results.mjs";
const green = { expected: 16, unexpected: 0, skipped: 0, flaky: 0 };
test("accepts the complete sixteen-case suite", () =>
  assert.doesNotThrow(() => assertSmokeResults(green)));
test("a real failure or an all-skipped/listed run cannot pass", () => {
  for (const stats of [
    { ...green, expected: 15, unexpected: 1 },
    { ...green, expected: 0, skipped: 16 },
  ])
    assert.throws(() => assertSmokeResults(stats), /COVERAGE_INCOMPLETE/);
});
test("a test recovered by retries is still rejected as flaky", () =>
  assert.throws(
    () => assertSmokeResults({ ...green, expected: 15, flaky: 1 }),
    /COVERAGE_INCOMPLETE/,
  ));
test("missing reports, fewer cases and invalid counts are rejected", () => {
  for (const stats of [
    undefined,
    {},
    { ...green, expected: 15 },
    { ...green, expected: 14 },
  ])
    assert.throws(() => assertSmokeResults(stats), /COVERAGE_INCOMPLETE/);
  for (const count of ["invalid", "0", "-1", "1.2"])
    assert.throws(
      () => assertSmokeResults(green, count),
      /COVERAGE_INCOMPLETE/,
    );
});
test("individual validation must explicitly require exactly one selected case", () => {
  assert.doesNotThrow(() => assertSmokeResults({ ...green, expected: 1 }, "1"));
  assert.throws(() => assertSmokeResults(green, "1"), /COVERAGE_INCOMPLETE/);
});

test("native case results must pass, regardless of expected-failure annotations", async () => {
  const { assertSmokeReport } = await import("./smoke-results.mjs");
  const passed = {
    expectedStatus: "passed",
    status: "expected",
    results: [{ status: "passed" }],
  };
  const report = {
    stats: { ...green, expected: 1 },
    suites: [{ suites: [{ specs: [{ tests: [passed] }] }] }],
  };
  assert.doesNotThrow(() => assertSmokeReport(report, "1"));
  const annotated = structuredClone(report);
  annotated.suites[0].suites[0].specs[0].tests[0] = {
    expectedStatus: "failed",
    status: "expected",
    results: [{ status: "failed" }],
  };
  assert.throws(
    () => assertSmokeReport(annotated, "1"),
    /CASE_STATUS_REJECTED/,
  );
});
test("green aggregate counts cannot hide absent or interrupted case results", async () => {
  const { assertSmokeReport } = await import("./smoke-results.mjs");
  assert.throws(
    () => assertSmokeReport({ stats: green, suites: [] }),
    /CASE_STATUS_REJECTED/,
  );
  const interrupted = {
    stats: { ...green, expected: 1 },
    suites: [
      {
        specs: [
          {
            tests: [
              {
                expectedStatus: "passed",
                status: "expected",
                results: [{ status: "interrupted" }],
              },
            ],
          },
        ],
      },
    ],
  };
  assert.throws(
    () => assertSmokeReport(interrupted, "1"),
    /CASE_STATUS_REJECTED/,
  );
});
