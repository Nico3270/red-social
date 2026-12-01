// Only the missing mobile frame: the selected product favorite below the fold.
const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({
    viewport: { width: 390, height: 1000 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  await c.addCookies([
    { name: "myckeo-consent", value: "true", domain: "localhost", path: "/" },
  ]);
  const p = await c.newPage();
  await p.goto("http://localhost:3228/perfil/social-ui-actions", {
    waitUntil: "domcontentloaded",
  });
  const f = p.getByRole("button", {
    name: "Guardar Producto de prueba · favoritos en favoritos",
    exact: true,
  });
  await expect(f).toHaveAttribute("aria-pressed", "false");
  await f.click();
  await expect(f).toHaveAttribute("aria-pressed", "true");
  await f.evaluate((e) =>
    scrollTo(0, Math.max(0, e.getBoundingClientRect().top + scrollY - 180)),
  );
  await p.waitForTimeout(300);
  const root = "/home/nico/myckeo-evidence/social-ui-polish-v1-20261201";
  await p.screenshot({
    path: root + "/after/review-actions-favorite-390.png",
    animations: "disabled",
  });
  await fs.writeFile(
    root + "/review-favorite.json",
    JSON.stringify(
      {
        fixture: "social-ui-actions, synthetic UNLISTED",
        viewport: 390,
        control: await f.getAttribute("aria-label"),
        before: false,
        after: await f.getAttribute("aria-pressed"),
        bounds: await f.boundingBox(),
      },
      null,
      2,
    ),
  );
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
