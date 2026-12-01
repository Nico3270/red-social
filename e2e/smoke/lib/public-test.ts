import { test as base, expect } from "@playwright/test";
import {
  observeBrowserSessions,
  waitForAnonymousSession,
} from "./session-observer";
export type { Page } from "@playwright/test";
export { expect };

// Public smoke may inspect contact URLs, but must never contact external services.
export const test = base.extend<{
  publicNetworkIsolation: void;
  flowEvidence: void;
}>({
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
  flowEvidence: [
    async ({ page, baseURL }, use, info) => {
      const browserSessions = observeBrowserSessions(page);
      const pageErrors: string[] = [];
      const consoleMessages: Array<{ level: string; message: string }> = [];
      const serverErrors: Array<{ path: string; status: number }> = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));
      page.on("console", (message) => {
        if (["error", "warning"].includes(message.type()))
          consoleMessages.push({
            level: message.type(),
            message: message.text(),
          });
      });
      page.on("response", (response) => {
        const url = new URL(response.url());
        if (url.origin === baseURL && response.status() >= 500)
          serverErrors.push({ path: url.pathname, status: response.status() });
      });
      await use();
      if (!page.isClosed()) {
        if (info.status === "passed") await waitForAnonymousSession(page);
        const response = await page.request.get(`${baseURL}/api/auth/session`);
        const session = {
          status: response.status(),
          anonymous: response.ok() && (await response.json()) === null,
        };
        await info.attach("public-flow.json", {
          body: JSON.stringify(
            {
              url: page.url(),
              session,
              browserSessions: {
                completed: browserSessions.completed,
                failed: browserSessions.failed,
                pending: browserSessions.pending.size,
              },
              pageErrors,
              serverErrors,
              consoleMessages,
            },
            null,
            2,
          ),
          contentType: "application/json",
        });
        await info.attach("completed-view", {
          body: await page.screenshot(),
          contentType: "image/png",
        });
        if (info.status === "passed") {
          expect(session).toEqual({ status: 200, anonymous: true });
          expect(pageErrors).toEqual([]);
          expect(serverErrors).toEqual([]);
        }
      }
    },
    { auto: true },
  ],
});
