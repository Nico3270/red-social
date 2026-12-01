const { chromium, expect } = require("@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const root = "/home/nico/myckeo-evidence/social-ui-polish-v1-20261201";
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  c.setDefaultNavigationTimeout(120000);
  await c.addCookies([
    { name: "myckeo-consent", value: "true", domain: "localhost", path: "/" },
  ]);
  await c.addInitScript(() => {
    if (localStorage.getItem("preferences-storage")) return;
    const products = [
      ...Array.from(
        { length: 19 },
        (_, i) => `product-social-ui-product-0-${String(i).padStart(2, "0")}`,
      ),
      ...Array.from(
        { length: 3 },
        (_, i) => `product-social-ui-product-1-${String(i).padStart(2, "0")}`,
      ),
      ...Array.from(
        { length: 3 },
        (_, i) => `product-social-ui-product-2-${String(i).padStart(2, "0")}`,
      ),
    ];
    const ids = [
      ...products,
      "pub-social-ui-publication-0-0",
      "pub-social-ui-publication-0-1",
    ];
    localStorage.setItem(
      "preferences-storage",
      JSON.stringify({
        version: 1,
        state: {
          ciudad: "Tunja",
          departamento: "Boyacá",
          preferencias: [],
          secciones: [],
          seenIds: ids,
          seenHistory: ids.map((id) => ({ id, at: Date.now() })),
          legacySeenIds: [],
          userLat: null,
          userLong: null,
        },
      }),
    );
  });
  const p = await c.newPage();
  const results = [];
  const run = async (name, fn) => {
    try {
      results.push({ name, status: "passed", detail: await fn() });
    } catch (e) {
      results.push({ name, status: "failed", error: String(e) });
      await p
        .screenshot({
          path: root + "/failed-" + name + ".png",
          animations: "disabled",
        })
        .catch(() => {});
    }
    await fs.writeFile(
      root + "/edge-verification.json",
      JSON.stringify({ results }, null, 2),
    );
  };
  await run("all-commerce-seen-recovers-per-source", async () => {
    await p.goto("http://localhost:3228", { waitUntil: "domcontentloaded" });
    await expect(
      p.locator('[data-feed-item-key^="product-"]').first(),
    ).toBeVisible({ timeout: 30000 });
    await expect(
      p.locator('[data-feed-item-key^="publication-"]').first(),
    ).toBeVisible();
    await p
      .getByRole("button", { name: "Cambiar a pestaña Productos", exact: true })
      .click();
    await expect(
      p.locator('[data-feed-item-key="product-social-ui-product-0-00"]'),
    ).toBeVisible({ timeout: 30000 });
    const history = await p.evaluate(
      () => JSON.parse(localStorage.getItem("preferences-storage")).state,
    );
    assert(history.seenIds.includes("pub-social-ui-publication-0-0"));
    assert(history.seenIds.includes("product-social-ui-product-2-02"));
    return { recovered: true, historyPreserved: true };
  });
  const fixture = JSON.parse(
    await fs.readFile(root + "/section-fixture.json", "utf8"),
  );
  await run("valid-section-direct-entry", async () => {
    await p.goto(
      `http://localhost:3228/perfil/${fixture.slug}?section=${fixture.section}`,
      { waitUntil: "domcontentloaded" },
    );
    await expect(
      p.getByRole("button", { name: "Productos", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      p.getByRole("button", { name: fixture.sectionName, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      p.locator('a[href*="/producto/social-ui-section-product-0"]').first(),
    ).toBeVisible();
    assert.equal(
      await p
        .locator('a[href*="/producto/social-ui-section-product-1"]')
        .count(),
      0,
    );
    return fixture;
  });
  await run("subgroup-and-native-history", async () => {
    await p.goto(
      `http://localhost:3228/perfil/${fixture.slug}?group=${fixture.child}`,
      { waitUntil: "domcontentloaded" },
    );
    await expect(
      p.getByRole("button", { name: "Productos", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect
      .poll(
        async () =>
          p
            .locator('a[href*="/producto/social-ui-section-product-0"]')
            .first()
            .getAttribute("href"),
        { timeout: 20000 },
      )
      .toContain("group=" + fixture.child);
    await p.getByRole("button", { name: "Inicio", exact: true }).click();
    await expect(p.locator("[data-profile-home]")).toBeVisible();
    await expect(p).toHaveURL(/tab=inicio/);
    await p.goBack({ waitUntil: "domcontentloaded" });
    await expect(
      p.getByRole("button", { name: "Productos", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(p).toHaveURL(new RegExp("group=" + fixture.child));
    return { group: fixture.child, history: true };
  });
  await b.close();
  console.log(JSON.stringify({ results }, null, 2));
  if (results.some((r) => r.status === "failed")) process.exitCode = 1;
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
