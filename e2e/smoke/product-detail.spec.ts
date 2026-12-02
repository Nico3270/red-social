import { reloadPublicPage } from "./lib/session-observer";
import { expect, test } from "./lib/public-test";
import { getProductDetailUrl, smokeFixtures } from "./lib/fixtures";
import { dismissConsent, expectCart } from "./lib/public-flow";

test.describe("Detalle de producto público", () => {
  test("muestra CTAs y permite abrir el flujo básico de carrito", async ({
    page,
  }) => {
    const profile = smokeFixtures.traditionalProfile;
    const fixture = profile.product;
    expect(fixture.hasWhatsApp).toBe(true);
    expect(fixture.hasVariants).toBe(false);
    expect(fixture.isOutOfStock).toBe(false);
    await page.goto(getProductDetailUrl(fixture.slug));
    await dismissConsent(page);
    await expect(page.getByTestId("product-detail-view")).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Ver negocio ·/ }),
    ).toHaveAttribute("href", `/perfil/${profile.slug}`);
    await expect(
      page.getByRole("link", { name: /Volver al catálogo/i }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: fixture.name, exact: true }),
    ).toBeVisible();
    const whatsappLink = page.getByTestId("product-detail-whatsapp");
    await expect(whatsappLink).toBeVisible();
    const contact = new URL((await whatsappLink.getAttribute("href"))!);
    expect(contact.origin).toBe("https://wa.me");
    expect(contact.pathname).toBe("/12025550123");
    expect(contact.searchParams.get("text")).toContain(fixture.name);
    await expectCart(page, []);
    const cartTrigger = page.getByTestId("product-detail-cart-trigger");
    await expect(cartTrigger).toBeVisible();
    await expect(cartTrigger).toBeEnabled();
    await cartTrigger.click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(
      page.getByText("¡Producto agregado al carrito!"),
    ).toBeVisible();
    const line = {
      businessSlug: profile.slug,
      slug: fixture.slug,
      variantId: null,
      quantity: 1,
      price: 12000,
    };
    await expectCart(page, [line]);
    await reloadPublicPage(page);
    await expectCart(page, [line]);
    await expect(
      page.getByRole("heading", { name: fixture.name, exact: true }),
    ).toBeVisible();
  });
});
