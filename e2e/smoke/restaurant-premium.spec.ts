import { expect, test } from "./lib/public-test";
import { getTraditionalProfileUrl, smokeFixtures } from "./lib/fixtures";
import {
  dismissConsent,
  expectCart,
  expectProfileUrl,
} from "./lib/public-flow";
import { exerciseCatalogNavigation } from "./lib/catalog-flow";

test.describe("Perfil restaurante premium", () => {
  test("mantiene navegación premium pero usa la experiencia base del catálogo", async ({
    page,
  }) => {
    const fixture = smokeFixtures.restaurantProfile;
    const product = fixture.fallbackTarget.sampleProduct;
    expect(product.hasVariants).toBe(true);
    expect(product.hasWhatsApp).toBe(true);
    expect(product.isOutOfStock).toBe(false);
    await page.goto(getTraditionalProfileUrl(fixture.slug));
    await dismissConsent(page);
    await expect(
      page.getByRole("heading", { name: fixture.businessName, exact: true }),
    ).toBeVisible();
    const menu = page
      .getByRole("navigation", { name: "Contenido del negocio" })
      .getByRole("button", { name: "Menú", exact: true });
    const inicio = page
      .getByRole("navigation", { name: "Contenido del negocio" })
      .getByRole("button", { name: "Inicio", exact: true });
    // General entry opens mixed Inicio; commercial intent keeps its destination.
    await expect(inicio).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-profile-home]")).toBeVisible();
    await expect(menu).toHaveAttribute("aria-pressed", "false");
    await page.goto(getTraditionalProfileUrl(fixture.slug, "?tab=inicio"));
    await expectProfileUrl(page, fixture.slug, { tab: "inicio" });
    await expect(inicio).toHaveAttribute("aria-pressed", "true");
    await menu.click();
    await expectProfileUrl(page, fixture.slug, { tab: "productos" });
    await expect(menu).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("restaurant-catalog-view")).toBeVisible();
    const nav = page.getByTestId("restaurant-group-nav");
    await expect(nav).toBeVisible();
    await nav
      .getByRole("button", {
        name: fixture.fallbackTarget.rootName,
        exact: true,
      })
      .click();
    await expectProfileUrl(page, fixture.slug, {
      tab: "productos",
      group: fixture.fallbackTarget.slug,
    });
    await expect(
      page.getByRole("heading", { name: product.name, exact: true }),
    ).toBeVisible();
    const whatsapp = page.getByRole("link", {
      name: `Contactar por WhatsApp sobre ${product.name}`,
      exact: true,
    });
    await expect(whatsapp).toBeVisible();
    const href = new URL((await whatsapp.getAttribute("href"))!);
    expect(href.origin).toBe("https://wa.me");
    expect(href.pathname).toBe("/12025550123");
    expect(href.searchParams.get("text")).toContain(product.name);
    await expectCart(page, []);
    // A single active variant is preselected in cards; the detail modal is covered separately.
    const add = page.getByRole("button", {
      name: `Agregar ${product.name} al carrito`,
      exact: true,
    });
    await expect(add).toBeEnabled();
    await add.click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectCart(page, [
      {
        businessSlug: fixture.slug,
        slug: product.slug,
        variantId: "smoke-variant-restaurant",
        quantity: 1,
        price: 12500,
      },
    ]);
  });

  test("respeta el deep link válido del grupo inicial", async ({ page }) => {
    const fixture = smokeFixtures.restaurantProfile;
    await page.goto(
      getTraditionalProfileUrl(
        fixture.slug,
        `?tab=productos&group=${fixture.fallbackTarget.slug}`,
      ),
    );
    await dismissConsent(page);
    await expect(page.getByTestId("restaurant-catalog-view")).toBeVisible();
    await expectProfileUrl(page, fixture.slug, {
      tab: "productos",
      group: fixture.fallbackTarget.slug,
    });
    await expect(
      page.getByRole("button", {
        name: fixture.fallbackTarget.name,
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("heading", {
        name: fixture.fallbackTarget.sampleProduct.name,
        exact: true,
      }),
    ).toBeVisible();
  });

  test("puede volver del grupo al catálogo completo y regresar sin errores de auth", async ({
    page,
  }) => {
    await exerciseCatalogNavigation(
      page,
      smokeFixtures.restaurantProfile,
      "restaurant-catalog-view",
    );
  });
});
