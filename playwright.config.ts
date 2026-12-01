import { defineConfig, devices } from "@playwright/test";

import {
  assertSmokeDatabaseEnvironment,
  assertSmokeApplicationEnvironment,
} from "./scripts/smoke-database-safety.mjs";
assertSmokeDatabaseEnvironment();
const { host, port, baseURL } = assertSmokeApplicationEnvironment();

export default defineConfig({
  testDir: "./e2e/smoke",
  testMatch: ["**/*.spec.ts"],
  testIgnore: ["**/.generated/**", "**/lib/**", "**/generate-fixtures.ts"],
  fullyParallel: false,
  workers: process.env.CI ? 1 : undefined,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: [
    ["list"],
    ["html", { open: "never" }],
    ["json", { outputFile: "test-results/playwright/results.json" }],
  ],
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  outputDir: "test-results/playwright",
  use: {
    baseURL,
    serviceWorkers: "block",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: {
    command: `pnpm exec next dev --hostname ${host} --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 180_000,
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
      },
    },
  ],
});
