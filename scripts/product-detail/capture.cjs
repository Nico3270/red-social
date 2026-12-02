const { chromium, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
const out = "/tmp/myckeo-product-evidence";
(async () => {
  await fs.mkdir(out, { recursive: true });
  const b = await chromium.launch();
  const measurements = [];
  for (const [phase, port] of [
    ["before", 3233],
    ["after", 3232],
  ])
    for (const width of [320, 390, 768, 769, 1440, 1920]) {
      const base = `http://127.0.0.1:${port}`;
      const c = await b.newContext({
        viewport: { width, height: 1000 },
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
      });
      await c.addCookies([
        { name: "myckeo-consent", value: "false", url: base },
      ]);
      await c.route("**/*", (route) =>
        new URL(route.request().url()).origin === base
          ? route.continue()
          : route.abort(),
      );
      const p = await c.newPage();
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      const session = p.waitForResponse(
        (r) => r.url().endsWith("/api/auth/session") && r.status() === 200,
      );
      await p.goto(`${base}/producto/zenshorts-review-local`, {
        waitUntil: "domcontentloaded",
      });
      await session;
      await expect(p.getByTestId("product-detail-view")).toBeVisible();
      await p.evaluate(() => document.fonts.ready);
      await expect
        .poll(() =>
          p.locator("main img").evaluateAll((imgs) =>
            imgs
              .filter((i) => {
                const r = i.getBoundingClientRect();
                return r.bottom > 0 && r.top < innerHeight && r.width > 0;
              })
              .every((i) => i.complete && i.naturalWidth > 0),
          ),
        )
        .toBe(true);
      await p.screenshot({
        path: `${out}/${phase}-${width}-top.png`,
        animations: "disabled",
      });
      const measure = () =>
        p.evaluate(() => {
          const rect = (s) => {
            const e = document.querySelector(s);
            if (!e) return null;
            const r = e.getBoundingClientRect();
            return {
              x: r.x,
              y: r.y,
              width: r.width,
              height: r.height,
              bottom: r.bottom,
            };
          };
          const image = document.querySelector("main img");
          return {
            viewport: {
              width: innerWidth,
              height: innerHeight,
              scale: visualViewport.scale,
              dpr: devicePixelRatio,
            },
            scrollY,
            scrollWidth: document.documentElement.scrollWidth,
            header: rect("header"),
            main: rect("main"),
            page: rect("[data-product-page]"),
            detail: rect('[data-testid="product-detail-view"]'),
            title: rect("h1"),
            price: rect('[data-testid="product-detail-price"]'),
            cart: rect('[data-testid="product-detail-cart-trigger"]'),
            whatsapp: rect('[data-testid="product-detail-whatsapp"]'),
            commerce: rect("[data-product-commerce]"),
            gallery: rect('section[aria-label="Imágenes de ZenShorts"]'),
            bottomNav: rect('nav[aria-label="Navegación principal"]'),
            imageFit: image ? getComputedStyle(image).objectFit : null,
          };
        });
      const top = await measure();
      if (phase === "after") expect(top.scrollWidth).toBeLessThanOrEqual(width);
      await p.evaluate(() =>
        window.scrollTo({ top: 600, behavior: "instant" }),
      );
      await expect.poll(() => p.evaluate(() => scrollY)).toBeGreaterThan(0);
      await p.screenshot({
        path: `${out}/${phase}-${width}-scroll.png`,
        animations: "disabled",
      });
      measurements.push({
        phase,
        width,
        top,
        scroll: await measure(),
        pageErrors: errors,
      });
      console.log(
        `${phase} ${width} header=${top.header?.height} detail.y=${top.detail.y} cart.y=${top.cart.y} overflow=${top.scrollWidth - width}`,
      );
      await fs.writeFile(
        `${out}/measurements.json`,
        JSON.stringify(measurements, null, 2),
      );
      await c.close();
    }
  await fs.writeFile(
    `${out}/measurements.json`,
    JSON.stringify(measurements, null, 2),
  );
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
