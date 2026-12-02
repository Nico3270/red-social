const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
(async () => {
  const b = await chromium.launch();
  const results = [];
  for (const width of [390, 1440]) {
    const c = await b.newContext({
      viewport: { width, height: 1000 },
      reducedMotion: "reduce",
    });
    await c.addCookies([
      { name: "myckeo-consent", value: "false", url: "http://127.0.0.1:3236" },
    ]);
    await c.route("**/*", (r) =>
      new URL(r.request().url()).origin === "http://127.0.0.1:3236"
        ? r.continue()
        : r.abort(),
    );
    const p = await c.newPage();
    const session = p.waitForResponse((r) =>
      r.url().endsWith("/api/auth/session"),
    );
    await p.goto("http://127.0.0.1:3236/producto/zenshorts-review-local");
    await session;
    const card = p
      .locator(
        'section[aria-label="Más productos del negocio"] [data-product-variant]',
      )
      .filter({ has: p.locator('a[href^="/producto/product-review-multi"]') });
    const trigger = card.getByRole("button", {
      name: "Elegir opciones de Artículo de ensayo · multi",
    });
    await trigger.click();
    const d = p.getByRole("dialog");
    await expect(d).toBeVisible();
    expect(
      await d.evaluate((el) => el.contains(document.elementFromPoint(30, 30))),
    ).toBe(true);
    for (let i = 0; i < 8; i++) {
      await p.keyboard.press("Tab");
      expect(
        await d.evaluate((el) => el.contains(document.activeElement)),
      ).toBe(true);
    }
    await p.keyboard.press("Escape");
    await expect(d).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await trigger.click();
    await d.getByRole("button", { name: /^M\s/ }).click();
    await d
      .getByRole("button", { name: "Agregar al carrito", exact: true })
      .click();
    const lines = await p.evaluate(() =>
      Object.values(
        JSON.parse(localStorage.getItem("carro_negocios")).state.carts,
      ).flat(),
    );
    expect(lines).toEqual([
      expect.objectContaining({
        productVariantId: "product-review-multi-1",
        precio: 31000,
        cantidad: 1,
      }),
    ]);
    results.push({
      width,
      status: "passed",
      overlayAboveHeader: true,
      focusContained: true,
      focusRestored: true,
      variantPrice: 31000,
    });
    await c.close();
  }
  await fs.writeFile(
    "/tmp/myckeo-product-combined-evidence/recommendations.json",
    JSON.stringify(results, null, 2),
  );
  await b.close();
  console.log("Recommendation dialogs and commerce passed at 390 and 1440");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
