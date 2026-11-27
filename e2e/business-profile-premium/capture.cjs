const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict"),
  { chromium } = require("@playwright/test");
const {
  setup,
  settled,
  open,
  metrics,
  review,
  slug,
} = require("./browser-support.cjs");
const phase = process.argv.includes("--reference") ? "reference" : "candidate";
(async () => {
  const b = await chromium.launch({
    executablePath:
      process.env.PROFILE_TEST_BROWSER ||
      "/home/nico/.cache/ms-playwright/chromium-1193/chrome-linux/chrome",
  });
  const results = [];
  const shot = async (p, name) => {
    await settled(p);
    await p.screenshot({ path: path.join(review, `${phase}-${name}.png`) });
    const m = await metrics(p);
    assert(!m.overflow, `overflow in ${name}`);
    return m;
  };
  try {
    for (const width of [360, 390, 430, 768, 1440, 1920]) {
      const { context, p, base, log } = await setup(b, width, phase);
      try {
        await open(p, base);
        const top = await shot(p, `${width}-top`);
        await p.evaluate(() => scrollTo(0, 780));
        const scroll = await shot(p, `${width}-scroll`);
        await p
          .getByText(
            phase === "reference"
              ? "Info y contacto"
              : "Información y contacto",
            { exact: true },
          )
          .click();
        const info =
          phase === "reference"
            ? p.locator("#profile-info-contact-panel")
            : p.locator("details").filter({
                has: p
                  .locator("summary")
                  .filter({ hasText: "Información y contacto" }),
              });
        await info.scrollIntoViewIfNeeded();
        const contact = await shot(p, `${width}-contact`);
        results.push({
          scenario: "public restaurant",
          width,
          top,
          scroll,
          contact,
          log,
        });
        console.log(phase, width, "captured");
        if ([390, 1440].includes(width)) {
          await open(p, base, "?tab=productos&group=bebidas");
          await p
            .getByRole("heading", { name: /Jugo de Maracuyá/, exact: true })
            .first()
            .waitFor();
          await p.getByTestId("restaurant-group-nav").scrollIntoViewIfNeeded();
          await shot(p, `${width}-groups`);
          await open(p, base, "?tab=productos");
          const variant = p
            .locator("[data-product-variant=business_profile]")
            .filter({ has: p.locator('button[aria-label^="Elegir opciones"]') })
            .first();
          await variant.scrollIntoViewIfNeeded();
          await settled(p);
          await variant
            .locator('button[aria-label^="Elegir opciones"]')
            .click();
          await p.getByRole("dialog").waitFor();
          await shot(p, `${width}-variants`);
          await p.keyboard.press("Escape");
          for (const tab of ["publicaciones", "reseñas"]) {
            await open(p, base, "?tab=" + encodeURIComponent(tab));
            const target =
              phase === "candidate"
                ? p.locator("#business-profile-content")
                : p.locator("h1");
            await target.scrollIntoViewIfNeeded();
            await shot(
              p,
              `${width}-${tab === "reseñas" ? "reviews" : "publications"}`,
            );
          }
        }
      } finally {
        await context.close();
      }
    }
    for (const width of [390, 1440])
      for (const business of [
        "tienda-de-revision",
        "profesional-de-revision",
        "negocio-datos-escasos",
        slug,
      ]) {
        const owner = business === slug,
          { context, p, base, log } = await setup(b, width, phase, owner);
        try {
          await open(
            p,
            base,
            business === "profesional-de-revision"
              ? "?tab=negocio"
              : business === "tienda-de-revision"
                ? "?tab=productos"
                : "",
            business,
          );
          const measurement = await shot(
            p,
            `${width}-${owner ? "owner" : business}`,
          );
          results.push({
            scenario: business,
            synthetic: true,
            owner,
            width,
            measurement,
            log,
          });
          console.log(phase, business, width, "captured");
        } finally {
          await context.close();
        }
      }
  } finally {
    fs.writeFileSync(
      path.join(review, `${phase}-captures.json`),
      JSON.stringify(results, null, 2) + "\n",
    );
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
