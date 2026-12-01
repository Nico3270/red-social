const { chromium } = require("@playwright/test");
const fs = require("node:fs/promises");
const path = require("node:path");
const out =
  process.env.SOCIAL_UI_EVIDENCE ||
  "/home/nico/myckeo-evidence/social-ui-polish-v1-20261201";
const phase = process.argv[2] || "before";
(async () => {
  const browser = await chromium.launch({ headless: true });
  const report = [];
  for (const width of [320, 390, 430, 1279, 1280, 1439, 1440, 1920]) {
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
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
    const page = await context.newPage();
    for (const [name, url] of [
      ["home", "/"],
      ["profile", "/perfil/social-ui-0"],
      ["inicio", "/perfil/social-ui-0?tab=inicio"],
    ]) {
      await page.goto("http://localhost:3228" + url, {
        waitUntil: "networkidle",
        timeout: 120000,
      });
      await page
        .locator(
          name === "home"
            ? "[data-feed-item-key]"
            : 'nav[aria-label="Contenido del negocio"]',
        )
        .first()
        .waitFor({ timeout: 60000 });
      await page.waitForTimeout(1300);
      await fs.mkdir(path.join(out, phase), { recursive: true });
      await page.screenshot({
        animations: "disabled",
        path: path.join(out, phase, `${name}-${width}.png`),
      });
      report.push(
        await page.evaluate(
          ({ name, width }) => {
            const box = (s) => {
              const e = document.querySelector(s);
              if (!e) return null;
              const r = e.getBoundingClientRect();
              return { x: r.x, y: r.y, width: r.width, height: r.height };
            };
            return {
              name,
              width,
              viewport: innerWidth,
              scale: visualViewport.scale,
              dpr: devicePixelRatio,
              overflow: document.documentElement.scrollWidth > innerWidth,
              header: box("header"),
              scope: box("[data-centered-discovery]"),
              navigation: box("[data-discovery-navigation]"),
              columns: box("[data-desktop-tier] > div"),
              mainColumn: box("[data-desktop-tier] > div > div"),
              sideColumn: box("[data-desktop-tier] aside"),
              publication: box('[data-feed-item-key^="publication-"]'),
              profile: box("[data-business-profile]"),
              identity: box("[data-business-profile] > section"),
              tabs: box('nav[aria-label="Contenido del negocio"]'),
              cards: [...document.querySelectorAll("[data-feed-item-key]")].map(
                (e) => e.dataset.feedItemKey,
              ),
              seen: JSON.parse(localStorage.getItem("preferences-storage"))
                .state.seenIds,
            };
          },
          { name, width },
        ),
      );
    }
    await context.close();
  }
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
  });
  await context.addInitScript(() =>
    localStorage.setItem(
      "preferences-storage",
      JSON.stringify({
        state: {
          ciudad: "Tunja",
          departamento: "Boyacá",
          preferencias: [],
          secciones: [],
          seenIds: [
            "pub-social-ui-publication-0-0",
            "pub-social-ui-publication-0-1",
          ],
          userLat: null,
          userLong: null,
        },
        version: 0,
      }),
    ),
  );
  const page = await context.newPage();
  await page.goto("http://localhost:3228/", {
    waitUntil: "networkidle",
    timeout: 120000,
  });
  await page.waitForTimeout(1000);
  await page.screenshot({
    animations: "disabled",
    path: path.join(out, phase, "recurrent-1440.png"),
  });
  report.push({
    name: "recurrent",
    cards: await page
      .locator("[data-feed-item-key]")
      .evaluateAll((es) => es.map((e) => e.dataset.feedItemKey)),
  });
  await fs.writeFile(
    path.join(out, phase, "measurements.json"),
    JSON.stringify(report, null, 2),
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
