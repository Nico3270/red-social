const { chromium, expect } = require("@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const root = "/home/nico/myckeo-evidence/social-ui-polish-v1-20261201";
(async () => {
  const b = await chromium.launch();
  const results = [];
  const metrics = [];
  const c = await b.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  c.setDefaultNavigationTimeout(120000);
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
  const p = await c.newPage();
  const run = async (name, fn) => {
    try {
      results.push({ name, status: "passed", detail: await fn() });
    } catch (e) {
      results.push({ name, status: "failed", error: String(e) });
    }
    await fs.writeFile(
      root + "/layout-verification.json",
      JSON.stringify({ results, metrics }, null, 2),
    );
  };
  await run("layout-boundaries-and-widths", async () => {
    for (const width of [
      320, 390, 430, 639, 640, 768, 769, 1023, 1024, 1279, 1280, 1439, 1440,
      1920,
    ]) {
      await p.setViewportSize({ width, height: 1000 });
      for (const route of ["/", "/perfil/social-ui-0"]) {
        await p.goto("http://localhost:3228" + route, {
          waitUntil: "domcontentloaded",
        });
        await expect(
          p
            .locator(
              route === "/" ? "[data-feed-item-key]" : "[data-profile-home]",
            )
            .first(),
        ).toBeVisible({ timeout: 30000 });
        await p.waitForTimeout(300);
        const m = await p.evaluate(() => {
          const box = (s) => {
            const e = document.querySelector(s);
            if (!e) return null;
            const r = e.getBoundingClientRect();
            return { x: r.x, y: r.y, width: r.width, height: r.height };
          };
          return {
            url: location.pathname,
            viewport: innerWidth,
            scale: visualViewport.scale,
            dpr: devicePixelRatio,
            overflow: document.documentElement.scrollWidth > innerWidth,
            header: box("header"),
            navigation: box("[data-discovery-navigation]"),
            scope: box("[data-centered-discovery]"),
            columns: box("[data-desktop-tier] > div"),
            main: box("[data-desktop-tier] > div > div"),
            side: box("[data-desktop-tier] aside"),
            publication: box('[data-feed-item-key^="publication-"]'),
            identity: box("[data-business-profile] > section"),
            tabs: box('nav[aria-label="Contenido del negocio"]'),
          };
        });
        metrics.push(m);
        assert(!m.overflow, `${route} overflows at ${width}`);
        if (width >= 1280 && route === "/")
          assert(m.navigation.width >= 200 && m.navigation.width <= 224);
        if ([639, 640, 768, 769, 1023, 1024].includes(width))
          await p.screenshot({
            path:
              root +
              "/after/boundary-" +
              (route === "/" ? "home" : "profile") +
              "-" +
              width +
              ".png",
            animations: "disabled",
          });
      }
    }
    return { viewports: 14, routes: 2, overflow: 0 };
  });
  await run("five-tab-previews-and-long-name", async () => {
    await p.setViewportSize({ width: 1440, height: 1000 });
    await p.goto("http://localhost:3228", { waitUntil: "domcontentloaded" });
    for (const tab of [
      "Para ti",
      "Productos",
      "Negocios",
      "Publicaciones",
      "Servicios",
    ]) {
      await p
        .getByRole("button", { name: `Cambiar a pestaña ${tab}`, exact: true })
        .click();
      await p.waitForTimeout(700);
      await p.screenshot({
        path: root + "/after/tab-" + tab.replace(" ", "-") + "-1440.png",
        animations: "disabled",
      });
      assert(await p.locator("[data-discovery-navigation]").isVisible());
    }
    await p
      .getByRole("button", { name: "Cambiar a pestaña Negocios", exact: true })
      .click();
    await expect(
      p.getByRole("link", {
        name: "Tienda de prueba con nombre largo · Colecciones y accesorios locales",
        exact: true,
      }),
    ).toBeVisible();
  });
  await run("empty-business-and-professional", async () => {
    await p.goto("http://localhost:3228/perfil/social-ui-empty", {
      waitUntil: "domcontentloaded",
    });
    await expect(
      p.getByRole("heading", {
        name: "Aún no hay oferta publicada",
        exact: true,
      }),
    ).toBeVisible();
    await p.goto("http://localhost:3228/perfil/social-ui-professional", {
      waitUntil: "domcontentloaded",
    });
    await expect(
      p.getByText("Este negocio aún no tiene publicaciones para mostrar.", {
        exact: true,
      }),
    ).toBeVisible();
    await p.getByRole("button", { name: "Servicios", exact: true }).click();
    await expect(
      p.getByText("Consulta de prueba local", { exact: true }).first(),
    ).toBeVisible({ timeout: 20000 });
    return { empty: "honest", professional: "existing service flow" };
  });
  await run("personal-and-business-entry-destinations", async () => {
    await p.goto("http://localhost:3228/perfil/social-ui-0", {
      waitUntil: "domcontentloaded",
    });
    const link = p.getByRole("link", { name: "Tengo un negocio", exact: true });
    await expect(link).toHaveAttribute(
      "href",
      "/config/completePerfil?negocio=1",
    );
    await link.focus();
    assert(
      await link.evaluate((e) => getComputedStyle(e).outlineStyle !== "none"),
    );
    assert((await p.getByRole("link", { name: /Perfil/ }).count()) > 0);
    return { ownerEntry: await link.getAttribute("href"), focus: "visible" };
  });
  await b.close();
  console.log(JSON.stringify({ results, metrics }, null, 2));
  if (results.some((r) => r.status === "failed")) process.exitCode = 1;
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
