const { chromium, expect } = require("@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const evidence = "/home/nico/myckeo-evidence/social-ui-polish-v1-20261201";
const base = "http://localhost:3228";
(async () => {
  const browser = await chromium.launch();
  const results = [];
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  await context.addCookies([
    { name: "myckeo-consent", value: "true", domain: "localhost", path: "/" },
  ]);
  await context.addInitScript(() => {
    if (!localStorage.getItem("preferences-storage"))
      localStorage.setItem(
        "preferences-storage",
        JSON.stringify({
          state: {
            ciudad: "Tunja",
            departamento: "Boyacá",
            preferencias: ["food"],
            secciones: [],
            seenIds: [],
            userLat: null,
            userLong: null,
          },
          version: 0,
        }),
      );
  });
  context.setDefaultNavigationTimeout(120000);
  context.setDefaultTimeout(15000);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const run = async (name, fn) => {
    try {
      const detail = await fn();
      results.push({ name, status: "passed", detail });
    } catch (e) {
      results.push({ name, status: "failed", error: String(e) });
      await page
        .screenshot({
          path: evidence + "/failed-" + name + ".png",
          animations: "disabled",
        })
        .catch(() => {});
    }
    await fs.writeFile(
      evidence + "/browser-verification.json",
      JSON.stringify({ results, errors }, null, 2),
    );
  };
  const home = async () => {
    await page.goto(base, { waitUntil: "networkidle", timeout: 120000 });
    await expect(page.locator("[data-feed-item-key]").first()).toBeVisible({
      timeout: 30000,
    });
    await page.waitForTimeout(1500);
  };
  await run("received-versus-exposed", async () => {
    await home();
    const snapshot = await page.evaluate(() => ({
      cards: [...document.querySelectorAll("[data-feed-item-key]")].map((e) => {
        const r = e.getBoundingClientRect();
        return {
          id: e.dataset.feedSeenId,
          y: r.y,
          height: r.height,
          visible: r.top < innerHeight && r.bottom > 73,
        };
      }),
      history: JSON.parse(localStorage.getItem("preferences-storage")).state,
    }));
    assert(snapshot.history.seenHistory.length > 0);
    assert(snapshot.history.seenIds.length < snapshot.cards.length);
    for (const card of snapshot.cards.filter((c) => c.y > 1000))
      assert(!snapshot.history.seenIds.includes(card.id));
    assert.deepEqual(snapshot.history.preferencias, ["food"]);
    return snapshot;
  });
  await run("recurring-social-history-with-commerce", async () => {
    await page.evaluate(() => {
      const p = JSON.parse(localStorage.getItem("preferences-storage"));
      p.version = 1;
      p.state.seenHistory = [
        "pub-social-ui-publication-0-0",
        "pub-social-ui-publication-0-1",
      ].map((id) => ({ id, at: Date.now() }));
      p.state.seenIds = p.state.seenHistory.map((e) => e.id);
      localStorage.setItem("preferences-storage", JSON.stringify(p));
    });
    await home();
    const cards = await page
      .locator("[data-feed-item-key]")
      .evaluateAll((es) => es.map((e) => e.dataset.feedItemKey));
    assert(cards.includes("publication-social-ui-publication-0-0"));
    assert(cards.includes("publication-social-ui-publication-0-1"));
    assert(cards.some((id) => id.startsWith("product-")));
    await page.screenshot({
      path: evidence + "/after/recurrent-confirmed-history-1440.png",
      animations: "disabled",
    });
    return { cards };
  });
  await run("stable-navigation-across-tabs", async () => {
    const boxes = [];
    for (const tab of [
      "Para ti",
      "Productos",
      "Negocios",
      "Publicaciones",
      "Servicios",
      "Para ti",
    ]) {
      await page
        .getByRole("button", { name: `Cambiar a pestaña ${tab}`, exact: true })
        .click();
      await page.waitForTimeout(1200);
      boxes.push({
        tab,
        ...(await page.locator("[data-discovery-navigation]").boundingBox()),
        header: (await page.locator("header").boundingBox()).height,
      });
    }
    await fs.writeFile(
      evidence + "/tab-geometry.json",
      JSON.stringify(boxes, null, 2),
    );
    assert(
      boxes.every(
        (b) =>
          b.width === boxes[0].width &&
          b.x === boxes[0].x &&
          b.header === boxes[0].header,
      ),
    );
    return boxes;
  });
  await run("profile-entry-and-authentic-preview", async () => {
    await page.goto(base + "/perfil/social-ui-0", { waitUntil: "networkidle" });
    await expect(
      page.getByRole("button", { name: "Inicio", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-profile-home]")).toBeVisible();
    assert.equal(
      await page.locator("[data-profile-home] [data-product-variant]").count(),
      2,
    );
    await expect(
      page
        .locator("[data-profile-home]")
        .getByRole("button", { name: "Abrir publicación" }),
    ).toBeVisible();
    assert.equal(
      await page.getByText("¿Qué buscas hoy?", { exact: true }).count(),
      0,
    );
    await page.goto(base + "/perfil/social-ui-0?tab=inicio", {
      waitUntil: "networkidle",
    });
    await expect(
      page.getByRole("button", { name: "Inicio", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  });
  await run("favorites-shared-name-and-state", async () => {
    const favorite = page.getByRole("button", {
      name: "Guardar Plato de prueba 1 en favoritos",
      exact: true,
    });
    await expect(favorite).toHaveAttribute("aria-pressed", "false");
    await favorite.click();
    await expect(favorite).toHaveAttribute("aria-pressed", "true");
    await page.reload({ waitUntil: "networkidle" });
    await expect(
      page.getByRole("button", {
        name: "Guardar Plato de prueba 1 en favoritos",
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await page
      .getByRole("button", {
        name: "Guardar Plato de prueba 1 en favoritos",
        exact: true,
      })
      .click();
  });
  await run("inventory-and-commercial-deep-links", async () => {
    await page.goto(base + "/perfil/social-ui-0?tab=productos", {
      waitUntil: "networkidle",
    });
    await expect(
      page.locator('[data-testid="restaurant-catalog-view"]'),
    ).toBeVisible();
    const all = await page
      .locator('a[href*="/producto/"]')
      .evaluateAll((es) => [...new Set(es.map((e) => e.getAttribute("href")))]);
    assert.equal(all.length, 19);
    assert.equal(
      await page.locator('[data-testid="restaurant-group-nav"] button').count(),
      5,
    );
    await page.goto(base + "/perfil/social-ui-0?group=grupo-0", {
      waitUntil: "networkidle",
    });
    await expect(
      page.getByRole("button", { name: "Menú", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page
        .locator('[data-testid="restaurant-group-nav"]')
        .getByRole("button", { name: "Platos fuertes", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Inicio", exact: true }).click();
    await expect(page.locator("[data-profile-home]")).toBeVisible();
    await page.goBack({ waitUntil: "networkidle" });
    await expect(
      page.getByRole("button", { name: "Menú", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.goto(base + "/perfil/social-ui-0?section=missing-section", {
      waitUntil: "networkidle",
    });
    await expect(
      page.getByRole("button", { name: "Menú", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    return { inventory: all.length };
  });
  await run("variant-dialog-and-contextual-whatsapp", async () => {
    await page.goto(base + "/perfil/social-ui-0?tab=productos", {
      waitUntil: "networkidle",
    });
    await page
      .getByRole("button", {
        name: "Elegir opciones de Plato de prueba 1",
        exact: true,
      })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(
      page.getByRole("dialog").getByText("Pequeño", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("dialog").getByText("Grande", { exact: true }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const links = await page
      .locator('a[href*="wa.me"]')
      .evaluateAll((es) => es.map((a) => a.href));
    assert(links.length > 0);
    assert(links.some((h) => h.includes("Plato")));
    return { whatsappLinks: links.length };
  });
  await run("social-dialog-focus-and-scroll-header", async () => {
    await page.goto(base + "/perfil/social-ui-0?tab=inicio", {
      waitUntil: "networkidle",
    });
    const open = page.getByRole("button", {
      name: "Abrir publicación",
      exact: true,
    });
    await open.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Tab");
    assert(
      await page
        .getByRole("dialog")
        .evaluate((e) => e.contains(document.activeElement)),
    );
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(open).toBeFocused();
    await page.getByRole("button", { name: "Menú", exact: true }).click();
    await page
      .locator('[data-testid="restaurant-group-nav"]')
      .scrollIntoViewIfNeeded();
    const geometry = await page.evaluate(() => ({
      header: document.querySelector("header").getBoundingClientRect().bottom,
      rail: document
        .querySelector('[data-testid="restaurant-group-nav"]')
        .getBoundingClientRect().top,
    }));
    assert(geometry.rail >= geometry.header - 2);
    return geometry;
  });
  for (const mode of ["empty", "error"])
    await run("social-source-" + mode, async () => {
      const c = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
      });
      await c.addInitScript(() =>
        localStorage.setItem(
          "preferences-storage",
          JSON.stringify({
            state: {
              ciudad: "Tunja",
              departamento: "Boyacá",
              seenIds: [],
              preferencias: [],
              secciones: [],
              userLat: null,
              userLong: null,
            },
            version: 0,
          }),
        ),
      );
      const p = await c.newPage();
      await p.route("**/*", async (route) => {
        if (
          route.request().method() === "POST" &&
          route.request().postData()?.startsWith('["publications"')
        ) {
          if (mode === "error")
            return route.fulfill({
              status: 500,
              body: "Controlled synthetic source failure",
            });
          return route.fulfill({
            status: 200,
            contentType: "text/x-component",
            body: '0:{"a":"$@1","f":"","b":"development"}\n1:{"items":[]}\n',
          });
        }
        return route.continue();
      });
      await p.goto(base, { waitUntil: "networkidle" });
      await expect(p.locator("[data-feed-item-key]").first()).toBeVisible({
        timeout: 30000,
      });
      await expect(
        p.getByText(
          mode === "empty"
            ? "No hay publicaciones disponibles en Tunja. Puedes seguir descubriendo su oferta."
            : "No pudimos cargar las publicaciones.",
          { exact: false },
        ),
      ).toBeVisible();
      assert.equal(
        await p.locator('[data-feed-item-key^="publication-"]').count(),
        0,
      );
      await p.screenshot({
        path: evidence + "/after/social-" + mode + "-1440.png",
        animations: "disabled",
      });
      await c.close();
    });
  await browser.close();
  if (results.some((r) => r.status === "failed") || errors.length)
    process.exitCode = 1;
  console.log(JSON.stringify({ results, errors }, null, 2));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
