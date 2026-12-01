import { expect, test } from "./lib/public-test";
import { getTraditionalProfileUrl, smokeFixtures } from "./lib/fixtures";
import {
  dismissConsent,
  expectProfileUrl,
  productCard,
} from "./lib/public-flow";

test.describe("Guía pública del perfil", () => {
  test("renderiza la guía, muestra resultados y puede llevar a Productos", async ({
    page,
  }) => {
    const fixture = smokeFixtures.traditionalProfile;
    await page.goto(getTraditionalProfileUrl(fixture.slug));
    await dismissConsent(page);
    const help = page.locator("[data-profile-home] details");
    await expect(help).not.toHaveAttribute("open", "");
    await help.locator("summary").click();
    await expect(page.getByTestId("business-guide-section")).toBeVisible();
    const entry = page.getByTestId("business-guide-entry");
    await expect(entry).toBeVisible();

    // The approved profile sends the primary CTA directly to real inventory.
    await entry
      .getByRole("button", {
        name: /Ver catalogo Todo el catalogo en una sola vista/,
      })
      .click();
    await expectProfileUrl(page, fixture.slug, { tab: "productos" });
    await expect(
      page.getByRole("button", { name: "Productos", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(productCard(page, fixture.product.slug)).toBeVisible();
    await page.goBack();
    await expectProfileUrl(page, fixture.slug, {});
    await expect(
      page.getByRole("button", { name: "Inicio", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await help.locator("summary").click();
    await expect(entry).toBeVisible();

    // Curated recommendations remain a separate, user-opened secondary flow.
    await entry
      .getByRole("button", { name: /^Ver atajos del catalogo/ })
      .click();
    const preset = entry.getByRole("button", { name: /^Lo más popular/ });
    await expect(preset).toBeVisible();
    await preset.click();
    await expect(preset).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("business-guide-results")).toBeVisible();
    await expect(page.getByTestId("business-guide-result-0")).toContainText(
      fixture.product.name,
    );
    await expect(
      page.getByTestId("business-guide-result-0").getByRole("link").first(),
    ).toHaveAttribute("href", `/producto/${fixture.product.slug}`);
    await page.getByTestId("business-guide-explore-more").click();
    await expectProfileUrl(page, fixture.slug, { tab: "productos" });
    await expect(productCard(page, fixture.product.slug)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Productos", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});
