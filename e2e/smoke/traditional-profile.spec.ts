import { expect, test } from "./lib/public-test";
import { getTraditionalProfileUrl, smokeFixtures } from "./lib/fixtures";
import {
  dismissConsent,
  expectProfileUrl,
  productCard,
} from "./lib/public-flow";

test.describe("Perfil tradicional público", () => {
  test("carga el perfil y abre la pestaña de productos", async ({ page }) => {
    const fixture = smokeFixtures.traditionalProfile;
    await page.goto(getTraditionalProfileUrl(fixture.slug));
    await dismissConsent(page);
    await expect(
      page.getByRole("heading", { name: fixture.businessName, exact: true }),
    ).toBeVisible();
    const tab = page.getByRole("button", { name: "Productos", exact: true });
    await tab.click();
    await expectProfileUrl(page, fixture.slug, { tab: "productos" });
    await expect(tab).toHaveAttribute("aria-pressed", "true");
    await expect(productCard(page, fixture.product.slug)).toBeVisible();
    const favorite = productCard(page, fixture.product.slug).getByRole(
      "button",
      {
        name: `Guardar ${fixture.product.name} en favoritos`,
        exact: true,
      },
    );
    await expect(favorite).toHaveAttribute("aria-pressed", "false");
    await favorite.click();
    await expect(favorite).toHaveAttribute("aria-pressed", "true");
    await page.reload();
    await expect(favorite).toHaveAttribute("aria-pressed", "true");
  });

  test("conserva la sección activa al volver desde el detalle", async ({
    page,
  }) => {
    const fixture = smokeFixtures.traditionalProfile;
    await page.goto(getTraditionalProfileUrl(fixture.slug));
    await dismissConsent(page);
    await page.getByRole("button", { name: "Productos", exact: true }).click();
    await expectProfileUrl(page, fixture.slug, { tab: "productos" });
    const filter = page.locator("details[data-profile-filter]");
    await expect(filter).not.toHaveAttribute("open", "");
    await filter.locator("summary").click();
    await expect(filter).toHaveAttribute("open", "");
    const section = page.getByTestId("catalog-section-chip-camisas");
    await expect(section).toBeVisible();
    await section.click();
    await expect(section).toHaveAttribute("aria-pressed", "true");
    await expectProfileUrl(page, fixture.slug, {
      tab: "productos",
      section: "camisas",
    });
    const productLink = productCard(page, fixture.product.slug)
      .getByRole("link")
      .filter({
        has: page.getByRole("heading", {
          name: fixture.product.name,
          exact: true,
        }),
      });
    await expect(productLink).toHaveAttribute(
      "href",
      `/producto/${fixture.product.slug}?from=profile-products&section=camisas`,
    );
    await productLink.click();
    await expect(page).toHaveURL(
      new RegExp(
        `/producto/${fixture.product.slug}\\?from=profile-products&section=camisas$`,
      ),
    );
    const returnLink = page.getByRole("link", { name: /Volver al catálogo/i });
    await expect(returnLink).toHaveAttribute(
      "href",
      `/perfil/${fixture.slug}?tab=productos&section=camisas`,
    );
    // Browser history and the explicit return link must restore the same state.
    await page.goBack();
    await expectProfileUrl(page, fixture.slug, {
      tab: "productos",
      section: "camisas",
    });
    await expect(section).toBeVisible();
    await expect(section).toHaveAttribute("aria-pressed", "true");
    await page.goForward();
    await expect(returnLink).toBeVisible();
    await returnLink.click();
    await expectProfileUrl(page, fixture.slug, {
      tab: "productos",
      section: "camisas",
    });
    await expect(section).toBeVisible();
    await expect(section).toHaveAttribute("aria-pressed", "true");
    await expect(productLink).toHaveAttribute(
      "href",
      `/producto/${fixture.product.slug}?from=profile-products&section=camisas`,
    );
  });
});
