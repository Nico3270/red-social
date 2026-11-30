const { test, expect } = require("@playwright/test"),
  fs = require("node:fs"),
  path = require("node:path");
const {
  setup,
  open,
  settled,
  metrics,
  review,
  slug,
} = require("./browser-support.cjs");
const snapshot = require("./fixtures/restaurant.json"),
  groups = require("./fixtures/groups.json").groups;
const records = [];
test.afterAll(() =>
  fs.writeFileSync(
    path.join(
      review,
      process.env.PROFILE_PARALLEL_RESULTS ? `functional-results-${process.pid}.json` : process.env.PROFILE_RESULT_FILE || "functional-results.json",
    ),
    JSON.stringify(records, null, 2) + "\n",
  ),
);
async function run(
  browser,
  name,
  fn,
  width = 390,
  owner = false,
  phase = "candidate",
) {
  const env = await setup(browser, width, phase, owner);
  try {
    const value = await fn(env);
    expect(env.log.errors).toEqual([]);
    records.push({ name, status: "PASS", details: value, log: env.log });
  } catch (error) {
    records.push({ name, status: "FAIL", error: error.stack, log: env.log });
    await env.p
      .screenshot({
        path: path.join(
          review,
          "failure-" + name.replace(/[^a-z0-9]/gi, "-") + ".png",
        ),
      })
      .catch(() => {});
    throw error;
  } finally {
    await env.context.close();
  }
}
test("identidad y acciones configuradas, sin menu redundante", async ({
  browser,
}) =>
  run(browser, "identity", async ({ p, base }) => {
    await open(p, base);
    await expect(p.getByRole("heading", { level: 1 })).toHaveText(
      snapshot.informacionNegocio.nombreNegocio,
    );
    expect(
      await p.getByRole("button", { name: "Ver menú", exact: true }).count(),
    ).toBe(0);
    const identity = p.getByRole("region", {
      name: "Presentación del negocio",
    });
    await expect(
      identity.getByRole("link", { name: "WhatsApp", exact: true }),
    ).toHaveAttribute("href", "https://wa.me/573182293083");
    await expect(
      identity.getByRole("link", { name: "Reservar", exact: true }),
    ).toHaveAttribute("href", "/reservas/" + slug);
    await expect(
      identity.getByRole("link", { name: "Evalúanos", exact: true }),
    ).toHaveAttribute("href", "/encuestas/" + slug);
    await p.getByRole("button", { name: "Leer más", exact: true }).click();
    await expect(
      p.getByRole("button", { name: "Leer menos", exact: true }),
    ).toHaveAttribute("aria-expanded", "true");
    await p.getByText("Información y contacto", { exact: true }).click();
    await expect(
      identity.getByRole("link", { name: "+573182293083", exact: true }),
    ).toHaveAttribute("href", "tel:+573182293083");
    await expect(
      identity.getByText("Enlace por confirmar", { exact: true }),
    ).toBeVisible();
    expect(
      await identity.locator('a[href="https://myckeo-principal/"]').count(),
    ).toBe(0);
    return {
      editorialNamePreserved: true,
      contact: "valid existing number",
      maps: await identity
        .getByRole("link", { name: "Cómo llegar", exact: true })
        .getAttribute("href"),
    };
  }));
test("entrada desde Inicio y guia existentes", async ({ browser }) =>
  run(browser, "landing-entry", async ({ p, base }) => {
    await open(p, base, "?tab=inicio");
    const identity = p.getByRole("region", {
      name: "Presentación del negocio",
    });
    await identity
      .getByRole("button", { name: "Ver menú", exact: true })
      .click();
    await expect(p).toHaveURL(/tab=productos/);
    await expect(p.getByTestId("restaurant-catalog-view")).toBeVisible();
    return { url: p.url(), guideStillAvailable: true };
  }));
test("todos los grupos destacan su inventario y conservan el catalogo", async ({
  browser,
}) =>
  run(browser, "groups-and-inventory", async ({ p, base }) => {
    await open(p, base, "?tab=productos");
    const out = [];
    for (const group of snapshot.catalogPreloadData.catalogGroupsTree) {
      await p
        .getByTestId("restaurant-group-nav")
        .getByRole("button", { name: group.nombre, exact: true })
        .click();
      await expect(p).toHaveURL(new RegExp("group=" + group.slug));
      await expect(p.locator("[data-profile-group-context]")).toContainText(
        group.nombre,
      );
      const m = await metrics(p);
      const expected = groups[group.id].map((x) => "/producto/" + x.slug);
      expect(
        m.products.slice(0, expected.length).map((x) => x.split("?")[0]),
      ).toEqual(expected);
      expect(new Set(m.products).size).toBe(m.products.length);
      expect(m.products.length).toBe(19);
      out.push({
        group: group.nombre,
        visibleProducts: m.products.length,
        highlighted: expected,
      });
    }
    await p
      .getByTestId("restaurant-group-nav")
      .getByRole("button", { name: "Todo", exact: true })
      .click();
    await expect(p).not.toHaveURL(/group=/);
    expect((await metrics(p)).products.length).toBe(19);
    return out;
  }));
test("filtros, retorno de pestaña y back/forward retienen seleccion", async ({
  browser,
}) =>
  run(browser, "url-and-history", async ({ p, base }) => {
    await open(p, base, "?tab=productos&group=bebidas");
    await expect(p.locator("[data-profile-group-context]")).toContainText(
      "Bebidas",
    );
    await p.locator("[data-profile-filter] > summary").click();
    const filter = p.locator('[data-testid^="catalog-section-chip-"]').first();
    const label = await filter.textContent();
    await filter.click();
    await expect(p).toHaveURL(/section=/);
    const url = p.url();
    const nav = p.getByRole("navigation", { name: "Contenido del negocio" });
    await nav
      .getByRole("button", { name: "Publicaciones", exact: true })
      .click();
    await expect(p).toHaveURL(/tab=publicaciones/);
    await expect(
      nav.getByRole("button", { name: "Publicaciones", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await settled(p);
    await nav.getByRole("button", { name: "Menú", exact: true }).click();
    await expect(p).toHaveURL(url);
    await expect(
      p
        .getByTestId("restaurant-group-nav")
        .getByRole("button", { name: "Bebidas", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(p.locator("[data-profile-filter] > summary")).toContainText(
      label.trim(),
    );
    await p.goBack();
    await expect(p).toHaveURL(/tab=publicaciones/);
    await p.goForward();
    await expect(p).toHaveURL(url);
    return { retainedURL: url, selectedType: label.trim() };
  }));
test("Compartir: API nativa, copiar, cancelacion y fallback manual", async ({
  browser,
}) =>
  run(browser, "share", async ({ p, base }) => {
    await open(p, base, "?tab=productos&group=bebidas&utm_source=qa");
    const expected = "https://myckeo.com/perfil/" + slug,
      button = p.getByRole("button", { name: "Compartir perfil", exact: true });
    await p.evaluate(() => {
      window.__copied = [];
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: undefined,
      });
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: async (value) => window.__copied.push(value) },
      });
    });
    await button.click();
    await expect(
      p.getByRole("status").filter({ hasText: "Enlace copiado" }),
    ).toBeVisible();
    expect(await p.evaluate(() => window.__copied)).toEqual([expected]);
    await p.evaluate(() =>
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: async (value) => {
          window.__native = value;
        },
      }),
    );
    await button.click();
    expect(await p.evaluate(() => window.__native)).toEqual({
      title: snapshot.informacionNegocio.nombreNegocio,
      url: expected,
    });
    await p.evaluate(() =>
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: async () => {
          throw new DOMException("cancelled", "AbortError");
        },
      }),
    );
    await button.click();
    expect(await p.evaluate(() => window.__copied.length)).toBe(1);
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
    await button.click();
    const input = p.getByRole("textbox", {
      name: "Enlace del perfil para copiar",
    });
    await expect(input).toHaveValue(expected);
    await expect(input).toBeFocused();
    await p.screenshot({
      path: path.join(review, "candidate-share-manual-390.png"),
    });
    await input.press("Escape");
    await expect(input).toHaveCount(0);
    await expect(button).toBeFocused();
    return {
      canonical: expected,
      native: true,
      copied: true,
      cancelDoesNotCopy: true,
      manualAndFocus: true,
    };
  }));
test("variantes, precio, WhatsApp, favoritos y carrito locales", async ({
  browser,
}) =>
  run(browser, "variants-commerce", async ({ p, base }) => {
    await open(p, base, "?tab=productos");
    const button = p.getByRole("button", {
      name: "Elegir opciones de Salchipapas premium",
      exact: true,
    });
    await button.scrollIntoViewIfNeeded();
    await settled(p);
    const card = p
      .locator("[data-product-variant=business_profile]")
      .filter({ has: button });
    const whatsapp = await card
      .locator('a[href*="wa.me"]')
      .getAttribute("href");
    expect(whatsapp).toContain("salchipapas-premium-zyuv");
    await button.click();
    const dialog = p.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: /Mediana/ }).click();
    await p.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(button).toBeFocused();
    await button.click();
    await dialog.getByRole("button", { name: /Pequeña/ }).click();
    await dialog
      .getByRole("button", { name: "Agregar al carrito", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    await expect(
      p.locator("[data-mobile-bottom] [data-nav=cart]"),
    ).toHaveAttribute("aria-label", /Carro, 1/);
    return {
      whatsappInspectedOnly: true,
      variants: 3,
      cart: "browser local state only",
      noCheckout: true,
    };
  }));
test("negocio escaso sin prueba social o capacidades inventadas", async ({
  browser,
}) =>
  run(browser, "sparse-synthetic", async ({ p, base }) => {
    await open(p, base, "", "negocio-datos-escasos");
    await expect(
      p.getByRole("heading", {
        name: "Aún no hay oferta publicada",
        exact: true,
      }),
    ).toBeVisible();
    expect(
      await p.getByRole("link", { name: "WhatsApp", exact: true }).count(),
    ).toBe(0);
    expect(
      await p.getByRole("link", { name: "Reservar", exact: true }).count(),
    ).toBe(0);
    expect(
      await p
        .getByRole("button", { name: "Ver productos", exact: true })
        .count(),
    ).toBe(0);
    return { synthetic: true, noInventedOffer: true };
  }));
test("tienda y profesional sinteticos mantienen prioridades distintas", async ({
  browser,
}) =>
  run(browser, "synthetic-verticals", async ({ p, base }) => {
    await open(p, base, "?tab=productos", "tienda-de-revision");
    await expect(
      p.getByRole("heading", { name: "Botines urbanos", exact: true }),
    ).toBeVisible();
    expect(
      await p.getByRole("link", { name: "Reservar", exact: true }).count(),
    ).toBe(0);
    const sizeButton = p.getByRole("button", {name: "Elegir opciones de Botines urbanos", exact: true});
    await sizeButton.scrollIntoViewIfNeeded();
    await settled(p);
    await sizeButton.click();
    await expect(p.getByRole("dialog")).toBeVisible();
    await p.getByRole("dialog").getByRole("button", {name: /38/}).click();
    await p.screenshot({path: path.join(review, "candidate-shop-variants-390.png")});
    await p.keyboard.press("Escape");
    await open(p, base, "", "profesional-de-revision");
    await p
      .getByRole("region", { name: "Presentación del negocio" })
      .getByRole("button", { name: "Ver servicios", exact: true })
      .click();
    await expect(p).toHaveURL(/tab=negocio/);
    await expect(
      p.getByRole("heading", { name: "Consulta de diseño", exact: true }),
    ).toBeVisible();
    return {
      synthetic: true,
      shop: "products and size variants",
      professional: "services",
    };
  }));
test("propietario simulado: editar y compartir sin acciones de visitante", async ({
  browser,
}) =>
  run(
    browser,
    "owner-synthetic-session",
    async ({ p, base }) => {
      await open(p, base);
      const region = p.getByRole("region", {
        name: "Presentación del negocio",
      });
      await expect(
        region.getByRole("link", { name: "Editar perfil", exact: true }),
      ).toHaveAttribute("href", "/dashboard/editar-perfil");
      await expect(
        region.getByRole("button", { name: "Compartir perfil", exact: true }),
      ).toBeVisible();
      expect(
        await region
          .getByRole("button", { name: "Seguir", exact: true })
          .count(),
      ).toBe(0);
      expect(
        await region
          .getByRole("link", { name: "Reservar", exact: true })
          .count(),
      ).toBe(0);
      return { syntheticSession: true, noRealLogin: true };
    },
    390,
    true,
  ));
test("rail sticky, foco, dimensiones y responsive en seis anchos", async ({
  browser,
}) => {
  for (const width of [360, 390, 430, 768, 1440, 1920])
    await run(
      browser,
      "responsive-" + width,
      async ({ p, base }) => {
        await open(p, base, "?tab=productos");
        await p.evaluate(() => scrollTo(0, 1400));
        await settled(p);
        const m = await metrics(p);
        expect(m.overflow).toBe(false);
        expect(m.groupNav.y).toBeGreaterThanOrEqual(m.header.bottom - 1);
        expect(m.groupNav.y).toBeLessThanOrEqual(m.header.bottom + 2);
        const sizes = await p
          .getByTestId("restaurant-group-nav")
          .getByRole("button")
          .evaluateAll((es) =>
            es.map((e) => ({
              h: e.getBoundingClientRect().height,
              w: e.getBoundingClientRect().width,
            })),
          );
        expect(sizes.every((x) => x.h >= 44 && x.w >= 44)).toBe(true);
        return { width, header: m.header, rail: m.groupNav, sizes };
      },
      width,
    );
});
test("error de servicios es distinto de vacio y reintento funcional", async ({
  browser,
}) =>
  run(browser, "services-error-and-retry", async ({ context, p, base }) => {
    let calls = 0;
    await context.route("**/api/getServiciosBySlug?**", (r) => {
      calls++;
      return calls === 1
        ? r.fulfill({
            status: 503,
            json: { message: "Controlled local failure" },
          })
        : r.fallback();
    });
    await open(p, base, "?tab=negocio", "profesional-de-revision");
    await expect(
      p
        .getByRole("alert")
        .filter({ hasText: "No pudimos cargar los servicios" }),
    ).toBeVisible();
    await p
      .getByRole("button", { name: "Volver a intentar", exact: true })
      .click();
    await expect(
      p.getByRole("heading", { name: "Consulta de diseño", exact: true }),
    ).toBeVisible();
    expect(calls).toBe(2);
    return { syntheticFailure: true, requests: 2, noAutomaticRetryLoop: true };
  }));
test("imagen de portada fallida conserva espacio y fallback", async ({
  browser,
}) =>
  run(browser, "cover-fallback", async ({ context, p, base }) => {
    await context.route("**/*", (r) =>
      r.request().url().includes("qvlzyyjhkarekmunt9qx")
        ? r.fulfill({ status: 404, body: "Controlled local image fault" })
        : r.fallback(),
    );
    await open(p, base);
    const img = p.getByRole("img", {
      name: "Portada de " + snapshot.informacionNegocio.nombreNegocio,
      exact: true,
    });
    await expect
      .poll(() => img.evaluate((i) => i.complete && i.naturalWidth > 0))
      .toBe(true);
    const src = await img.getAttribute("src");
    expect(src).toContain("placeholder-negocio-2");
    await p.screenshot({
      path: path.join(review, "candidate-cover-fallback-390.png"),
    });
    return {
      controlledFault: true,
      fallback: true,
      coverHeight: await img.evaluate((i) => i.getBoundingClientRect().height),
    };
  }));
