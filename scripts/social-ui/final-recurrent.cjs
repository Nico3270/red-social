// V0 is unverified persisted IDs, not the confirmed V1 impression scenario.
const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
const root = "/home/nico/myckeo-evidence/social-ui-polish-v1-final-20261201";
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({
    viewport: { width: 1440, height: 1000 },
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
        version: 0,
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
      }),
    ),
  );
  const p = await c.newPage();
  await p.goto("http://localhost:3230/", { waitUntil: "networkidle" });
  await expect(
    p.locator('[data-feed-item-key^="publication-"]').first(),
  ).toBeVisible({ timeout: 45000 });
  await expect(
    p.getByText("Cargando contenido de tu ciudad...", { exact: true }),
  ).toHaveCount(0);
  await p.waitForFunction(() =>
    [...document.querySelectorAll("[data-product-variant]")].every(
      (e) => Number(getComputedStyle(e).opacity) >= 0.99,
    ),
  );
  await p.waitForTimeout(1200);
  await p.screenshot({
    path: root + "/after/recurrent-v0-stable-1440.png",
    animations: "disabled",
  });
  const data = await p.evaluate(() => ({
    keys: [...document.querySelectorAll("[data-feed-item-key]")].map(
      (e) => e.dataset.feedItemKey,
    ),
    persisted: JSON.parse(localStorage.getItem("preferences-storage")),
    viewport: innerWidth,
    scale: visualViewport.scale,
  }));
  await fs.writeFile(
    root + "/recurrent-v0-stable.json",
    JSON.stringify(
      {
        scenario:
          "V0 legacy IDs, same two IDs as historical comparison; settled after migration, V1 confirmed history is a different initial state",
        ...data,
      },
      null,
      2,
    ),
  );
  await b.close();
  console.log("V0 stabilized capture passed");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
