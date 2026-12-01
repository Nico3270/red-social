import { expect, test } from "./lib/public-test";
import {
  getCatalogGroupsProfileFixture,
  getTraditionalProfileUrl,
  smokeFixtures,
} from "./lib/fixtures";
import { exerciseCatalogNavigation } from "./lib/catalog-flow";
import { dismissConsent, expectProfileUrl } from "./lib/public-flow";

test.describe("Deep links de CatalogGroups", () => {
  test("resuelve deep link válido en un perfil CatalogGroups no-restaurante", async ({
    page,
  }) => {
    const fixture = getCatalogGroupsProfileFixture();
    await page.goto(
      getTraditionalProfileUrl(
        fixture.slug,
        `?tab=productos&group=${fixture.fallbackTarget.slug}`,
      ),
    );
    await dismissConsent(page);
    const view = page.getByTestId("catalog-groups-public-view");
    await expect(view).toBeVisible();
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
    await expect(
      page.getByRole("heading", {
        name: fixture.fallbackTarget.sampleProduct.name,
        exact: true,
      }),
    ).toBeVisible();
  });

  test("mantiene visibles productos activos sin grupo dentro del catálogo base", async ({
    page,
  }) => {
    const fixture = getCatalogGroupsProfileFixture();
    await page.goto(getTraditionalProfileUrl(fixture.slug, "?tab=productos"));
    await dismissConsent(page);
    await expect(page.getByTestId("catalog-groups-public-view")).toBeVisible();
    await expectProfileUrl(page, fixture.slug, { tab: "productos" });
    await expect(
      page.getByRole("heading", {
        name: fixture.ungroupedSampleProduct.name,
        exact: true,
      }),
    ).toBeVisible();
  });

  test("permite pasar de un grupo al catálogo completo y volver sin errores de auth ni reinicios", async ({
    page,
  }) => {
    await exerciseCatalogNavigation(
      page,
      getCatalogGroupsProfileFixture(),
      "catalog-groups-public-view",
    );
  });

  test("hace fallback a un grupo válido cuando el slug es inválido", async ({
    page,
  }) => {
    const fixture = smokeFixtures.restaurantProfile;
    await page.goto(
      getTraditionalProfileUrl(
        fixture.slug,
        `?tab=productos&group=${smokeFixtures.invalidGroupSlug}`,
      ),
    );
    await dismissConsent(page);
    await expect(page.getByTestId("restaurant-catalog-view")).toBeVisible();
    await expectProfileUrl(page, fixture.slug, {
      tab: "productos",
      group: fixture.fallbackTarget.slug,
    });
    await expect(
      page.getByRole("heading", {
        name: fixture.fallbackTarget.sampleProduct.name,
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: fixture.fallbackTarget.name,
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});
