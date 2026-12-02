const { chromium, expect } = require("@playwright/test");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
let browser;
(async () => {
  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1100 },
  });
  await context.setOffline(true);
  const p = await context.newPage(),
    external = [],
    errors = [];
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) external.push(r.url());
  });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(
    pathToFileURL(path.join(path.resolve(process.argv[2]), "index.html")).href,
  );
  await expect(p).toHaveTitle("Myckeo · Product Detail Premium V1 combinado");
  let pairs = 0;
  for (const kind of ["product", "home", "profile", "catalog"]) {
    await p.selectOption("#surface", kind);
    for (const width of kind === "product"
      ? [320, 390, 768, 769, 1440, 1920]
      : [390, 1440])
      for (const state of ["top", "scroll"]) {
        await p.selectOption("#width", String(width));
        await p.selectOption("#position", state);
        await expect
          .poll(() =>
            p
              .locator(".pair img")
              .evaluateAll(
                (imgs, w) =>
                  imgs.length === 2 &&
                  imgs.every(
                    (i) =>
                      i.complete &&
                      i.naturalWidth === w &&
                      i.naturalHeight === 1000,
                  ),
                width,
              ),
          )
          .toBe(true);
        pairs++;
      }
  }
  await expect
    .poll(() =>
      p
        .locator(".states img")
        .evaluateAll(
          (imgs) =>
            imgs.length === 6 &&
            imgs.every((i) => i.complete && i.naturalWidth > 0),
        ),
    )
    .toBe(true);
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
  console.log(
    JSON.stringify({
      status: "passed",
      protocol: "file:",
      offline: true,
      pairs,
      comparableImages: pairs * 2,
      additionalStates: 6,
      pageErrors: errors,
      externalRequests: external,
    }),
  );
  await browser.close();
})().catch(async (e) => {
  console.error(e);
  await browser?.close();
  process.exitCode = 1;
});
