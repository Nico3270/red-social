const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
const root = "/home/nico/myckeo-evidence/social-ui-polish-v1-final-20261201";
const phase = process.argv[2] || "after";
const base =
  phase === "before" ? "http://localhost:3228" : "http://localhost:3230";
(async () => {
  const b = await chromium.launch();
  const rows = [];
  const push = rows.push.bind(rows);
  rows.push = (...items) => {
    push(...items);
    require("node:fs").writeFileSync(
      root + "/interactions-" + phase + ".json",
      JSON.stringify(rows, null, 2),
    );
    console.log(items.map((x) => x.case + " " + x.width).join(", "));
    return rows.length;
  };
  async function page(width, route) {
    const c = await b.newContext({
      viewport: { width, height: 1000 },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
    });
    await c.addCookies([
      { name: "myckeo-consent", value: "true", domain: "localhost", path: "/" },
    ]);
    await c.addInitScript(() =>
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
      ),
    );
    const p = await c.newPage();
    await p.goto(base + route, { waitUntil: "networkidle", timeout: 90000 });
    return [c, p];
  }
  for (const width of [320, 390, 1440]) {
    const [c, p] = await page(width, "/perfil/social-ui-0?tab=productos");
    const fav = p.getByRole("button", {
      name: "Guardar Plato de prueba 1 en favoritos",
      exact: true,
    });
    await expect(fav).toBeVisible();
    await p.evaluate(() => scrollTo(0, 650));
    const inspection = await fav.evaluate((e) => {
      const r = e.getBoundingClientRect();
      const x = r.x + r.width / 2,
        y = r.y + r.height / 2;
      const hit = document.elementFromPoint(x, y);
      const ancestors = [];
      for (let n = e; n; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (
          s.zIndex !== "auto" ||
          s.isolation === "isolate" ||
          s.transform !== "none"
        )
          ancestors.push({
            tag: n.tagName,
            classes: n.className,
            z: s.zIndex,
            isolation: s.isolation,
            transform: s.transform,
          });
      }
      return {
        x,
        y,
        hit:
          hit?.closest("button")?.getAttribute("aria-label") ||
          hit?.closest("button")?.textContent.trim(),
        hitsRail: !!hit?.closest('[data-testid="restaurant-group-nav"]'),
        ancestors,
      };
    });
    if (phase === "after") {
      if (width === 390) {
        expect(inspection.hitsRail).toBe(true);
        expect(inspection.hit).toContain("Bebidas");
        await p.mouse.click(inspection.x, inspection.y);
        await expect(
          p
            .getByTestId("restaurant-group-nav")
            .getByRole("button", { name: "Bebidas", exact: true }),
        ).toHaveAttribute("aria-pressed", "true");
        await expect(fav).toHaveAttribute("aria-pressed", "false");
        expect(new URL(p.url()).searchParams.get("group")).toBe("grupo-1");
      }
      // Return to complete inventory and interact while the card is actually exposed.
      await p.goto(base + "/perfil/social-ui-0?tab=productos", {
        waitUntil: "networkidle",
      });
      await fav.click();
      await expect(fav).toHaveAttribute("aria-pressed", "true");
      await p.reload({ waitUntil: "networkidle" });
      await expect(fav).toHaveAttribute("aria-pressed", "true");
      const card = p
        .locator('[data-product-variant="business_profile"]')
        .filter({
          has: p.getByRole("heading", {
            name: "Plato de prueba 1",
            exact: true,
          }),
        });
      const choose = card.getByRole("button", {
        name: "Elegir opciones de Plato de prueba 1",
        exact: true,
      });
      await choose.click();
      const dialog = p.getByRole("dialog");
      await expect(dialog).toBeVisible();
      expect(
        await dialog.evaluate((e) => {
          const r = e.getBoundingClientRect();
          return !!document
            .elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
            ?.closest('[role="dialog"]');
        }),
      ).toBe(true);
      await p.screenshot({
        path: `${root}/after/dialog-${width}.png`,
        animations: "disabled",
      });
      await p.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      if (width <= 390) {
        const footer = await card.evaluate((e) => {
          const price = [...e.querySelectorAll("span")].find(
            (e) => /^\$/.test(e.textContent.trim()) && e.children.length === 0,
          );
          const wa = e.querySelector('a[href^="https://wa.me"]');
          const cart = e.querySelector('button[aria-label^="Elegir opciones"]');
          return [price, wa, cart].map((e) => {
            const r = e.getBoundingClientRect();
            return { y: r.y, h: r.height, w: r.width };
          });
        });
        expect(
          Math.max(...footer.map((r) => r.y)) -
            Math.min(...footer.map((r) => r.y)),
        ).toBeLessThan(25);
        rows.push({ case: "mobile-profile-purchase-row", width, footer });
      }
    }
    rows.push({ case: "filter-stacking", phase, width, ...inspection });
    await c.close();
  }
  if (phase === "after") {
    for (const width of [390, 1440])
      for (const [slug, mode] of [
        ["social-ui-actions", "offer"],
        ["social-ui-professional", "offer"],
        ["social-ui-0", "mixed"],
        ["social-ui-empty", "empty"],
        ["social-ui-social-only", "social"],
      ]) {
        const [c, p] = await page(width, "/perfil/" + slug);
        const home = p.locator("[data-profile-home]");
        if (mode === "empty") {
          await expect(
            p.getByRole("heading", {
              name: "Aún no hay oferta publicada",
              exact: true,
            }),
          ).toBeVisible();
          await expect(home).toHaveCount(0);
          rows.push({
            case: "profile-home-content",
            width,
            slug,
            mode,
            existingEmptyPreserved: true,
          });
          await c.close();
          continue;
        }
        await expect(home).toBeVisible();
        const social = home.getByRole("region", {
          name: "Publicaciones del negocio",
          exact: true,
        });
        const offer = home.getByRole("complementary", {
          name: "Oferta del negocio",
          exact: true,
        });
        if (mode === "offer") {
          await expect(home.locator("[data-offer-first]")).toHaveCount(1);
          const a = await offer.boundingBox(),
            s = await social.boundingBox();
          expect(a.y).toBeLessThan(s.y);
          expect(s.height).toBeLessThan(80);
        }
        if (mode === "mixed") {
          await expect(home.locator("[data-offer-first]")).toHaveCount(0);
          await expect(social.locator("article").first()).toBeVisible();
          await expect(offer).toBeVisible();
        }
        if (mode === "social") {
          await expect(offer).toHaveCount(0);
          await expect(social.locator("article").first()).toBeVisible();
        }
        if (mode === "empty") {
          await expect(offer).toHaveCount(0);
          await expect(social).toContainText("aún no tiene publicaciones");
        }
        rows.push({
          case: "profile-home-content",
          width,
          slug,
          mode,
          social: await social.boundingBox(),
          offer: (await offer.count()) ? await offer.boundingBox() : null,
        });
        await c.close();
      }
    for (const width of [320, 390, 1440, 1920]) {
      const [c, p] = await page(width, "/");
      await p
        .getByRole("button", {
          name: "Cambiar a pestaña Productos",
          exact: true,
        })
        .click();
      const cards = p.locator('[data-feed-item-key^="product-"]');
      await expect(cards.first()).toBeVisible({ timeout: 45000 });
      const geometry = await cards.evaluateAll((es) =>
        es.map((e) => {
          const card = e.querySelector("[data-product-variant]"),
            price = [...card.querySelectorAll("span")].find(
              (e) =>
                /^\$/.test(e.textContent.trim()) && e.children.length === 0,
            ),
            cart = [
              ...card.querySelectorAll(
                'button[aria-label$="al carrito"],button[aria-label^="Elegir opciones"]',
              ),
            ].find((e) => e.getBoundingClientRect().width > 0),
            wa = [...card.querySelectorAll('a[href^="https://wa.me"]')].find(
              (e) => e.getBoundingClientRect().width > 0,
            );
          const box = (e) => {
            const r = e.getBoundingClientRect();
            return { x: r.x, y: r.y, w: r.width, h: r.height };
          };
          return {
            key: e.dataset.feedItemKey,
            card: box(card),
            price: box(price),
            cart: box(cart),
            wa: box(wa),
            rowOffset: Math.round(
              cart.getBoundingClientRect().y - price.getBoundingClientRect().y,
            ),
          };
        }),
      );
      expect(geometry.length).toBeGreaterThan(0);
      if (width >= 1440) {
        expect(new Set(geometry.map((r) => r.rowOffset)).size).toBe(1);
        expect(
          Math.min(...geometry.map((r) => r.card.w)),
        ).toBeGreaterThanOrEqual(300);
      }
      const price = cards
        .first()
        .locator("span")
        .filter({ hasText: /^\$/ })
        .last();
      const old = await price.textContent();
      await price.evaluate((e) => (e.textContent = "$ 123.456.789.000"));
      expect(
        await price.evaluate((e) => {
          const r = e.getBoundingClientRect(),
            c = e.closest("[data-product-variant]").getBoundingClientRect();
          return r.right <= c.right && e.scrollWidth <= e.clientWidth + 1;
        }),
      ).toBe(true);
      expect(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await p.screenshot({
        path: `${root}/after/long-price-${width}.png`,
        animations: "disabled",
      });
      await price.evaluate((e, v) => (e.textContent = v), old);
      rows.push({
        case: "product-footer",
        width,
        geometry,
        longPriceContained: true,
      });
      await p
        .getByRole("button", {
          name: "Cambiar a pestaña Negocios",
          exact: true,
        })
        .click();
      await expect(
        p.locator('[data-feed-item-key^="business-"]').first(),
      ).toBeVisible();
      const tiers = await p
        .locator("[data-listing-tier]")
        .evaluateAll((es) =>
          es.map((e) => ({
            tier: Number(e.dataset.listingTier),
            title: e.querySelector("h2")?.textContent,
            keys: [...e.querySelectorAll("[data-feed-item-key]")].map(
              (e) => e.dataset.feedItemKey,
            ),
            width: e.querySelector("article")?.getBoundingClientRect().width,
          })),
        );
      expect(tiers.map((e) => e.tier)).toEqual(
        [...tiers.map((e) => e.tier)].sort(),
      );
      expect(new Set(tiers.flatMap((e) => e.keys)).size).toBe(
        tiers.flatMap((e) => e.keys).length,
      );
      if (width >= 1440)
        for (const t of tiers) expect(t.width).toBeLessThanOrEqual(800);
      rows.push({ case: "sparse-business-geography", width, tiers });
      if (width === 1440) {
        await p
          .getByRole("button", {
            name: "Cambiar a pestaña Servicios",
            exact: true,
          })
          .click();
        await expect(
          p.locator('[data-feed-item-key^="service-"]').first(),
        ).toBeVisible();
        await p.screenshot({
          path: root + "/after/services-1440.png",
          animations: "disabled",
        });
        rows.push({
          case: "sparse-service-reuse",
          width,
          keys: await p
            .locator("[data-feed-item-key]")
            .evaluateAll((es) => es.map((e) => e.dataset.feedItemKey)),
        });
      }
      await c.close();
    }
  }
  await fs.writeFile(
    `${root}/interactions-${phase}.json`,
    JSON.stringify(rows, null, 2),
  );
  await b.close();
  console.log(`${rows.length} checks passed (${phase})`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
