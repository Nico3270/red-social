import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsxRuntime from "react/jsx-runtime";
import type { ReactElement } from "react";
import { serializeJsonLd } from "./structured-data";
import {
  isRenderableImageSource,
  PLACEHOLDER_PRODUCT_IMAGE,
} from "@/lib/media/resolveSafeImageSource";

const snapshot = JSON.parse(
  readFileSync(
    join(
      process.cwd(),
      "e2e/business-profile-premium/fixtures/restaurant.json",
    ),
    "utf8",
  ),
);
const product = snapshot.productos.find(
  (p: { slug: string }) => p.slug === "salchipapas-premium-zyuv",
);
let result = {
  ok: true,
  product,
  nombreNegocio: "Negocio fixture",
  message: "",
};
const mockLoader = jest.fn(async () => result);
const mockReviewsLoader = jest.fn();
const empty = () => null;
function imports(name: string): unknown {
  switch (name) {
    case "react":
      return { Suspense: empty };
    case "@/ui/components/productos/productDetail.module.css":
      return { __esModule: true, default: {} };
    case "react/jsx-runtime":
      return jsxRuntime;
    case "@/actions/productos/getProductBySlug":
      return { getProductBySlug: mockLoader };
    case "next/navigation":
      return {
        notFound: () => {
          throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
        },
      };
    case "@/lib/seo/structured-data":
      return { serializeJsonLd };
    case "@/lib/media/resolveSafeImageSource":
      return { isRenderableImageSource, PLACEHOLDER_PRODUCT_IMAGE };
    case "@/config/fonts":
      return { titulosPrincipales: { className: "fixture" } };
    case "@/ui/components/divider/Divider":
    case "@/resenas/componentes/FeedResenasProducto":
    case "next/link":
      return { __esModule: true, default: empty };
    case "@/ui/components/productos/ProductBusinessPreview":
      return { ProductBusinessPreview: empty };
    case "@/ui/components/productos/DetallesProducto":
      return { DetallesProducto: empty };
    case "@/ui/components/productos/ProductGridProduct":
      return { ProductGridProduct: empty };
    case "@/ui/components/slideShow/ResponsiveSlideShow":
      return { ResponsiveSlideShow: empty };
    case "@/resenas/productReviewFilter":
      return { PRODUCT_REVIEW_LIMIT: 10 };
    case "@/resenas/actions/getMejoresResenasProducto":
      return {
        getMejoresResenasProducto: mockReviewsLoader,
      };
    case "@/perfil/helpers/catalog-group-url":
      return { buildProfileUrl: () => "/perfil/fixture?tab=productos" };
    case "react-icons/fa":
      return { FaArrowLeft: empty };
    default:
      throw new Error("Unexpected product-page dependency: " + name);
  }
}
const source = readFileSync(
  join(process.cwd(), "src/app/(catalogo)/producto/[slug]/page.tsx"),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    esModuleInterop: true,
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;
const moduleUnderTest: { exports: Record<string, unknown> } = { exports: {} };
runInNewContext(compiled + "\nexports.testProductReviews = ProductReviews;", {
  console,
  exports: moduleUnderTest.exports,
  module: moduleUnderTest,
  process,
  require: imports,
});
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string>>;
};
const metadata = moduleUnderTest.exports.generateMetadata as (
  props: Props,
) => Promise<{
  title: string;
  description: string;
  robots: string;
  alternates: { canonical: string };
  openGraph: { url: string };
  twitter: { card: string };
}>;
const page = moduleUnderTest.exports.default as (
  props: Props,
) => Promise<ReactElement>;
const props = {
  params: Promise.resolve({ slug: "salchipapas-premium-zyuv" }),
  searchParams: Promise.resolve({ from: "profile-products", group: "bebidas" }),
};

const originalSiteUrl = process.env.SITE_URL;
afterAll(() => {
  if (originalSiteUrl === undefined) delete process.env.SITE_URL;
  else process.env.SITE_URL = originalSiteUrl;
});
beforeEach(() => {
  process.env.SITE_URL = "https://myckeo.com";
  result = {
    ok: true,
    product: { ...product },
    nombreNegocio: "Negocio fixture",
    message: "",
  };
  jest.clearAllMocks();
  mockReviewsLoader.mockReset().mockResolvedValue({ ok: true, resenas: [] });
});
it("keeps product canonical, sharing metadata and commercial title independent of navigation parameters", async () => {
  const data = await metadata(props);
  expect(data.title).toBe("Salchipapas premium - Negocio fixture | Myckeo");
  expect(data.alternates.canonical).toBe(
    "https://myckeo.com/producto/salchipapas-premium-zyuv",
  );
  expect(data.openGraph.url).toBe(data.alternates.canonical);
  expect(data.twitter.card).toBe("summary_large_image");
  expect(data.robots).toBe("index, follow");
});
it("uses a 404 for a definitive absence from the public loader", async () => {
  result = {
    ...result,
    ok: false,
    product: undefined,
    message: "Producto no encontrado.",
  };
  await expect(metadata(props)).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  await expect(page(props)).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
});
it("does not turn a backend failure into a cached 404", async () => {
  result = {
    ...result,
    ok: false,
    product: undefined,
    message: "Error al obtener el producto.",
  };
  await expect(metadata(props)).rejects.toThrow(
    "No se pudo cargar el producto público",
  );
});
it("renders real Product JSON-LD without allowing a description to terminate its script", async () => {
  result.product.descripcion =
    "</script><script>globalThis.injected=true</script>";
  const html = renderToStaticMarkup(
    await page({ ...props, searchParams: Promise.resolve({}) }),
  );
  const json = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(
    html,
  )?.[1];
  expect(json).toBeDefined();
  expect(JSON.parse(json!)).toEqual(
    expect.objectContaining({
      "@type": "Product",
      name: product.nombre,
      description: result.product.descripcion,
    }),
  );
  expect(html).not.toContain("<script>globalThis.injected");
});

it("uses the isolated origin when explicitly configured without changing product metadata", async () => {
  process.env.SITE_URL = "http://127.0.0.1:3232";
  const data = await metadata(props);
  expect(data.alternates.canonical).toBe(
    "http://127.0.0.1:3232/producto/salchipapas-premium-zyuv",
  );
  expect(data.openGraph.url).toBe(data.alternates.canonical);
  expect(data.title).toBe("Salchipapas premium - Negocio fixture | Myckeo");
});

const renderReviews = moduleUnderTest.exports.testProductReviews as (props: {
  slug: string;
}) => Promise<
  ReactElement<{
    resenas: unknown[];
    productSlug: string;
    initialError: boolean;
  }>
>;
it("streams exactly the rated best-review contract once for the initial announced filter", async () => {
  const rows = [
    { id: "old-high", calificacion: 5 },
    { id: "recent-low", calificacion: 1 },
  ];
  mockReviewsLoader.mockResolvedValue({ ok: true, resenas: rows });
  const element = await renderReviews({ slug: "review-order" });
  expect(mockReviewsLoader).toHaveBeenCalledTimes(1);
  expect(mockReviewsLoader).toHaveBeenCalledWith("review-order", 10);
  expect(element.props).toEqual(
    expect.objectContaining({
      resenas: rows,
      productSlug: "review-order",
      initialError: false,
    }),
  );
});
it("keeps an empty eligible set distinct from a failed initial review read", async () => {
  const element = await renderReviews({ slug: "unrated-only" });
  expect(element.props.resenas).toEqual([]);
  expect(element.props.initialError).toBe(false);
});
it.each([false, true])(
  "exposes failed initial review reads as errors (throw=%s)",
  async (throws) => {
    if (throws)
      mockReviewsLoader.mockRejectedValue(
        new Error("Synthetic review failure"),
      );
    else mockReviewsLoader.mockResolvedValue({ ok: false });
    const element = await renderReviews({ slug: "review-order" });
    expect(element.props.resenas).toEqual([]);
    expect(element.props.initialError).toBe(true);
  },
);
