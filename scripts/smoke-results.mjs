export function assertSmokeResults(stats, expectedCount = "14") {
  const expected = Number(expectedCount);
  if (
    !Number.isInteger(expected) ||
    expected < 1 ||
    !stats ||
    stats.expected !== expected ||
    stats.unexpected !== 0 ||
    stats.skipped !== 0 ||
    stats.flaky !== 0
  ) {
    throw new Error(
      "SMOKE_COVERAGE_INCOMPLETE: expected every selected case to pass without skips, failures or flakes.",
    );
  }
}

export function assertSmokeReport(report, expectedCount = "14") {
  assertSmokeResults(report?.stats, expectedCount);
  const tests = [];
  const visit = (suites) => {
    for (const suite of suites ?? []) {
      for (const spec of suite.specs ?? []) tests.push(...(spec.tests ?? []));
      visit(suite.suites);
    }
  };
  visit(report.suites);
  if (
    tests.length !== Number(expectedCount) ||
    tests.some(
      (test) =>
        test.expectedStatus !== "passed" ||
        test.status !== "expected" ||
        !test.results?.length ||
        test.results.some((result) => result.status !== "passed"),
    )
  ) {
    throw new Error(
      "SMOKE_CASE_STATUS_REJECTED: each case must actually pass; expected-failure annotations cannot satisfy smoke coverage.",
    );
  }
}
