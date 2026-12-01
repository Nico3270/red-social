import { test as base, expect } from "@playwright/test";
export type { Page } from "@playwright/test";
export { expect };

// Public smoke may inspect contact URLs, but must never contact external services.
export const test = base.extend<{ publicNetworkIsolation: void }>({
  publicNetworkIsolation: [
    async ({ context, baseURL }, use) => {
      const origin = new URL(baseURL!).origin;
      await context.route("**/*", async (route) => {
        if (new URL(route.request().url()).origin === origin)
          await route.continue();
        else await route.abort("blockedbyclient");
      });
      await use();
    },
    { auto: true },
  ],
});
