const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
const base = "http://127.0.0.1:3236";
const out = "/tmp/myckeo-product-combined-evidence";
const results = [];
let browser;
async function pageAt(slug, viewport = { width: 390, height: 1000 }) {
  const context = await browser.newContext({
    viewport,
    reducedMotion: "reduce",
  });
  await context.addCookies([
    { name: "myckeo-consent", value: "false", url: base },
  ]);
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === base
      ? route.continue()
      : route.abort(),
  );
  const p = await context.newPage();
  p.setDefaultTimeout(20000);
  const actions = [];
  p.on("request", (r) => {
    if (r.headers()["next-action"]) actions.push(r.headers()["next-action"]);
  });
  const session = p.waitForResponse(
    (r) => r.url().endsWith("/api/auth/session") && r.status() === 200,
  );
  await p.goto(`${base}/producto/${slug}`, { waitUntil: "domcontentloaded" });
  await session;
  await expect(p.getByTestId("product-detail-view")).toBeVisible();
  return { p, context, actions };
}
async function test(name, fn) {
  try {
    const evidence = await fn();
    results.push({ name, status: "passed", evidence });
    console.log(`PASS ${name}`);
  } catch (e) {
    results.push({ name, status: "failed", error: e.stack });
    throw e;
  } finally {
    await fs.writeFile(
      `${out}/corrections.json`,
      JSON.stringify(results, null, 2),
    );
  }
}
const ids = (p) =>
  p
    .locator("#product-reviews [data-review-id]")
    .evaluateAll((nodes) => nodes.map((e) => e.dataset.reviewId));
const high = "c333333333333333333333333",
  low = "c444444444444444444444444";
async function ordered(p, expected) {
  await expect.poll(() => ids(p)).toEqual(expected);
}
async function reach(p, locator) {
  await locator.evaluate((el) =>
    el.scrollIntoView({
      block: "center",
      inline: "nearest",
      behavior: "instant",
    }),
  );
  await expect(locator).toBeVisible();
  await expect
    .poll(() =>
      locator.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const x = r.x + r.width / 2,
          y = r.y + r.height / 2;
        return (
          y > 0 &&
          y < innerHeight &&
          el.contains(document.elementFromPoint(x, y))
        );
      }),
    )
    .toBe(true);
}
(async () => {
  await fs.mkdir(out, { recursive: true });
  browser = await chromium.launch();
  await test("rated initial contract: old high precedes recent low, ungraded excluded, active filter is idempotent", async () => {
    const { p, context, actions } = await pageAt(
      "product-review-reviews-order",
    );
    await ordered(p, [high, low]);
    await expect(
      p.getByRole("button", { name: "Mostrar mejores reseñas" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(p.locator("#product-reviews")).toContainText(
      "Hasta 10 reseñas con calificación, de mayor a menor.",
    );
    await expect(p.locator("#product-reviews")).not.toContainText(
      "Reseña sintética sin calificación",
    );
    expect(actions).toHaveLength(0);
    await p.getByRole("button", { name: "Mostrar mejores reseñas" }).click();
    await ordered(p, [high, low]);
    expect(actions).toHaveLength(0);
    await p.getByRole("button", { name: "Mostrar peores reseñas" }).click();
    await ordered(p, [low, high]);
    expect(actions).toHaveLength(1);
    await p.getByRole("button", { name: "Mostrar peores reseñas" }).click();
    await ordered(p, [low, high]);
    expect(actions).toHaveLength(1);
    await context.close();
    return {
      initial: [high, low],
      worst: [low, high],
      initialOrActiveRequests: 0,
      changedFilterRequests: 1,
    };
  });
  await test("existing ungraded review: filter-specific empty state and active control remain honest", async () => {
    const { p, context, actions } = await pageAt(
      "product-review-reviews-unrated",
    );
    const area = p.locator("#product-reviews");
    await expect(area.locator("[data-reviews-empty]")).toHaveText(
      "No hay reseñas con calificación para este filtro.",
    );
    await expect(area).not.toContainText("aún no tiene reseñas");
    await expect(area).not.toContainText("No pudimos cargar");
    await expect(
      area.getByRole("button", { name: "Mostrar mejores reseñas" }),
    ).toHaveAttribute("aria-pressed", "true");
    await area.getByRole("button", { name: "Mostrar mejores reseñas" }).click();
    expect(actions).toHaveLength(0);
    await area.getByRole("button", { name: "Mostrar peores reseñas" }).click();
    await expect(area.locator("[data-reviews-filter]")).toHaveAttribute(
      "aria-busy",
      "false",
    );
    await expect(area.locator("[data-reviews-empty]")).toBeVisible();
    await expect(
      area.getByRole("button", { name: "Mostrar peores reseñas" }),
    ).toHaveAttribute("aria-pressed", "true");
    await context.close();
    return {
      existingUngradedReview: true,
      eligible: 0,
      message: "No hay reseñas con calificación para este filtro.",
    };
  });
  await test("review error remains distinct and explicit retry restores the announced order", async () => {
    const { p, context } = await pageAt("product-review-reviews-order");
    await ordered(p, [high, low]);
    const block = (r) =>
      r.request().headers()["next-action"] ? r.abort() : r.fallback();
    await p.route("**/*", block);
    await p.getByRole("button", { name: "Mostrar peores reseñas" }).click();
    await expect(
      p.getByText(
        "No pudimos cargar las reseñas. Esto no indica que no existan.",
      ),
    ).toBeVisible();
    await expect(p.locator("[data-reviews-empty]")).toHaveCount(0);
    await expect(
      p.getByRole("button", { name: "Mostrar peores reseñas" }),
    ).toHaveAttribute("aria-pressed", "true");
    await p.unroute("**/*", block);
    await p.getByRole("button", { name: "Reintentar reseñas" }).click();
    await ordered(p, [low, high]);
    await context.close();
    return { errorNotEmpty: true, retryOrder: [low, high] };
  });
  await test("late review response cannot replace the most recently selected filter or clear its loading state", async () => {
    const { p, context } = await pageAt("product-review-reviews-order");
    await ordered(p, [high, low]);
    let release, captured;
    const gate = new Promise((r) => (release = r)),
      ready = new Promise((r) => (captured = r));
    let held = false;
    const delay = async (route) => {
      if (!route.request().headers()["next-action"] || held)
        return route.fallback();
      held = true;
      const response = await route.fetch();
      captured();
      await gate;
      await route.fulfill({ response });
    };
    await p.route("**/*", delay);
    await p.getByRole("button", { name: "Mostrar peores reseñas" }).click();
    await ready;
    await p.getByRole("button", { name: "Mostrar mejores reseñas" }).click();
    await expect(p.locator("[data-reviews-filter]")).toHaveAttribute(
      "data-reviews-filter",
      "mejores",
    );
    await expect(p.locator("[data-reviews-filter]")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    await p.evaluate(() => {
      window.reviewOrders = [];
      const root = document.querySelector("#product-reviews");
      window.reviewObserver = new MutationObserver(() => {
        const ids = [...root.querySelectorAll("[data-review-id]")].map(
          (e) => e.dataset.reviewId,
        );
        if (
          ids.length &&
          root.querySelector("[data-reviews-filter]")?.dataset.reviewsFilter ===
            "mejores"
        )
          window.reviewOrders.push(ids);
      });
      window.reviewObserver.observe(root, {
        subtree: true,
        childList: true,
        attributes: true,
      });
    });
    release();
    await ordered(p, [high, low]);
    await expect(p.locator("[data-reviews-filter]")).toHaveAttribute(
      "aria-busy",
      "false",
    );
    const observed = await p.evaluate(() => {
      window.reviewObserver.disconnect();
      return window.reviewOrders;
    });
    expect(observed.length).toBeGreaterThan(0);
    expect(observed.every((row) => row[0] === high)).toBe(true);
    await context.close();
    return {
      heldResponse: "worst",
      lastSelection: "best",
      observedOrders: observed,
    };
  });
  await test("variant text counts active options without asserting availability, including total exhaustion", async () => {
    const multi = await pageAt("product-review-multi");
    const area = multi.p.getByTestId("product-detail-view");
    await expect(area).toContainText("3 opciones");
    await expect(area).not.toContainText("opciones disponibles");
    await expect(
      multi.p.getByTestId("product-detail-cart-trigger"),
    ).toBeEnabled();
    await multi.context.close();
    const sold = await pageAt("product-review-all-sold");
    await expect(sold.p.getByTestId("product-detail-view")).toContainText(
      "2 opciones",
    );
    await expect(sold.p.getByTestId("product-detail-view")).toContainText(
      "Todas las opciones están sin stock.",
    );
    await expect(sold.p.getByTestId("product-detail-view")).not.toContainText(
      "Elige tus opciones al agregar.",
    );
    await expect(
      sold.p.getByTestId("product-detail-cart-trigger"),
    ).toBeDisabled();
    await sold.context.close();
    return { active: 3, oneSold: true, allSoldDisabled: true };
  });
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
  ]) {
    await test(`small viewport ${viewport.width}x${viewport.height}: reachable purchase, scrollable options, gallery, disclosures and sharing`, async () => {
      const { p, context } = await pageAt("zenshorts-review-local", viewport);
      const buy = p.getByTestId("product-detail-cart-trigger"),
        wa = p.getByTestId("product-detail-whatsapp");
      await reach(p, wa);
      await reach(p, buy);
      await buy.click();
      expect(
        await p.evaluate(
          () =>
            JSON.parse(localStorage.getItem("carro_negocios")).state.carts[
              "product-review-local"
            ][0].cantidad,
        ),
      ).toBe(1);
      const section = p.getByRole("region", { name: "Imágenes de ZenShorts" }),
        opener = section.getByRole("button", { name: /^Ampliar imagen/ });
      await reach(p, opener);
      await opener.click();
      const zoom = p.getByRole("dialog");
      await reach(
        p,
        zoom.getByRole("button", { name: "Imagen siguiente ampliada" }),
      );
      await zoom
        .getByRole("button", { name: "Imagen siguiente ampliada" })
        .click();
      await reach(p, zoom.getByRole("button", { name: "Cerrar ampliación" }));
      await p.screenshot({
        path: `${out}/after-${viewport.width}x${viewport.height}-gallery.png`,
      });
      await p.keyboard.press("Escape");
      await expect(zoom).toHaveCount(0);
      await expect(opener).toBeFocused();
      const desc = p
        .locator("summary")
        .filter({ hasText: "Descripción completa" });
      await reach(p, desc);
      await desc.press("Enter");
      await expect(p.locator("details[open]")).toContainText(
        "prácticas sostenibles.",
      );
      await desc.press("Enter");
      const specs = p
        .locator("summary")
        .filter({ hasText: "Especificaciones" });
      await reach(p, specs);
      await specs.press("Space");
      await expect(p.locator("details[open]")).toContainText("Material:");
      await specs.press("Space");
      await p.evaluate(() => {
        Object.defineProperty(navigator, "share", {
          configurable: true,
          value: undefined,
        });
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: {
            writeText: async () => {
              throw new Error("denied");
            },
          },
        });
      });
      const share = p.getByRole("button", {
        name: "Compartir producto",
        exact: true,
      });
      await reach(p, share);
      await share.click();
      const copy = p.getByRole("textbox", {
        name: "Enlace del producto para copiar",
      });
      await reach(p, copy);
      await copy.press("Escape");
      await expect(share).toBeFocused();
      await p.goto(`${base}/producto/product-review-multi`);
      await expect(p.getByTestId("product-detail-view")).toBeVisible();
      const choose = p.getByTestId("product-detail-cart-trigger");
      await reach(p, choose);
      await choose.click();
      const dialog = p.getByRole("dialog");
      const m = dialog.getByRole("button", { name: /^M\s/ });
      await reach(p, m);
      await m.click();
      const qty = dialog.getByRole("spinbutton", {
        name: "Cantidad del producto",
      });
      await reach(p, qty);
      await qty.fill("99");
      await expect(qty).toHaveValue("4");
      await qty.fill("2");
      await qty.blur();
      const inquiry = dialog.getByTestId("product-detail-whatsapp");
      await reach(p, inquiry);
      expect(decodeURIComponent(await inquiry.getAttribute("href"))).toContain(
        "31.000",
      );
      const confirm = dialog.getByRole("button", {
        name: "Agregar al carrito",
        exact: true,
      });
      await reach(p, confirm);
      await p.screenshot({
        path: `${out}/after-${viewport.width}x${viewport.height}-commercial.png`,
      });
      await confirm.click();
      await expect(dialog).toHaveCount(0);
      const lines = await p.evaluate(
        () =>
          JSON.parse(localStorage.getItem("carro_negocios")).state.carts[
            "product-review-local"
          ],
      );
      expect(
        lines.find((row) => row.productVariantId === "product-review-multi-1"),
      ).toEqual(expect.objectContaining({ precio: 31000, cantidad: 2 }));
      expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
        viewport.width,
      );
      await context.close();
      return {
        viewport,
        allControlsReachable: true,
        stockClamp: 4,
        variantPrice: 31000,
        quantity: 2,
      };
    });
    await test(`long price ${viewport.width}x${viewport.height}: readable amount and complete actions wrap without overflow`, async () => {
      const { p, context } = await pageAt(
        "product-review-price-long",
        viewport,
      );
      const price = p.getByTestId("product-detail-price");
      await reach(p, price);
      await expect(price).toHaveText(/123.456.789/);
      await reach(p, p.getByTestId("product-detail-whatsapp"));
      await reach(p, p.getByTestId("product-detail-cart-trigger"));
      const rects = await p
        .locator("[data-product-commerce]")
        .evaluate((el) => {
          const r = (e) => {
            const v = e.getBoundingClientRect();
            return {
              x: v.x,
              y: v.y,
              width: v.width,
              height: v.height,
              bottom: v.bottom,
            };
          };
          return {
            price: r(el.querySelector("strong")),
            wa: r(el.querySelector("a")),
            cart: r(el.querySelector("button")),
            scrollWidth: document.documentElement.scrollWidth,
            whiteSpace: getComputedStyle(el.querySelector("strong")).whiteSpace,
          };
        });
      expect(rects.scrollWidth).toBe(viewport.width);
      expect(rects.whiteSpace).toBe("nowrap");
      expect(rects.wa.y).toBe(rects.cart.y);
      if (viewport.width === 320)
        expect(rects.wa.y).toBeGreaterThanOrEqual(rects.price.bottom);
      else expect(rects.wa.y).toBeLessThan(rects.price.bottom);
      await p
        .locator("[data-product-commerce]")
        .screenshot({
          path: `${out}/after-${viewport.width}x${viewport.height}-long-price.png`,
        });
      await context.close();
      return rects;
    });
  }
  await browser.close();
  console.log(`${results.length} correction and compact-height checks passed`);
})().catch(async (e) => {
  console.error(e);
  await browser?.close();
  process.exitCode = 1;
});
