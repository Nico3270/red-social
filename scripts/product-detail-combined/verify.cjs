const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
const path = require("node:path");
const base = "http://127.0.0.1:3236";
const out = "/tmp/myckeo-product-combined-evidence";
const results = [];
let browser;
async function pageAt(slug = "zenshorts-review-local", options = {}) {
  const { authToken, ...contextOptions } = options;
  const context = await browser.newContext({
    viewport: { width: 390, height: 1000 },
    reducedMotion: "reduce",
    ...contextOptions,
  });
  if (authToken)
    await context.addCookies([
      { name: "authjs.session-token", value: authToken, url: base },
    ]);
  await context.addCookies([
    { name: "myckeo-consent", value: "false", url: base },
  ]);
  // Public local reads only; contact links are inspected without opening them.
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === base
      ? route.continue()
      : route.abort(),
  );
  const p = await context.newPage();
  p.setDefaultTimeout(20000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const session = p.waitForResponse(
    (r) => r.url().endsWith("/api/auth/session") && r.status() === 200,
  );
  await p.goto(`${base}/producto/${slug}`, { waitUntil: "domcontentloaded" });
  await session;
  await expect(p.getByTestId("product-detail-view")).toBeVisible();
  return { p, context, errors };
}
const cart = async (p) =>
  p.evaluate(() =>
    Object.values(
      JSON.parse(
        localStorage.getItem("carro_negocios") || '{"state":{"carts":{}}}',
      ).state.carts,
    ).flat(),
  );
async function test(name, run) {
  try {
    await run();
    results.push({ name, status: "passed" });
    console.log(`PASS ${name}`);
  } catch (e) {
    results.push({ name, status: "failed", error: e.stack });
    throw e;
  } finally {
    await fs.writeFile(
      path.join(out, "interactions.json"),
      JSON.stringify(results, null, 2),
    );
  }
}
async function focusContained(p, dialog, tabs = 12) {
  for (let i = 0; i < tabs; i++) {
    await p.keyboard.press(i % 3 === 0 ? "Shift+Tab" : "Tab");
    expect(
      await dialog.evaluate((el) => el.contains(document.activeElement)),
    ).toBe(true);
  }
}
(async () => {
  await fs.mkdir(out, { recursive: true });
  browser = await chromium.launch();
  await test("simple: exact price, contextual WhatsApp, direct add, quantity merge, cart/favorite persistence", async () => {
    const { p, context, errors } = await pageAt();
    await expect(p.getByTestId("product-detail-price")).toHaveText(/108.000/);
    const contact = new URL(
      await p.getByTestId("product-detail-whatsapp").getAttribute("href"),
    );
    expect(contact.pathname).toBe("/12025550123");
    expect(contact.searchParams.get("text")).toContain("ZenShorts");
    expect(contact.searchParams.get("text")).toContain("108.000");
    expect(await cart(p)).toEqual([]);
    await p.getByTestId("product-detail-cart-trigger").click();
    await expect(p.getByRole("dialog")).toHaveCount(0);
    await expect(
      p
        .getByRole("status")
        .filter({ hasText: "¡Producto agregado al carrito!" }),
    ).toBeVisible();
    await p.getByTestId("product-detail-cart-trigger").click();
    expect(await cart(p)).toEqual([
      expect.objectContaining({
        id: "product-review-reference",
        precio: 108000,
        cantidad: 2,
        productVariantId: null,
      }),
    ]);
    const fav = p.getByRole("button", {
      name: "Guardar ZenShorts en favoritos",
      exact: true,
    });
    await expect(fav).toHaveAttribute("aria-pressed", "false");
    await fav.click();
    await expect(fav).toHaveAttribute("aria-pressed", "true");
    await p.reload();
    await expect(fav).toHaveAttribute("aria-pressed", "true");
    expect((await cart(p))[0].cantidad).toBe(2);
    expect(errors).toEqual([]);
    await context.close();
  });
  await test("multiple variants: required choice, effective price/WhatsApp, sold choice, stock clamp, quantity and persistence", async () => {
    const { p, context, errors } = await pageAt("product-review-multi");
    await expect(p.locator("[data-product-commerce]")).toContainText("Desde");
    await expect(p.getByTestId("product-detail-price")).toHaveText(/25.000/);
    await p.getByTestId("product-detail-cart-trigger").click();
    const dialog = p.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await focusContained(p, dialog);
    await dialog
      .getByRole("button", { name: "Elegir opcion", exact: true })
      .click();
    expect(await cart(p)).toEqual([]);
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: /^Agotada/ }).click();
    await expect(
      dialog.getByRole("button", { name: "Sin stock", exact: true }),
    ).toBeDisabled();
    expect(await cart(p)).toEqual([]);
    await dialog.getByRole("button", { name: /^M\s/ }).click();
    await expect(dialog.getByRole("button", { name: /^M\s/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const contact = new URL(
      await dialog.getByTestId("product-detail-whatsapp").getAttribute("href"),
    );
    expect(contact.searchParams.get("text")).toContain("31.000");
    expect(contact.searchParams.get("text")).toContain("M");
    expect(contact.searchParams.get("text")).not.toContain("Precio desde");
    await dialog.screenshot({ path: `${out}/after-390-variant-dialog.png` });
    const qty = dialog.getByRole("spinbutton", {
      name: "Cantidad del producto",
    });
    await qty.fill("99");
    await expect(qty).toHaveValue("4");
    await qty.fill("2");
    await expect(dialog).toContainText("62.000");
    await dialog
      .getByRole("button", { name: "Agregar al carrito", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    expect(await cart(p)).toEqual([
      expect.objectContaining({
        productVariantId: "product-review-multi-1",
        cantidad: 2,
        precio: 31000,
      }),
    ]);
    await p.reload();
    expect((await cart(p))[0]).toEqual(
      expect.objectContaining({
        productVariantId: "product-review-multi-1",
        cantidad: 2,
        precio: 31000,
      }),
    );
    expect(errors).toEqual([]);
    await context.close();
  });
  await test("single variant: preselection, effective price and WhatsApp before opening", async () => {
    const { p, context } = await pageAt("product-review-single");
    await expect(p.getByTestId("product-detail-price")).toHaveText(/25.000/);
    await expect(p.locator("[data-product-commerce]")).not.toContainText(
      "Desde",
    );
    expect(
      decodeURIComponent(
        await p.getByTestId("product-detail-whatsapp").getAttribute("href"),
      ),
    ).toContain("25.000");
    await p.getByTestId("product-detail-cart-trigger").click();
    const d = p.getByRole("dialog");
    await expect(d.getByRole("button", { name: /^Única/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await d
      .getByRole("button", { name: "Agregar al carrito", exact: true })
      .click();
    expect((await cart(p))[0]).toEqual(
      expect.objectContaining({
        productVariantId: "product-review-single-0",
        cantidad: 1,
        precio: 25000,
      }),
    );
    await context.close();
  });
  await test("sold product: disabled purchase and honest stock state; inquiry remains possible", async () => {
    const { p, context } = await pageAt("product-review-sold");
    await expect(p.getByTestId("product-detail-cart-trigger")).toBeDisabled();
    await expect(p.locator("[data-product-commerce]")).toContainText(
      "Sin stock",
    );
    await expect(p.getByTestId("product-detail-whatsapp")).toBeVisible();
    expect(await cart(p)).toEqual([]);
    await context.close();
  });
  await test("gallery: stable without autoplay, keyboard navigation, dialog initial/trapped/returned focus, Escape and scroll", async () => {
    const { p, context } = await pageAt("zenshorts-review-local", {
      viewport: { width: 1440, height: 1000 },
    });
    const gallery = p.getByRole("region", { name: "Imágenes de ZenShorts" });
    await expect(
      gallery.getByRole("button", {
        name: "Ampliar imagen 1 de 3 de ZenShorts",
      }),
    ).toBeVisible();
    await p.waitForTimeout(7200);
    await expect(
      gallery.getByRole("button", {
        name: "Ampliar imagen 1 de 3 de ZenShorts",
      }),
    ).toBeVisible();
    await gallery
      .getByRole("button", { name: "Ver imagen 2 de ZenShorts", exact: true })
      .click();
    const trigger = gallery.getByRole("button", {
      name: "Ampliar imagen 2 de 3 de ZenShorts",
    });
    await trigger.focus();
    await p.keyboard.press("Enter");
    const d = p.getByRole("dialog");
    await expect(
      d.getByRole("button", { name: "Cerrar ampliación" }),
    ).toBeFocused();
    await p.screenshot({ path: `${out}/after-1440-gallery-dialog.png` });
    await focusContained(p, d, 18);
    await p.keyboard.press("ArrowRight");
    await expect(d.getByRole("status")).toHaveText("3 / 3");
    await p.keyboard.press("ArrowRight");
    await expect(d.getByRole("status")).toHaveText("1 / 3");
    await p.keyboard.press("ArrowLeft");
    await expect(d.getByRole("status")).toHaveText("3 / 3");
    await p.keyboard.press("Escape");
    await expect(d).toHaveCount(0);
    await expect(
      gallery.getByRole("button", {
        name: "Ampliar imagen 3 de 3 de ZenShorts",
      }),
    ).toBeFocused();
    expect(await p.evaluate(() => document.body.style.overflow)).not.toBe(
      "hidden",
    );
    await context.close();
  });
  await test("gallery: touch swipe advances one image, preserves vertical scrolling and does not open zoom", async () => {
    const { p, context } = await pageAt("zenshorts-review-local", {
      hasTouch: true,
      isMobile: true,
    });
    const stage = p.getByRole("button", {
      name: "Ampliar imagen 1 de 3 de ZenShorts",
    });
    const bounds = await stage.boundingBox();
    const touch = await context.newCDPSession(p);
    const y = bounds.y + bounds.height / 2;
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: bounds.x + bounds.width * 0.85, y, id: 1 }],
    });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: bounds.x + bounds.width * 0.2, y, id: 1 }],
    });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(
      p.getByRole("button", { name: "Ampliar imagen 2 de 3 de ZenShorts" }),
    ).toBeVisible();
    await expect(p.getByRole("dialog")).toHaveCount(0);
    expect(
      await p
        .getByRole("button", { name: "Ampliar imagen 2 de 3 de ZenShorts" })
        .evaluate((el) => getComputedStyle(el).touchAction),
    ).toBe("pan-y");
    await context.close();
  });
  await test("gallery: single image and no-image fallback have no unnecessary navigation", async () => {
    for (const slug of ["product-review-single", "product-review-empty"]) {
      const { p, context } = await pageAt(slug);
      const g = p.getByRole("region", { name: /^Imágenes de/ });
      await expect(g.getByRole("status")).toHaveText("1 / 1");
      await expect(
        g.getByRole("button", { name: "Imagen siguiente", exact: true }),
      ).toHaveCount(0);
      await g.getByRole("button", { name: /^Ampliar/ }).click();
      const d = p.getByRole("dialog");
      await expect(d).toBeVisible();
      await expect(
        d.getByRole("button", { name: /Imagen siguiente/ }),
      ).toHaveCount(0);
      await p.keyboard.press("Escape");
      await expect(d).toHaveCount(0);
      await context.close();
    }
  });
  await test("gallery: failed image uses existing local fallback inside page and zoom", async () => {
    const { p, context } = await pageAt("product-review-broken");
    const g = p.getByRole("region", { name: /^Imágenes de/ });
    await expect(g.getByText("Imagen no disponible")).toBeVisible();
    await expect
      .poll(() =>
        g.locator("img").evaluate((el) => el.complete && el.naturalWidth > 0),
      )
      .toBe(true);
    await g.getByRole("button", { name: /^Ampliar/ }).click();
    const d = p.getByRole("dialog");
    await expect(d.getByText("Imagen no disponible")).toBeVisible();
    await p.keyboard.press("Escape");
    await context.close();
  });
  await test("description and specifications: native accessible disclosure, full original text, keyboard toggle and no scroll lock", async () => {
    const { p, context } = await pageAt();
    const desc = p.locator("details").filter({
      has: p.locator("summary", { hasText: "Descripción completa" }),
    });
    await expect(desc).not.toHaveAttribute("open", "");
    await desc.locator("summary").focus();
    await p.keyboard.press("Enter");
    await expect(desc).toHaveAttribute("open", "");
    await expect(desc).toContainText("prácticas sostenibles.");
    const spec = p
      .locator("details")
      .filter({ has: p.locator("summary", { hasText: "Especificaciones" }) });
    await spec.locator("summary").focus();
    await p.keyboard.press("Space");
    await expect(spec).toHaveAttribute("open", "");
    await expect(spec).toContainText("Material:");
    await p.keyboard.press("Space");
    await expect(spec).not.toHaveAttribute("open", "");
    expect(await p.evaluate(() => document.body.style.overflow)).not.toBe(
      "hidden",
    );
    await expect(p.getByRole("dialog")).toHaveCount(0);
    await context.close();
  });
  await test("reviews: compact product empty state, login invitation and distinct business publications access", async () => {
    const { p, context } = await pageAt();
    await expect(p.locator("#product-reviews")).toContainText(
      "No hay reseñas con calificación para este filtro",
    );
    const h = await p
      .locator("#product-reviews")
      .evaluate((el) => el.getBoundingClientRect().height);
    expect(h).toBeLessThan(290);
    await expect(
      p.getByRole("link", { name: "Inicia sesión para reseñar este producto" }),
    ).toHaveAttribute("href", /callbackUrl=.*product-reviews/);
    await expect(
      p.getByRole("link", { name: "Ver perfil y publicaciones →" }),
    ).toHaveAttribute("href", "/perfil/product-review-local?tab=publicaciones");
    await expect(
      p.getByRole("heading", { name: "Más de NovaThread · revisión local" }),
    ).toBeVisible();
    await context.close();
  });
  await test("all variants sold and another category retain generic commercial presentation", async () => {
    const { p, context } = await pageAt("product-review-all-sold");
    await expect(p.getByTestId("product-detail-cart-trigger")).toBeDisabled();
    expect(await cart(p)).toEqual([]);
    await context.close();
    const food = await pageAt("product-review-food");
    await expect(
      food.p.getByRole("heading", {
        name: "Plato del día · ensayo local",
        exact: true,
      }),
    ).toBeVisible();
    await expect(food.p.getByTestId("product-detail-price")).toHaveText(
      /18.000/,
    );
    await food.p.getByTestId("product-detail-cart-trigger").click();
    expect((await cart(food.p))[0].precio).toBe(18000);
    await food.context.close();
  });
  await test("reviews: failed filter is an error, retry recovers real product testimonial", async () => {
    const { p, context } = await pageAt("product-review-multi");
    await expect(
      p.getByText(
        "Reseña sintética para comprobar filtros y errores; no es una opinión real.",
      ),
    ).toBeVisible();
    const block = (route) =>
      route.request().method() === "POST" ? route.abort() : route.fallback();
    await p.route("**/*", block);
    await p.getByRole("button", { name: "Mostrar peores reseñas" }).click();
    await expect(
      p.getByText(
        "No pudimos cargar las reseñas. Esto no indica que no existan.",
      ),
    ).toBeVisible();
    await expect(p.locator("#product-reviews")).not.toContainText(
      "No hay reseñas con calificación para este filtro",
    );
    await p.unroute("**/*", block);
    await p.getByRole("button", { name: "Reintentar reseñas" }).click();
    await expect(
      p.getByText(
        "Reseña sintética para comprobar filtros y errores; no es una opinión real.",
      ),
    ).toBeVisible();
    await context.close();
  });
  await test("social context: public preview is genuine fixture content, separate from product testimonial", async () => {
    const { p, context } = await pageAt();
    const preview = p.locator('[data-business-preview="post"]');
    await expect(preview).toContainText("Publicación sintética para revisión");
    await expect(preview).toContainText(
      "No representa actividad real de NovaThread.",
    );
    await expect(preview).not.toContainText("Reseña sintética");
    await expect(
      p.getByRole("link", { name: "Ver perfil y publicaciones →" }),
    ).toHaveAttribute("href", "/perfil/product-review-local?tab=publicaciones");
    await context.close();
  });
  await test("existing follow gate: anonymous login dialog, focus containment and Escape; no follow mutation", async () => {
    const { p, context } = await pageAt();
    await p
      .getByTestId("product-detail-view")
      .getByRole("button", { name: "Seguir", exact: true })
      .click();
    const d = p.getByRole("dialog");
    await expect(d).toContainText("Inicia sesión");
    await focusContained(p, d);
    await p.keyboard.press("Escape");
    await expect(d).toHaveCount(0);
    await expect(
      p
        .getByTestId("product-detail-view")
        .getByRole("button", { name: "Seguir", exact: true }),
    ).toBeFocused();
    await context.close();
  });
  await test("quick-add: Escape restores trigger focus and scroll", async () => {
    const { p, context } = await pageAt("product-review-multi");
    const trigger = p.getByTestId("product-detail-cart-trigger");
    await trigger.click();
    const d = p.getByRole("dialog");
    await focusContained(p, d);
    await p.keyboard.press("Escape");
    await expect(d).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(await p.evaluate(() => document.body.style.overflow)).not.toBe(
      "hidden",
    );
    await context.close();
  });
  await test("review dialog: synthetic authenticated invitation, accessible focus, Escape and scroll restoration without submission", async () => {
    const { encode } = await import("next-auth/jwt");
    const token = await encode({
      token: {
        id: "product-review-user",
        sub: "product-review-user",
        email: "product-review@example.invalid",
      },
      secret: "product-review-local-only",
      salt: "authjs.session-token",
      maxAge: 3600,
    });
    const { p, context } = await pageAt("zenshorts-review-local", {
      authToken: token,
    });
    const trigger = p.getByRole("button", {
      name: "Reseñar este producto",
      exact: true,
    });
    await expect(trigger).toBeVisible();
    await trigger.scrollIntoViewIfNeeded();
    const before = await p.evaluate(() => ({
      body: document.body.style.overflow,
      html: document.documentElement.style.overflow,
      y: scrollY,
    }));
    await trigger.click();
    const d = p.getByRole("dialog", { name: "Reseñar ZenShorts" });
    await expect(d).toBeVisible();
    await focusContained(p, d, 18);
    await p.keyboard.press("Escape");
    await expect(d).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(
      await p.evaluate(() => ({
        body: document.body.style.overflow,
        html: document.documentElement.style.overflow,
        y: scrollY,
      })),
    ).toEqual(before);
    await context.close();
  });
  await test("sharing: denied clipboard exposes selectable canonical public URL; Escape restores focus", async () => {
    const { p, context } = await pageAt();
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
    const trigger = p.getByRole("button", {
      name: "Compartir producto",
      exact: true,
    });
    await trigger.click();
    const field = p.getByRole("textbox", {
      name: "Enlace del producto para copiar",
    });
    await expect(field).toHaveValue(
      "https://myckeo.com/producto/zenshorts-review-local",
    );
    await expect(field).toBeFocused();
    await p.keyboard.press("Escape");
    await expect(field).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await context.close();
  });
  await test("sharing: native cancellation does not copy or show a false error", async () => {
    const { p, context } = await pageAt();
    await p.evaluate(() => {
      window.copied = false;
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: async () => {
          throw new DOMException("Cancelled", "AbortError");
        },
      });
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async () => {
            window.copied = true;
          },
        },
      });
    });
    await p
      .getByRole("button", { name: "Compartir producto", exact: true })
      .click();
    await expect(
      p.getByRole("button", { name: "Compartir producto", exact: true }),
    ).toBeEnabled();
    expect(await p.evaluate(() => window.copied)).toBe(false);
    await expect(
      p.getByRole("textbox", { name: "Enlace del producto para copiar" }),
    ).toHaveCount(0);
    await context.close();
  });
  await test("context: direct business access, catalog/group/section href, back/forward history", async () => {
    const { p, context } = await pageAt();
    await expect(p.locator("[data-product-page] > a").first()).toHaveAttribute(
      "href",
      "/perfil/product-review-local",
    );
    for (const suffix of ["", "&group=shorts", "&section=camisas"]) {
      await p.goto(
        `${base}/producto/zenshorts-review-local?from=profile-products${suffix}`,
      );
      const back = p.getByRole("link", {
        name: "Volver al catálogo",
        exact: true,
      });
      const href = await back.getAttribute("href");
      expect(href).toBe(`/perfil/product-review-local?tab=productos${suffix}`);
      await back.click();
      await expect(p).toHaveURL(`${base}${href}`);
      await p.goBack();
      await expect(p).toHaveURL(
        `${base}/producto/zenshorts-review-local?from=profile-products${suffix}`,
      );
      await expect(back).toHaveAttribute("href", href);
      await p.goForward();
      await expect(p).toHaveURL(`${base}${href}`);
    }
    await context.close();
  });
  await browser.close();
  console.log(`${results.length} focused journeys passed`);
})().catch(async (e) => {
  console.error(e);
  await browser?.close();
  process.exitCode = 1;
});
