import { expect, type Page } from "@playwright/test";
import { reloadPublicPage } from "./session-observer";
import type { CatalogGroupsSmokeProfileFixture } from "./fixtures";
import {
  captureProfileFlowFailures,
  dismissConsent,
  expectProfileUrl,
  productCard,
} from "./public-flow";

export async function exerciseCatalogNavigation(
  page: Page,
  fixture: CatalogGroupsSmokeProfileFixture,
  viewId: "catalog-groups-public-view" | "restaurant-catalog-view",
) {
  const failures = captureProfileFlowFailures(page);
  const primary = fixture.fallbackTarget;
  const secondary = fixture.secondaryTarget;
  await page.goto(
    `/perfil/${fixture.slug}?tab=productos&group=${primary.slug}`,
  );
  await dismissConsent(page);
  const view = page.getByTestId(viewId);
  const rootRail =
    viewId === "restaurant-catalog-view"
      ? page.getByTestId("restaurant-group-nav")
      : view.locator("section").first();
  const root = rootRail.getByRole("button", {
    name: primary.rootName,
    exact: true,
  });
  const primaryTab = view.getByRole("button", {
    name: primary.name,
    exact: true,
  });
  const secondaryTab = view.getByRole("button", {
    name: secondary.name,
    exact: true,
  });
  const cards = view.locator('[data-product-variant="business_profile"]');
  const context = view.locator("[data-profile-group-context]");
  await expect(view).toBeVisible();
  await expectProfileUrl(page, fixture.slug, {
    tab: "productos",
    group: primary.slug,
  });
  await expect(root).toHaveAttribute("aria-pressed", "true");
  await expect(primaryTab).toHaveAttribute("aria-pressed", "true");
  await expect(context).toContainText(primary.name);
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toContainText(primary.sampleProduct.name);
  // Group selection prioritizes inventory; ungrouped products stay available.
  await expect(
    productCard(page, fixture.ungroupedSampleProduct.slug),
  ).toBeVisible();

  const historyLength = await page.evaluate(() => history.length);
  await secondaryTab.click();
  await expectProfileUrl(page, fixture.slug, {
    tab: "productos",
    group: secondary.slug,
  });
  await expect(secondaryTab).toHaveAttribute("aria-pressed", "true");
  await expect(primaryTab).toHaveAttribute("aria-pressed", "false");
  await expect(secondaryTab).toBeInViewport();
  await expect(context).toContainText(secondary.name);
  await expect(cards.first()).toContainText(secondary.sampleProduct.name);
  expect(await page.evaluate(() => history.length)).toBe(historyLength);

  await reloadPublicPage(page);
  await expectProfileUrl(page, fixture.slug, {
    tab: "productos",
    group: secondary.slug,
  });
  await expect(secondaryTab).toHaveAttribute("aria-pressed", "true");
  await expect(cards.first()).toContainText(secondary.sampleProduct.name);
  const detail = productCard(page, secondary.sampleProduct.slug)
    .getByRole("link")
    .filter({
      has: page.getByRole("heading", {
        name: secondary.sampleProduct.name,
        exact: true,
      }),
    });
  await expect(detail).toHaveAttribute(
    "href",
    `/producto/${secondary.sampleProduct.slug}?from=profile-products&group=${secondary.slug}`,
  );
  await Promise.all([
    page.waitForURL(
      (url) => url.pathname === `/producto/${secondary.sampleProduct.slug}`,
    ),
    detail.click(),
  ]);
  await expect(page.getByTestId("product-detail-view")).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: secondary.sampleProduct.name,
      exact: true,
    }),
  ).toBeVisible();
  const back = page.getByRole("link", { name: /Volver al catálogo/i });
  await expect(back).toHaveAttribute(
    "href",
    `/perfil/${fixture.slug}?tab=productos&group=${secondary.slug}`,
  );
  await page.goBack();
  await expectProfileUrl(page, fixture.slug, {
    tab: "productos",
    group: secondary.slug,
  });
  await expect(secondaryTab).toHaveAttribute("aria-pressed", "true");
  await expect(cards.first()).toContainText(secondary.sampleProduct.name);
  await page.goForward();
  await expect(back).toBeVisible();
  await back.click();
  await expectProfileUrl(page, fixture.slug, {
    tab: "productos",
    group: secondary.slug,
  });
  await expect(secondaryTab).toHaveAttribute("aria-pressed", "true");

  await rootRail.getByRole("button", { name: "Todo", exact: true }).click();
  await expectProfileUrl(page, fixture.slug, { tab: "productos" });
  await expect(root).toHaveAttribute("aria-pressed", "false");
  await expect(context).toHaveCount(0);
  await expect(cards).toHaveCount(3);
  await expect(
    productCard(page, fixture.ungroupedSampleProduct.slug),
  ).toBeVisible();
  await root.click();
  await expectProfileUrl(page, fixture.slug, {
    tab: "productos",
    group: primary.slug,
  });
  await expect(root).toHaveAttribute("aria-pressed", "true");
  await expect(primaryTab).toHaveAttribute("aria-pressed", "true");
  await expect(cards.first()).toContainText(primary.sampleProduct.name);
  await expect(failures).toEqual([]);
}
