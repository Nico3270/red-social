/** Shared contract for the streamed first page and subsequent filter changes. */
export type ProductReviewFilter = "mejores" | "peores";
export const INITIAL_PRODUCT_REVIEW_FILTER: ProductReviewFilter = "mejores";
export const PRODUCT_REVIEW_LIMIT = 10;
