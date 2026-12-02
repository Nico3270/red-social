const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
const out = "/tmp/myckeo-product-combined-evidence";
let browser;
(async () => {
  await fs.mkdir(out, { recursive: true });
  browser = await chromium.launch();
  const rows = [];
  for (const [phase, port] of [
    ["before", 3235],
    ["after", 3236],
  ]) {
    const base = `http://127.0.0.1:${port}`;
    for (const [kind, route, widths] of [
      [
        "product",
        "/producto/zenshorts-review-local",
        [320, 390, 768, 769, 1440, 1920],
      ],
      ["home", "/", [390, 1440]],
      ["profile", "/perfil/product-review-local", [390, 1440]],
      ["catalog", "/perfil/product-review-local?tab=productos", [390, 1440]],
    ])
      for (const width of widths) {
        const context = await browser.newContext({
          viewport: { width, height: 1000 },
          deviceScaleFactor: 1,
          reducedMotion: "reduce",
        });
        await context.addCookies([
          { name: "myckeo-consent", value: "false", url: base },
        ]);
        await context.addInitScript(() =>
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
        await context.route("**/*", (r) =>
          new URL(r.request().url()).origin === base ? r.continue() : r.abort(),
        );
        const p = await context.newPage();
        p.setDefaultTimeout(30000);
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        const session = p.waitForResponse(
          (r) => r.url().endsWith("/api/auth/session") && r.status() === 200,
        );
        await p.goto(base + route, {
          waitUntil: "domcontentloaded",
          timeout: 90000,
        });
        await session;
        await expect(
          p
            .locator(
              kind === "product"
                ? '[data-testid="product-detail-view"]'
                : kind === "home"
                  ? "[data-feed-item-key]"
                  : "[data-business-profile]",
            )
            .first(),
        ).toBeVisible({ timeout: 90000 });
        await p.evaluate(() => document.fonts.ready);
        async function visibleImages() {
          await expect
            .poll(
              () =>
                p.locator("main img").evaluateAll(
                  (imgs) =>
                    new Promise((resolve) => {
                      if (!imgs.length) return resolve(true);
                      const seen = new Map();
                      const observer = new IntersectionObserver((entries) => {
                        for (const entry of entries)
                          seen.set(
                            entry.target,
                            entry.isIntersecting &&
                              entry.intersectionRect.width > 0 &&
                              entry.intersectionRect.height > 0,
                          );
                        if (seen.size === imgs.length) {
                          observer.disconnect();
                          resolve(
                            imgs
                              .filter((i) => seen.get(i))
                              .every((i) => i.complete && i.naturalWidth > 0),
                          );
                        }
                      });
                      imgs.forEach((i) => observer.observe(i));
                    }),
                ),
              { timeout: 30000 },
            )
            .toBe(true);
          await expect
            .poll(
              () =>
                p
                  .locator("[data-product-variant]")
                  .evaluateAll((cards) =>
                    cards.every(
                      (el) => Number(getComputedStyle(el).opacity) > 0.99,
                    ),
                  ),
              { timeout: 10000 },
            )
            .toBe(true);
        }
        async function measure() {
          return p.evaluate(() => {
            const rect = (s) => {
              const e = document.querySelector(s);
              if (!e) return null;
              const r = e.getBoundingClientRect();
              return {
                x: r.x,
                y: r.y,
                width: r.width,
                height: r.height,
                bottom: r.bottom,
              };
            };
            return {
              viewport: {
                width: innerWidth,
                height: innerHeight,
                dpr: devicePixelRatio,
                scale: visualViewport.scale,
              },
              scrollY,
              scrollWidth: document.documentElement.scrollWidth,
              header: rect("header"),
              page: rect("[data-product-page]"),
              detail: rect('[data-testid="product-detail-view"]'),
              gallery: rect('section[aria-label="Imágenes de ZenShorts"]'),
              title: rect("h1"),
              commerce: rect("[data-product-commerce]"),
              cart: rect('[data-testid="product-detail-cart-trigger"]'),
              whatsapp: rect('[data-testid="product-detail-whatsapp"]'),
              profile: rect("[data-business-profile]"),
              feedKeys: [...document.querySelectorAll("[data-feed-item-key]")]
                .slice(0, 10)
                .map((e) => e.dataset.feedItemKey),
            };
          });
        }
        await visibleImages();
        await p.screenshot({
          path: `${out}/${phase}-${kind}-${width}-top.png`,
          animations: "disabled",
        });
        const top = await measure();
        await p.evaluate(() => scrollTo({ top: 600, behavior: "instant" }));
        await visibleImages();
        await p.screenshot({
          path: `${out}/${phase}-${kind}-${width}-scroll.png`,
          animations: "disabled",
        });
        const scroll = await measure();
        if (phase === "after") {
          expect(top.scrollWidth).toBe(width);
          expect(scroll.scrollWidth).toBe(width);
        }
        if (
          phase === "after" &&
          kind === "product" &&
          [390, 1440].includes(width)
        ) {
          const recommendations = p.getByRole("region", {
            name: "Más productos del negocio",
          });
          for (const card of await recommendations
            .locator("[data-product-variant]")
            .all()) {
            await card.scrollIntoViewIfNeeded();
            await expect
              .poll(() =>
                card
                  .locator("img")
                  .evaluateAll((imgs) =>
                    imgs.every((i) => i.complete && i.naturalWidth > 0),
                  ),
              )
              .toBe(true);
            const button = card
              .getByRole("button", {
                name: /Elegir opciones|Ver opciones|Agregar|agotado/,
              })
              .first();
            // Sold recommendations may expose a disabled action with its original accessible name.
            await expect(button).toBeVisible();
          }
          await recommendations.screenshot({
            path: `${out}/after-product-${width}-recommendations.png`,
            animations: "disabled",
          });
        }
        rows.push({ phase, kind, width, top, scroll, pageErrors: errors });
        await fs.writeFile(
          `${out}/measurements.json`,
          JSON.stringify(rows, null, 2),
        );
        console.log(
          `${phase} ${kind} ${width}: header=${top.header?.height} detail.y=${top.detail?.y} overflow=${top.scrollWidth - width}`,
        );
        await context.close();
      }
  }
  for (const kind of ["home", "profile", "catalog"])
    for (const width of [390, 1440]) {
      const before = rows.find(
          (r) => r.phase === "before" && r.kind === kind && r.width === width,
        ),
        after = rows.find(
          (r) => r.phase === "after" && r.kind === kind && r.width === width,
        );
      expect(after.top.header).toEqual(before.top.header);
      expect(after.top.title).toEqual(before.top.title);
      if (kind === "profile" || kind === "catalog")
        expect(after.top.profile).toEqual(before.top.profile);
      else expect(after.top.feedKeys).toEqual(before.top.feedKeys);
    }
  await browser.close();
  console.log(
    "24 route/viewport captures completed; shared home/profile geometry and content preserved",
  );
})().catch(async (e) => {
  console.error(e);
  await browser?.close();
  process.exitCode = 1;
});
