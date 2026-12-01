import { expect, type Page, type Request } from "@playwright/test";

type SessionResult = { status: number; anonymous: boolean };
interface Sessions {
  pending: Set<Request>;
  completed: SessionResult[];
  failed: string[];
}
const observations = new WeakMap<Page, Sessions>();

export function observeBrowserSessions(page: Page) {
  const state: Sessions = { pending: new Set(), completed: [], failed: [] };
  observations.set(page, state);
  const isSession = (request: Request) =>
    new URL(request.url()).pathname === "/api/auth/session";
  page.on("request", (request) => {
    if (isSession(request)) state.pending.add(request);
  });
  page.on("requestfailed", (request) => {
    if (!isSession(request)) return;
    state.failed.push(request.failure()?.errorText ?? "session request failed");
    state.pending.delete(request);
  });
  page.on("requestfinished", async (request) => {
    if (!isSession(request)) return;
    try {
      const response = await request.response();
      state.completed.push({
        status: response?.status() ?? 0,
        anonymous: !!response?.ok() && (await response.json()) === null,
      });
    } catch {
      state.failed.push("session response unavailable");
    } finally {
      state.pending.delete(request);
    }
  });
  return state;
}

export async function waitForAnonymousSession(page: Page, afterCount = 0) {
  const state = observations.get(page);
  if (!state) throw new Error("Smoke session observer is required.");
  await expect.poll(() => state.completed.length).toBeGreaterThan(afterCount);
  await expect.poll(() => state.pending.size).toBe(0);
  expect(state.failed).toEqual([]);
  for (const response of state.completed)
    expect(response).toEqual({ status: 200, anonymous: true });
}

export async function reloadPublicPage(page: Page) {
  await waitForAnonymousSession(page);
  const before = observations.get(page)!.completed.length;
  await page.reload();
  await waitForAnonymousSession(page, before);
}
