const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
  p.setDefaultNavigationTimeout(120000);
  const url =
    "https://myckeo.com/perfil/parrilla-internacional-tunja-tunja-r3jq?tab=productos";
  await p.goto(url, { waitUntil: "networkidle" });
  const urls = () =>
    p
      .locator('a[href*="/producto/"]')
      .evaluateAll((es) => [...new Set(es.map((e) => e.getAttribute("href")))]);
  const all = await urls();
  const labels = await p
    .locator('[data-testid="restaurant-group-nav"] button')
    .allTextContents();
  const groups = [];
  for (const name of labels.filter((x) => x !== "Todo")) {
    const before = JSON.stringify((await urls()).sort());
    await p
      .locator('[data-testid="restaurant-group-nav"]')
      .getByRole("button", { name, exact: true })
      .click();
    await expect
      .poll(async () => JSON.stringify((await urls()).sort()), {
        timeout: 30000,
      })
      .not.toBe(before);
    await p.waitForTimeout(500);
    groups.push({ name, products: await urls() });
  }
  for (const g of groups)
    g.highlighted = g.products.filter((url) =>
      new URL(url, "https://myckeo.com").searchParams.has("group"),
    );
  const assigned = new Set(
    groups
      .flatMap((g) => g.highlighted)
      .map((url) => new URL(url, "https://myckeo.com").pathname),
  );
  const report = {
    source: "anonymous public read only",
    url,
    all,
    groups,
    ungrouped: all.filter(
      (id) => !assigned.has(new URL(id, "https://myckeo.com").pathname),
    ),
    interpretation:
      "Complete inventory remains mounted; group membership uses contextual highlighted links",
  };
  await fs.writeFile(
    "/home/nico/myckeo-evidence/social-ui-polish-v1-20261201/public-groups.json",
    JSON.stringify(report, null, 2),
  );
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
