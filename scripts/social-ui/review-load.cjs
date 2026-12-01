// Focal check only: timing gap in the original evidence. No account or writes.
const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
const path = require("node:path");
const root = "/home/nico/myckeo-evidence/social-ui-polish-v1-20261201";
const phase = process.argv[2] || "after";
(async () => {
  const browser = await chromium.launch();
  const runs = [];
  for (const scenario of phase === "before"
    ? ["normal", "secondary-5000"]
    : ["normal", "secondary-5000", "secondary-timeout"]) {
    const delay =
      scenario === "normal" ? 0 : scenario === "secondary-5000" ? 5000 : 13000;
    const c = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: "reduce",
    });
    await c.addCookies([
      { name: "myckeo-consent", value: "true", domain: "localhost", path: "/" },
    ]);
    await c.addInitScript(() => {
      localStorage.setItem(
        "preferences-storage",
        JSON.stringify({
          version: 1,
          state: {
            ciudad: "Tunja",
            departamento: "Boyacá",
            preferencias: [],
            secciones: [],
            seenIds: [],
            seenHistory: [],
            legacySeenIds: [],
            userLat: null,
            userLong: null,
          },
        }),
      );
      window.__loadTrace = [];
      const log = (event, extra = {}) =>
        window.__loadTrace.push({ event, at: performance.now(), ...extra });
      const original = setTimeout;
      window.setTimeout = function (fn, ms, ...args) {
        if (ms !== 12000) return original(fn, ms, ...args);
        log("deadline-start");
        return original(() => {
          log("deadline-fired");
          fn(...args);
        }, ms);
      };
      let nav = false,
        first = false;
      const visible = (e) => {
        const r = e.getBoundingClientRect();
        let opacity = 1;
        for (let p = e; p && p !== document.body; p = p.parentElement)
          opacity *= Number(getComputedStyle(p).opacity);
        return (
          r.height > 0 && r.top < innerHeight && r.bottom > 0 && opacity > 0.8
        );
      };
      const tick = () => {
        const n = document.querySelector("[data-discovery-navigation]");
        if (!nav && n && visible(n)) {
          nav = true;
          log("navigation-visible");
        }
        const card = [
          ...document.querySelectorAll("[data-feed-item-key]"),
        ].find(visible);
        if (!first && card) {
          first = true;
          log("first-useful-visible", { id: card.dataset.feedItemKey });
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const p = await c.newPage();
    const network = [];
    let serviceReleased = false;
    const start = Date.now();
    p.on("request", (r) => {
      if (r.method() === "POST") {
        try {
          const a = JSON.parse(r.postData());
          if (
            ["publications", "products", "services", "businesses"].includes(
              a[0],
            )
          )
            network.push({
              event: "request",
              source: a[0],
              at: Date.now() - start,
            });
        } catch {}
      }
    });
    if (delay)
      await p.route("**/*", async (route) => {
        const r = route.request();
        if (r.method() === "POST" && r.postData()?.startsWith('["services"')) {
          const response = await route.fetch();
          network.push({
            event: "server-response-buffered",
            source: "services",
            at: Date.now() - start,
          });
          await new Promise((r) => setTimeout(r, delay));
          serviceReleased = true;
          network.push({
            event: "response-released",
            source: "services",
            at: Date.now() - start,
          });
          return route.fulfill({ response });
        }
        return route.continue();
      });
    await p.goto("http://localhost:3228/", {
      waitUntil: "domcontentloaded",
      timeout: 120000,
    });
    await expect(p.locator("[data-feed-item-key]").first()).toBeVisible({
      timeout: 25000,
    });
    await p.waitForTimeout(350);
    const card = p.locator('[data-feed-item-key^="publication-"]').first();
    const handle = await card.elementHandle();
    const before = await card.boundingBox();
    const beforeScroll = await p.evaluate(() => scrollY);
    let dialog;
    let lateErrorGeometry = null;
    if (phase === "after" && scenario === "secondary-timeout") {
      await p
        .getByRole("button", { name: "Abrir publicación", exact: true })
        .first()
        .click();
      await expect(p.getByRole("dialog")).toBeVisible();
      dialog = await p.getByRole("dialog").elementHandle();
      await expect(
        p.getByRole("alert").filter({ hasText: "No pudimos cargar" }),
      ).toBeAttached({ timeout: 15000 });
      const after = await card.boundingBox();
      lateErrorGeometry = {
        before,
        after,
        scrollY: await p.evaluate(() => scrollY),
      };
      await p.evaluate(() =>
        window.__loadTrace.push({
          event: "late-error-observed",
          at: performance.now(),
        }),
      );
      expect(await handle.evaluate((e) => e.isConnected)).toBe(true);
      expect(Math.abs(after.y - before.y)).toBeLessThan(1);
      expect(Math.abs(after.width - before.width)).toBeLessThan(1);
      expect(await dialog.evaluate((e) => e.isConnected)).toBe(true);
      await p.screenshot({
        path: path.join(root, "after", "load-timeout-dialog.png"),
        animations: "disabled",
      });
      await p.keyboard.press("Escape");
      await expect.poll(() => serviceReleased, { timeout: 5000 }).toBe(true);
      await p.unroute("**/*");
      await p.evaluate(() =>
        window.__loadTrace.push({
          event: "retry-requested",
          at: performance.now(),
        }),
      );
      await p
        .getByRole("button", { name: "Volver a intentar", exact: true })
        .click();
      await expect(
        p.getByRole("alert").filter({ hasText: "No pudimos cargar" }),
      ).toHaveCount(0, { timeout: 8000 });
      await p.waitForTimeout(500);
      expect(await handle.evaluate((e) => e.isConnected)).toBe(true);
    }
    await expect
      .poll(() => (delay ? serviceReleased : true), { timeout: 15000 })
      .toBe(true);
    await p.waitForTimeout(700);
    const trace = await p.evaluate(() => window.__loadTrace);
    const cards = await p
      .locator("[data-feed-item-key]")
      .evaluateAll((es) =>
        es.map((e) => ({
          id: e.dataset.feedItemKey,
          lane: e.closest("aside") ? "side" : "main",
        })),
      );
    expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);
    runs.push({
      phase,
      scenario,
      injectedDelayMs: delay,
      trace,
      network,
      cardBefore: before,
      cardAfter: await card.boundingBox(),
      beforeScroll,
      afterScroll: await p.evaluate(() => scrollY),
      lateErrorGeometry,
      dialogPreserved: !!dialog,
      cards,
      clock:
        "trace: performance.now since document navigation; network: wall ms since just before goto",
    });
    await fs.writeFile(
      path.join(root, `load-${phase}.json`),
      JSON.stringify(runs, null, 2),
    );
    await c.close();
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
