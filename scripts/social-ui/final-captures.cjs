// Synthetic local visual evidence. Does not submit contacts, orders or accounts.
const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
const path = require("node:path");
const root = "/home/nico/myckeo-evidence/social-ui-polish-v1-final-20261201";
const phase = process.argv[2] || "after";
const base = process.env.SOCIAL_FINAL_URL || "http://localhost:3230";
if (!/^http:\/\/(localhost|127\.0\.0\.1):(3230|3228)$/.test(base))
  throw Error("Local candidate only");
(async () => {
  const b = await chromium.launch();
  const records = [];
  await fs.mkdir(path.join(root, phase), { recursive: true });
  const targets = [
    ["menu-scroll", "/perfil/social-ui-0?tab=productos", [320, 390, 1440]],
    ["actions", "/perfil/social-ui-actions", [390, 1440]],
    ["few-data", "/perfil/social-ui-professional", [390, 1440]],
    ["mixed", "/perfil/social-ui-0", [390, 1440]],
    ["empty", "/perfil/social-ui-empty", [390]],
    ["businesses", "/", [390, 1440, 1920]],
    ["products", "/", [320, 390, 1440, 1920]],
  ];
  for (const [name, route, widths] of targets.filter(
    (t) =>
      !process.env.SOCIAL_FINAL_ONLY || t[0] === process.env.SOCIAL_FINAL_ONLY,
  ))
    for (const width of widths) {
      const c = await b.newContext({
        viewport: { width, height: 1000 },
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
      });
      await c.addCookies([
        {
          name: "myckeo-consent",
          value: "true",
          domain: "localhost",
          path: "/",
        },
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
      await p.goto(base + route, {
        waitUntil: "domcontentloaded",
        timeout: 120000,
      });
      await expect(
        p
          .locator(
            route === "/" ? "[data-feed-item-key]" : "[data-business-profile]",
          )
          .first(),
      ).toBeVisible({ timeout: 120000 });
      if (name === "businesses" || name === "products") {
        await p
          .getByRole("button", {
            name:
              "Cambiar a pestaña " +
              (name === "businesses" ? "Negocios" : "Productos"),
            exact: true,
          })
          .click();
        await expect(
          p
            .locator(
              '[data-feed-item-key^="' +
                (name === "businesses" ? "business" : "product") +
                '-"]',
            )
            .first(),
        ).toBeVisible({ timeout: 45000 });
      }
      await p.waitForLoadState("networkidle", { timeout: 45000 });
      await p.waitForFunction(
        () =>
          [...document.querySelectorAll("[data-product-variant]")].every(
            (e) => Number(getComputedStyle(e).opacity) >= 0.99,
          ),
        { timeout: 45000 },
      );
      await p.waitForTimeout(800);
      if (name === "menu-scroll") {
        await p.evaluate(() => scrollTo(0, 650));
        await p.waitForTimeout(300);
      }
      const file = `${name}-${width}.png`;
      await p.screenshot({
        path: path.join(root, phase, file),
        animations: "disabled",
      });
      records.push({
        name,
        route,
        width,
        file,
        phase,
        data: await p.evaluate(() => {
          const box = (e) => {
            if (!e) return null;
            const r = e.getBoundingClientRect();
            return { x: r.x, y: r.y, width: r.width, height: r.height };
          };
          return {
            viewport: innerWidth,
            scale: visualViewport.scale,
            dpr: devicePixelRatio,
            scrollY,
            overflow: document.documentElement.scrollWidth > innerWidth,
            header: box(document.querySelector("header")),
            groupRail: box(
              document.querySelector('[data-testid="restaurant-group-nav"]'),
            ),
            cards: [...document.querySelectorAll("[data-feed-item-key]")].map(
              (e) => ({ key: e.dataset.feedItemKey, box: box(e) }),
            ),
            home: [
              ...document.querySelectorAll(
                "[data-profile-home] section,[data-profile-home] aside",
              ),
            ].map((e) => ({
              label: e.getAttribute("aria-label"),
              box: box(e),
            })),
          };
        }),
      });
      await c.close();
    }
  await fs.writeFile(
    path.join(
      root,
      `captures-${phase}${process.env.SOCIAL_FINAL_ONLY ? "-" + process.env.SOCIAL_FINAL_ONLY : ""}.json`,
    ),
    JSON.stringify(records, null, 2),
  );
  await b.close();
  console.log(`${records.length} captured (${phase})`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
