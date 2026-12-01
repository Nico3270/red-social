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
  const p = await c.newPage();
  const results = [];
  const run = async (name, fn) => {
    try {
      results.push({ name, status: "passed", detail: await fn() });
    } catch (e) {
      results.push({ name, status: "failed", error: String(e) });
    }
    await fs.writeFile(
      root + "/commerce-verification.json",
      JSON.stringify({ results }, null, 2),
    );
  };
  const urls = () =>
    p
      .locator('a[href*="/producto/"]')
      .evaluateAll((es) => [...new Set(es.map((e) => e.getAttribute("href")))]);
  await run("complete-inventory-group-union-and-ungrouped", async () => {
    await p.goto("http://localhost:3228/perfil/social-ui-0?tab=productos", {
      waitUntil: "networkidle",
    });
    const all = await urls();
    assert.equal(all.length, 19);
    const groups = [];
    for (const [index, name] of [
      "Platos fuertes",
      "Bebidas",
      "Postres",
      "Entradas",
    ].entries()) {
      await p
        .locator('[data-testid="restaurant-group-nav"]')
        .getByRole("button", { name, exact: true })
        .click();
      await expect
        .poll(
          async () =>
            (await urls()).filter(
              (h) =>
                new URL(h, "http://localhost:3228").searchParams.get(
                  "group",
                ) === `grupo-${index}`,
            ).length,
          { timeout: 15000 },
        )
        .toBeGreaterThan(0);
      groups.push({
        name,
        products: (await urls())
          .filter(
            (h) =>
              new URL(h, "http://localhost:3228").searchParams.get("group") ===
              `grupo-${index}`,
          )
          .map((h) => new URL(h, "http://localhost:3228").pathname),
      });
    }
    const assigned = new Set(groups.flatMap((g) => g.products));
    const ungrouped = all
      .map((h) => new URL(h, "http://localhost:3228").pathname)
      .filter((h) => !assigned.has(h));
    assert.equal(assigned.size, 13);
    assert.equal(ungrouped.length, 6);
    return { all: all.length, groups, ungrouped };
  });
  await run("variant-price-and-local-cart-only", async () => {
    await p.goto("http://localhost:3228/perfil/social-ui-0?tab=productos", {
      waitUntil: "networkidle",
    });
    await p
      .getByRole("button", {
        name: "Elegir opciones de Plato de prueba 1",
        exact: true,
      })
      .click();
    const d = p.getByRole("dialog");
    await expect(d).toBeVisible();
    await d.getByRole("button", { name: /Grande/ }).click();
    await expect(
      d.getByText("$ 15.000", { exact: true }).first(),
    ).toBeVisible();
    await d
      .getByRole("button", { name: "Agregar al carrito", exact: true })
      .click();
    await expect(d).toHaveCount(0);
    const cart = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("carro_negocios")),
    );
    assert(JSON.stringify(cart).includes("Grande"));
    assert(JSON.stringify(cart).includes("15000"));
    await p.reload({ waitUntil: "networkidle" });
    assert.equal(
      (await p.evaluate(
        () =>
          JSON.parse(localStorage.getItem("carro_negocios")).state.products
            ?.length ??
          Object.keys(JSON.parse(localStorage.getItem("carro_negocios")).state)
            .length,
      )) > 0,
      true,
    );
    return {
      price: 15000,
      variant: "Grande",
      persisted: true,
      orderSubmitted: false,
    };
  });
  await run("product-detail-http-and-favorite", async () => {
    const response = await p.goto(
      "http://localhost:3228/producto/social-ui-product-0-00",
      { waitUntil: "networkidle" },
    );
    assert.equal(response.status(), 200);
    assert(
      (await p
        .getByRole("heading", { name: "Plato de prueba 1", exact: true })
        .count()) > 0,
    );
    const favorite = p
      .getByRole("button", {
        name: "Guardar Plato de prueba 1 en favoritos",
        exact: true,
      })
      .first();
    await expect(favorite).toHaveAttribute("aria-pressed", "false");
    await favorite.click();
    await expect(favorite).toHaveAttribute("aria-pressed", "true");
    const canonical = await p
      .locator('link[rel="canonical"]')
      .getAttribute("href");
    assert(canonical.endsWith("/producto/social-ui-product-0-00"));
    return { http: response.status(), canonical };
  });
  await b.close();
  console.log(JSON.stringify({ results }, null, 2));
  if (results.some((r) => r.status === "failed")) process.exitCode = 1;
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
