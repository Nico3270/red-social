// Validate an extracted ZIP with the browser explicitly offline; never use HTTP.
const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { pathToFileURL, fileURLToPath } = require("node:url");
(async () => {
  const dir = path.resolve(process.argv[2]);
  const b = await chromium.launch();
  const c = await b.newContext({
    offline: true,
    viewport: { width: 1440, height: 1100 },
  });
  const p = await c.newPage();
  const remote = [],
    errors = [];
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) remote.push(r.url());
  });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(pathToFileURL(path.join(dir, "index.html")).href, {
    waitUntil: "load",
  });
  await expect(
    p.getByRole("heading", {
      name: "Revisión visual y técnica V1",
      exact: true,
    }),
  ).toBeVisible();
  const decode = async () =>
    p.evaluate(async () => {
      const imgs = [...document.images];
      imgs.forEach((i) => (i.loading = "eager"));
      await Promise.all(imgs.map((i) => i.decode()));
      return imgs.length;
    });
  let images = await decode();
  let comparisons = 0;
  for (const view of ["home", "profile", "inicio", "recurrent"]) {
    await p.locator("#view").selectOption(view);
    for (const width of view === "recurrent"
      ? ["1440"]
      : ["320", "390", "430", "1280", "1440", "1920"]) {
      if (view !== "recurrent") await p.locator("#width").selectOption(width);
      await decode();
      comparisons++;
    }
  }
  await p.locator("#split").fill("30");
  await expect(p.locator("#canvas")).toHaveCSS("--split", "30%");
  await p.locator("#fit").selectOption("actual");
  await expect(p.locator(".canvas-scroll")).toHaveClass("canvas-scroll actual");
  let journeys = 0;
  for (const value of await p
    .locator("#journey option")
    .evaluateAll((es) => es.map((e) => e.value))) {
    await p.locator("#journey").selectOption(value);
    images += await decode();
    journeys++;
  }
  const links = await p
    .locator("a[href]")
    .evaluateAll((es) => es.map((e) => e.href));
  for (const link of links) {
    const u = new URL(link);
    if (u.protocol === "file:") await fs.access(fileURLToPath(u));
    else if (u.protocol !== "about:")
      throw Error("External link in package: " + link);
  }
  await p.goto(
    pathToFileURL(path.join(dir, "reports/visual-package.html")).href,
    { waitUntil: "load" },
  );
  await expect(
    p.getByRole("heading", {
      name: "Contabilidad de pruebas (ejecuciones, no sumas acumuladas)",
      exact: true,
    }),
  ).toBeVisible();
  const reports = await p
    .locator("a[href]")
    .evaluateAll((es) => es.map((e) => e.href));
  for (const link of reports) {
    const u = new URL(link);
    if (u.protocol === "file:") await fs.access(fileURLToPath(u));
    else throw Error("External report link: " + link);
  }
  const metadata = JSON.parse(
    await fs.readFile(path.join(dir, "delivery.json")),
  );
  if (!metadata.tree.clean) throw Error("Packaged tree is dirty");
  if (remote.length || errors.length)
    throw Error(JSON.stringify({ remote, errors }));
  await p.screenshot({
    path: path.join(path.dirname(dir), "offline-review-index.png"),
  });
  const result = {
    status: "passed",
    browser: await b.version(),
    offline: true,
    entry: "index.html",
    protocol: "file:",
    comparisons,
    journeys,
    imageDecodes: images,
    externalRequests: remote,
    pageErrors: errors,
    head: metadata.head,
    treeClean: metadata.tree.clean,
    checkedAt: new Date().toISOString(),
  };
  await fs.writeFile(
    process.argv[3] || path.join(path.dirname(dir), "offline-validation.json"),
    JSON.stringify(result, null, 2),
  );
  await b.close();
  console.log(JSON.stringify(result, null, 2));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
