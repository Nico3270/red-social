import { expect, test } from "./lib/public-test";
import { smokeFixtures } from "./lib/fixtures";
import {
  dismissConsent,
  expectProfileUrl,
  productCard,
} from "./lib/public-flow";

for (const width of [390, 1440]) {
  test(`restaura la sección del menú desde la tarjeta y limpia su contexto a ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    const fixture = smokeFixtures.restaurantProfile;
    const product = fixture.fallbackTarget.sampleProduct;
    const otherProduct = fixture.secondaryTarget.sampleProduct;
    await page.goto(`/perfil/${fixture.slug}?tab=productos`);
    await dismissConsent(page);
    const view = page.getByTestId("restaurant-catalog-view");
    const cards = view.locator('[data-product-variant="business_profile"]');
    await expect(cards).toHaveCount(3);
    const filters = view.locator("details[data-profile-filter]");
    await filters.locator("summary").click();
    const section = page.getByTestId("catalog-section-chip-comida-rapida");
    await section.click();
    const selectedQuery = { tab: "productos", section: "comida-rapida" };
    await expectProfileUrl(page, fixture.slug, selectedQuery);
    await expect(section).toHaveAttribute("aria-pressed", "true");
    await expect(cards).toHaveCount(2);
    await expect(productCard(page, product.slug)).toBeVisible();
    await expect(productCard(page, otherProduct.slug)).toHaveCount(0);
    const detail = productCard(page, product.slug)
      .getByRole("link")
      .filter({
        has: page.getByRole("heading", { name: product.name, exact: true }),
      });
    const generatedHref = await detail.getAttribute("href");
    await info.attach("generated-card-context.json", {
      body: JSON.stringify({
        profile: page.url(),
        generatedHref,
      }),
      contentType: "application/json",
    });
    await detail.click();
    await expect(page.getByTestId("product-detail-view")).toBeVisible();
    const productUrl = page.url();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `https://myckeo.com/producto/${product.slug}`,
    );
    const back = page.getByRole("link", { name: /Volver al catálogo/i });
    const returnHref = await back.getAttribute("href");
    await page.goBack();
    await expectProfileUrl(page, fixture.slug, selectedQuery);
    await expect(section).toHaveAttribute("aria-pressed", "true");
    await expect(cards).toHaveCount(2);
    await page.goForward();
    await expect(back).toBeVisible();
    await back.click();
    await expect(page).toHaveURL(
      (url) => url.pathname === `/perfil/${fixture.slug}`,
    );
    await info.attach("return-context.json", {
      body: JSON.stringify({
        generatedHref,
        productUrl,
        returnHref,
        returnedUrl: page.url(),
      }),
      contentType: "application/json",
    });
    await expectProfileUrl(page, fixture.slug, selectedQuery);
    expect(generatedHref).toBe(
      `/producto/${product.slug}?from=profile-products&section=comida-rapida`,
    );
    expect(new URL(productUrl).searchParams.get("section")).toBe(
      "comida-rapida",
    );
    expect(returnHref).toBe(
      `/perfil/${fixture.slug}?tab=productos&section=comida-rapida`,
    );
    await expect(section).toHaveAttribute("aria-pressed", "true");
    await expect(cards).toHaveCount(2);
    await expect(productCard(page, otherProduct.slug)).toHaveCount(0);
    await info.attach("section-restored", {
      body: await page.screenshot(),
      contentType: "image/png",
    });

    // Clear through the existing section control, not a manually rebuilt URL.
    await page
      .locator("[data-profile-section-rail]")
      .getByRole("button", { name: "Todo", exact: true })
      .click();
    await expectProfileUrl(page, fixture.slug, { tab: "productos" });
    await expect(section).toHaveAttribute("aria-pressed", "false");
    await expect(cards).toHaveCount(3);
    await expect(productCard(page, otherProduct.slug)).toBeVisible();
    await expect(detail).toHaveAttribute(
      "href",
      `/producto/${product.slug}?from=profile-products`,
    );
    await detail.click();
    await expect(back).toHaveAttribute(
      "href",
      `/perfil/${fixture.slug}?tab=productos`,
    );
    await back.click();
    await expectProfileUrl(page, fixture.slug, { tab: "productos" });
    await expect(cards).toHaveCount(3);

    // A root resolves to its usable subgroup; group context keeps precedence.
    await page
      .getByTestId("restaurant-group-nav")
      .getByRole("button", {
        name: fixture.fallbackTarget.rootName,
        exact: true,
      })
      .click();
    await expectProfileUrl(page, fixture.slug, {
      tab: "productos",
      group: fixture.fallbackTarget.slug,
    });
    await expect(detail).toHaveAttribute(
      "href",
      `/producto/${product.slug}?from=profile-products&group=${fixture.fallbackTarget.slug}`,
    );
    await detail.click();
    await expect(back).toHaveAttribute(
      "href",
      `/perfil/${fixture.slug}?tab=productos&group=${fixture.fallbackTarget.slug}`,
    );
    await back.click();
    await expectProfileUrl(page, fixture.slug, {
      tab: "productos",
      group: fixture.fallbackTarget.slug,
    });
    await expect(
      view.getByRole("button", {
        name: fixture.fallbackTarget.name,
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(cards).toHaveCount(3);
  });
}
