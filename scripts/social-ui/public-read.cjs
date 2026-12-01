// Public, anonymous reads only. No local credentials or browser profile used.
const { chromium } = require("@playwright/test");
const fs = require("node:fs/promises");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
  await p.goto(
    "https://myckeo.com/perfil/parrilla-internacional-tunja-tunja-r3jq?tab=productos",
    { waitUntil: "networkidle", timeout: 120000 },
  );
  await p.waitForTimeout(2000);
  const report = await p.evaluate(() => ({
    url: location.href,
    title: document.title,
    products: [
      ...new Map(
        [...document.querySelectorAll('a[href*="/producto/"]')].map((a) => [
          a.getAttribute("href"),
          a.textContent?.trim(),
        ]),
      ).entries(),
    ],
    groups: [
      ...document.querySelectorAll(
        '[data-testid="restaurant-group-nav"] button',
      ),
    ].map((b) => ({
      label: b.textContent,
      pressed: b.getAttribute("aria-pressed"),
    })),
    canonical: document.querySelector('link[rel="canonical"]')?.href,
    robots: document.querySelector('meta[name="robots"]')?.content,
  }));
  await fs.writeFile(
    "/home/nico/myckeo-evidence/social-ui-polish-v1-20261201/public-inventory.json",
    JSON.stringify(report, null, 2),
  );
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
