import { expect, type Locator, type Page } from "@playwright/test";
import { waitForAnonymousSession } from "./session-observer";

export async function dismissConsent(page: Page) {
  await waitForAnonymousSession(page);
  await page
    .getByRole("button", { name: "Decline cookies", exact: true })
    .click();
}

export async function expectProfileUrl(
  page: Page,
  slug: string,
  query: Record<string, string>,
) {
  await expect
    .poll(() => {
      const url = new URL(page.url());
      return {
        pathname: url.pathname,
        query: Object.fromEntries(url.searchParams),
      };
    })
    .toEqual({ pathname: `/perfil/${slug}`, query });
}

export function productCard(page: Page, slug: string): Locator {
  return page.locator('[data-product-variant="business_profile"]').filter({
    has: page.locator(`a[href^="/producto/${slug}"]`),
  });
}

export async function expectCart(
  page: Page,
  expected: Array<{
    businessSlug: string;
    slug: string;
    variantId: string | null;
    quantity: number;
    price: number;
  }>,
) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const saved = localStorage.getItem("carro_negocios");
        if (!saved) return [];
        const carts = JSON.parse(saved).state.carts as Record<
          string,
          Array<{
            slug: string;
            productVariantId: string | null;
            cantidad: number;
            precio: number;
          }>
        >;
        return Object.entries(carts).flatMap(([businessSlug, lines]) =>
          lines.map((line) => ({
            businessSlug,
            slug: line.slug,
            variantId: line.productVariantId,
            quantity: line.cantidad,
            price: line.precio,
          })),
        );
      }),
    )
    .toEqual(expected);
}

export function captureProfileFlowFailures(page: Page): string[] {
  const failures: string[] = [];
  const pattern =
    /(ClientFetchError|ERR_CONNECTION_REFUSED|\/api\/auth\/session|_next\/image|__nextjs_original-stack-frames|__nextjs_devtools_config)/i;
  page.on("console", (message) => {
    if (pattern.test(message.text())) failures.push(message.text());
  });
  page.on("pageerror", (error) => failures.push(error.message));
  return failures;
}
