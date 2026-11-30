const { defineConfig } = require("@playwright/test");
module.exports = defineConfig({
  testDir: __dirname,
  testMatch: ["flows.spec.cjs", "generic.spec.cjs", "rails.spec.cjs"],
  workers: 1,
  timeout: 120000,
  expect: {timeout: 30000},
  reporter: "list",
  outputDir: process.env.PROFILE_REVIEW_DIR
    ? process.env.PROFILE_REVIEW_DIR + "/playwright"
    : "../../test-results/business-profile-premium/playwright",
  use: {
    headless: true,
    launchOptions: {
      executablePath:
        process.env.PROFILE_TEST_BROWSER ||
        "/home/nico/.cache/ms-playwright/chromium-1193/chrome-linux/chrome",
    },
  },
});
