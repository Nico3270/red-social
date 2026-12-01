const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
const path = require("node:path");
const root = "/home/nico/myckeo-evidence/social-ui-polish-v1-20261201";
(async () => {
  const b = await chromium.launch();
  const records = [];
  const targets = [
    ["menu", "/perfil/social-ui-0?tab=productos", [1440, 390]],
    ["group", "/perfil/social-ui-0?group=grupo-0", [1440]],
    ["section", "/perfil/social-ui-section-shop?section=accesorios", [1440]],
    ["empty-offer", "/perfil/social-ui-empty", [1440, 390]],
    ["few-data", "/perfil/social-ui-professional", [1440]],
    ["actions", "/perfil/social-ui-actions", [1440, 390]],
    ["scroll", "/", [1440, 390]],
  ];
  for (const [name, route, widths] of targets)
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
      await c.addInitScript(() => {
        if (!localStorage.getItem("preferences-storage"))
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
          );
      });
      const p = await c.newPage();
      await p.goto("http://localhost:3228" + route, {
        waitUntil: "domcontentloaded",
      });
      await expect(
        p
          .locator(
            route === "/" ? "[data-feed-item-key]" : "[data-business-profile]",
          )
          .first(),
      ).toBeVisible({ timeout: 30000 });
      await p.waitForTimeout(800);
      if (name === "actions") {
        await expect(
          p.getByRole("link", { name: "Evalúanos", exact: true }),
        ).toBeVisible();
        const fav = p.getByRole("button", {
          name: "Guardar Producto de prueba · favoritos en favoritos",
          exact: true,
        });
        await fav.click();
        await expect(fav).toHaveAttribute("aria-pressed", "true");
        await p.evaluate(() => scrollTo(0, 0));
      }
      if (name === "scroll") {
        await p.evaluate(() => scrollTo(0, 650));
        await p.waitForTimeout(350);
      }
      const file = `review-${name}-${width}.png`;
      await p.screenshot({
        path: path.join(root, "after", file),
        animations: "disabled",
      });
      records.push({
        file,
        case: name,
        route,
        width,
        height: 1000,
        fixture: "synthetic, anonymous",
        data: await p.evaluate(() => ({
          scrollY,
          scale: visualViewport.scale,
          headerBottom: document
            .querySelector("header")
            ?.getBoundingClientRect().bottom,
          buttons: [
            ...document.querySelectorAll(
              "[data-business-profile] button,[data-business-profile] a",
            ),
          ]
            .map((e) => ({
              name: e.getAttribute("aria-label") || e.textContent.trim(),
              pressed: e.getAttribute("aria-pressed"),
              href: e.getAttribute("href"),
            }))
            .filter((e) => e.name),
        })),
      });
      await c.close();
    }
  await fs.writeFile(
    path.join(root, "review-captures.json"),
    JSON.stringify(records, null, 2),
  );
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
