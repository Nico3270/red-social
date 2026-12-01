const { chromium } = require("@playwright/test");
const fs = require("node:fs/promises");
const out = "/home/nico/myckeo-evidence/social-ui-polish-v1-20261201";
(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  await context.addCookies([
    { name: "myckeo-consent", value: "true", domain: "localhost", path: "/" },
  ]);
  await context.addInitScript(() =>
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
    ),
  );
  const page = await context.newPage();
  const events = [];
  const start = Date.now();
  await page.route("**/*", async (route) => {
    const req = route.request();
    const body = req.postData();
    if (req.method() === "POST" && body && body.startsWith('["')) {
      let args;
      try {
        args = JSON.parse(body);
      } catch {}
      if (
        args &&
        ["products", "publications", "services", "businesses"].includes(args[0])
      ) {
        events.push({
          event: "request",
          type: args[0],
          at: Date.now() - start,
          exclusions: args[1].seenIds,
          cursor: !!args[1].cursor && args[1].cursor !== "$undefined",
        });
        const response = await route.fetch();
        if (args[0] === "publications")
          await new Promise((r) => setTimeout(r, 2500));
        const text = await response.text();
        const resultLine = text
          .split("\n")
          .find((line) => line.startsWith("1:"));
        let received = [];
        try {
          received = JSON.parse(resultLine.slice(2)).items.map((item) => ({
            id: item.id,
            type: item.type,
            tier: item.locationTier,
          }));
        } catch {}
        events.push({
          event: "response",
          type: args[0],
          at: Date.now() - start,
          received,
          ids: [
            ...new Set(
              text.match(
                /social-ui-(?:publication|product|business|service)[a-z0-9-]*/g,
              ) || [],
            ),
          ],
        });
        if (args[0] === "publications")
          await fs.writeFile(out + "/synthetic-social-flight.txt", text);
        return route.fulfill({ response, body: text });
      }
    }
    return route.continue();
  });
  await page.goto("http://localhost:3228/", {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  await page
    .locator("[data-feed-item-key]")
    .first()
    .waitFor({ timeout: 60000 });
  await page.waitForTimeout(6000);
  const result = await page.evaluate(() => ({
    composition: [...document.querySelectorAll("[data-feed-item-key]")].map(
      (e) => ({
        id: e.dataset.feedItemKey,
        lane: e.closest("aside") ? "side" : "main",
        exposed:
          e.getBoundingClientRect().top < innerHeight &&
          e.getBoundingClientRect().bottom > 72,
      }),
    ),
    persisted: JSON.parse(localStorage.getItem("preferences-storage")).state,
  }));
  await fs.writeFile(
    out + "/" + (process.argv[2] || "before") + "-source-probe.json",
    JSON.stringify({ events, ...result }, null, 2),
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
