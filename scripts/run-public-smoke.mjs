import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { assertSmokeReport } from "./smoke-results.mjs";
import { smokeProcessEnvironment } from "./smoke-process-env.mjs";
import {
  assertSmokeDatabaseEnvironment,
  assertSmokeApplicationEnvironment,
} from "./smoke-database-safety.mjs";

try {
  assertSmokeDatabaseEnvironment();
  assertSmokeApplicationEnvironment();
  const result = spawnSync(
    "pnpm",
    [
      "exec",
      "playwright",
      "test",
      "--config=playwright.config.ts",
      ...process.argv.slice(2),
    ],
    { stdio: "inherit", env: smokeProcessEnvironment() },
  );
  if (result.status !== 0) process.exitCode = result.status || 1;
  else {
    const report = JSON.parse(
      readFileSync("test-results/playwright/results.json", "utf8"),
    );
    assertSmokeReport(report, process.env.SMOKE_EXPECTED_TESTS ?? "14");
    const { stats } = report;
    console.log(
      `[smoke] passed=${stats.expected}, failed=${stats.unexpected}, skipped=${stats.skipped}, flaky=${stats.flaky}`,
    );
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
