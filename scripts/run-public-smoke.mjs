import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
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
    { stdio: "inherit", env: process.env },
  );
  if (result.status !== 0) process.exitCode = result.status || 1;
  else {
    const { stats } = JSON.parse(
      readFileSync("test-results/playwright/results.json", "utf8"),
    );
    if (
      !stats ||
      stats.expected < 1 ||
      stats.skipped !== 0 ||
      stats.unexpected !== 0
    ) {
      throw new Error(
        "SMOKE_COVERAGE_INCOMPLETE: missing, failed or skipped tests cannot pass public smoke.",
      );
    }
    console.log(
      `[smoke] passed=${stats.expected}, failed=${stats.unexpected}, skipped=${stats.skipped}, flaky=${stats.flaky}`,
    );
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
