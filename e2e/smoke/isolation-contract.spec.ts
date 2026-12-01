import { dismissConsent } from "./lib/public-flow";
import { reloadPublicPage } from "./lib/session-observer";
import { expect, test } from "./lib/public-test";
import { smokeFixtures } from "./lib/fixtures";

test("recursos locales, sesión pública y contacto sintético sin envío", async ({
  page,
  request,
  context,
}) => {
  for (const path of ["/imgs/placeholder_productos.png", "/api/auth/session"]) {
    const response = await request.get(path);
    expect(response.ok()).toBe(true);
  }
  await page.goto(`/producto/${smokeFixtures.traditionalProfile.product.slug}`);
  await expect(page.getByTestId("product-detail-view")).toBeVisible();
  const href = await page
    .getByTestId("product-detail-whatsapp")
    .getAttribute("href");
  const contact = new URL(href!);
  expect(contact.hostname).toBe("wa.me");
  expect(contact.pathname).toBe("/12025550123");
  expect(context.pages()).toHaveLength(1);
  const images = page.locator('img[src*="placeholder_productos"]');
  await expect(images.first()).toBeVisible();
  await expect
    .poll(() =>
      images
        .first()
        .evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        ),
    )
    .toBe(true);
});

for (const variant of [false, true]) {
  test(`carrito local persistido ${variant ? "con variante" : "sin variantes"}`, async ({
    page,
  }) => {
    const product = variant
      ? smokeFixtures.restaurantProfile.fallbackTarget.sampleProduct
      : smokeFixtures.traditionalProfile.product;
    await page.goto(`/producto/${product.slug}`);
    // Dismiss the real consent UI before using a modal near the viewport bottom.
    await dismissConsent(page);
    await page.getByTestId("product-detail-cart-trigger").click();
    if (variant) {
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: /Mediano/ }).click();
      await dialog
        .getByRole("button", { name: "Agregar al carrito", exact: true })
        .click();
    }
    await expect(
      page.getByText("¡Producto agregado al carrito!"),
    ).toBeVisible();
    const stored = await page.evaluate(() =>
      localStorage.getItem("carro_negocios"),
    );
    expect(stored).toBeTruthy();
    const carts = JSON.parse(stored!).state.carts;
    const lines = Object.values(carts).flat() as Array<{
      slug: string;
      productVariantId: string | null;
      cantidad: number;
    }>;
    expect(lines).toHaveLength(1);
    expect(lines[0].slug).toBe(product.slug);
    expect(lines[0].cantidad).toBe(1);
    expect(lines[0].productVariantId).toBe(
      variant ? "smoke-variant-restaurant" : null,
    );
    await reloadPublicPage(page);
    expect(
      await page.evaluate(() => localStorage.getItem("carro_negocios")),
    ).toBe(stored);
  });
}
