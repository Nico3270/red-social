const { chromium, expect } = require("@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const out = "/home/nico/myckeo-evidence/social-ui-polish-v1-20261201";
(async () => {
  const browser = await chromium.launch();
  const c = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  c.setDefaultNavigationTimeout(120000);
  c.setDefaultTimeout(20000);
  await c.addCookies([
    { name: "myckeo-consent", value: "true", domain: "localhost", path: "/" },
  ]);
  await c.addInitScript(() => {
    if (!localStorage.getItem("preferences-storage"))
      localStorage.setItem(
        "preferences-storage",
        JSON.stringify({
          state: {
            ciudad: "Tunja",
            departamento: "Boyacá",
            preferencias: [],
            secciones: [],
            seenIds: [],
            userLat: null,
            userLong: null,
          },
          version: 0,
        }),
      );
  });
  const page = await c.newPage();
  const events = [];
  const results = [];
  let products = 0;
  let release;
  let blocked;
  await page.route("**/*", async (route) => {
    const req = route.request();
    if (req.method() === "POST" && req.postData()?.startsWith('["products"')) {
      products++;
      events.push({ source: "products", page: products });
      if (products === 2) {
        const response = await route.fetch();
        blocked = true;
        await new Promise((r) => {
          release = r;
        });
        return route.fulfill({ response });
      }
    }
    return route.continue();
  });
  const run = async (name, fn) => {
    try {
      results.push({ name, status: "passed", detail: await fn() });
    } catch (e) {
      results.push({ name, status: "failed", error: String(e) });
    }
    await fs.writeFile(
      out + "/continuation-verification.json",
      JSON.stringify({ results, events }, null, 2),
    );
  };
  await run("dialog-survives-continuation-and-exposed-lanes", async () => {
    await page.goto("http://localhost:3228", { waitUntil: "networkidle" });
    await expect(page.locator("[data-feed-item-key]").first()).toBeVisible({
      timeout: 30000,
    });
    await page.waitForTimeout(1500);
    const before = await page
      .locator("[data-feed-item-key]")
      .evaluateAll((es) =>
        es.map((e) => ({
          id: e.dataset.feedItemKey,
          lane: e.closest("aside") ? "side" : "main",
        })),
      );
    await page
      .getByRole("button", {
        name: "Elegir opciones de Plato de prueba 1",
        exact: true,
      })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.evaluate(() =>
      document.querySelector("[data-feed-sentinel]").scrollIntoView(),
    );
    await expect.poll(() => blocked, { timeout: 20000 }).toBe(true);
    const dialog = await page.getByRole("dialog").elementHandle();
    release();
    await expect
      .poll(() => page.locator("[data-feed-item-key]").count())
      .toBeGreaterThan(before.length);
    assert(await dialog.evaluate((e) => e.isConnected));
    await expect(page.getByRole("dialog")).toBeVisible();
    const after = await page
      .locator("[data-feed-item-key]")
      .evaluateAll((es) =>
        es.map((e) => ({
          id: e.dataset.feedItemKey,
          lane: e.closest("aside") ? "side" : "main",
        })),
      );
    assert.equal(new Set(after.map((e) => e.id)).size, after.length);
    for (const item of before)
      assert.equal(after.find((e) => e.id === item.id)?.lane, item.lane);
    for (const lane of ["main", "side"])
      assert.deepEqual(
        after
          .filter((e) => e.lane === lane && before.some((b) => b.id === e.id))
          .map((e) => e.id),
        before.filter((e) => e.lane === lane).map((e) => e.id),
      );
    await page.keyboard.press("Escape");
    return { before, after };
  });
  if (release) release();
  await page.unroute("**/*");
  await run("city-change-and-country-continuity", async () => {
    await page.goto("http://localhost:3228", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Cambiar ubicación/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("combobox", { name: "Ciudad", exact: true }).click();
    await page.getByRole("option", { name: "Duitama", exact: true }).click();
    await page
      .getByRole("button", { name: "Actualizar Ubicación", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Descubre en Duitama", exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 15000 });
    await expect(
      page
        .locator('[data-feed-item-key^="publication-social-ui-publication-1-"]')
        .first(),
    ).toBeVisible({ timeout: 30000 });
    const state = await page.evaluate(
      () => JSON.parse(localStorage.getItem("preferences-storage")).state,
    );
    assert.equal(state.ciudad, "Duitama");
    assert.equal(state.departamento, "Boyacá");
    return {
      city: state.ciudad,
      department: state.departamento,
      geographicTiers: await page
        .locator("[data-desktop-tier]")
        .evaluateAll((es) => es.map((e) => e.dataset.desktopTier)),
    };
  });
  await browser.close();
  console.log(JSON.stringify({ results, events }, null, 2));
  if (results.some((r) => r.status === "failed")) process.exitCode = 1;
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
