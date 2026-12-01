const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { pathToFileURL, fileURLToPath } = require("node:url");
(async () => {
  const dir = path.resolve(process.argv[2]);
  const b = await chromium.launch();
  const c = await b.newContext({
    offline: true,
    viewport: { width: 1440, height: 1000 },
  });
  const p = await c.newPage();
  const requests = [],
    errors = [];
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(pathToFileURL(path.join(dir, "index.html")).href);
  await expect(
    p.getByRole("heading", {
      name: "Cuatro ajustes para revisión final",
      exact: true,
    }),
  ).toBeVisible();
  let comparisons = 0,
    galleries = 0;
  async function decode() {
    await p.evaluate(() =>
      Promise.all([...document.images].map((i) => i.decode())),
    );
  }
  for (const v of await p
    .locator("#case option")
    .evaluateAll((es) => es.map((e) => e.value))) {
    await p.locator("#case").selectOption(v);
    await decode();
    comparisons++;
  }
  await p.locator("#fit").selectOption("actual");
  await expect(p.locator("#pair")).toHaveClass("pair actual");
  await p.locator("#fit").selectOption("fit");
  for (const v of await p
    .locator("#gallery-select option")
    .evaluateAll((es) => es.map((e) => e.value))) {
    await p.locator("#gallery-select").selectOption(v);
    await decode();
    galleries++;
  }
  for (const link of await p
    .locator("a[href]")
    .evaluateAll((es) => es.map((e) => e.href))) {
    const u = new URL(link);
    if (u.protocol !== "file:") throw Error("External link: " + link);
    u.hash = "";
    await fs.access(fileURLToPath(u));
  }
  await p.goto(pathToFileURL(path.join(dir, "reports/final.html")).href);
  await expect(
    p.getByRole("heading", {
      name: "Aceptación del árbol combinado",
      exact: true,
    }),
  ).toBeVisible();
  await p.goto(pathToFileURL(path.join(dir, "index.html")).href);
  await p.screenshot({
    path: path.join(path.dirname(dir), "combined-offline-index.png"),
  });
  const d = JSON.parse(await fs.readFile(path.join(dir, "delivery.json")));
  expect(d.tree.clean).toBe(true);
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
  const result = {
    status: "passed",
    offline: true,
    protocol: "file:",
    head: d.head,
    treeClean: d.tree.clean,
    comparisons,
    galleries,
    externalRequests: requests,
    pageErrors: errors,
    browser: await b.version(),
    checkedAt: new Date().toISOString(),
  };
  await fs.writeFile(process.argv[3], JSON.stringify(result, null, 2));
  await b.close();
  console.log(JSON.stringify(result, null, 2));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
