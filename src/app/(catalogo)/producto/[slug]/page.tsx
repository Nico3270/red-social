import { getProductBySlug } from "@/actions/productos/getProductBySlug";
import { titulosPrincipales } from "@/config/fonts";
import { ProductRedSocial } from "@/interfaces/productRedSocial.interface";
import {
  PLACEHOLDER_PRODUCT_IMAGE,
  isRenderableImageSource,
} from "@/lib/media/resolveSafeImageSource";
import { Suspense } from "react";
import styles from "@/ui/components/productos/productDetail.module.css";
import { ProductBusinessPreview } from "@/ui/components/productos/ProductBusinessPreview";
import { DetallesProducto } from "@/ui/components/productos/DetallesProducto";
import { ProductGridProduct } from "@/ui/components/productos/ProductGridProduct";
import { ResponsiveSlideShow } from "@/ui/components/slideShow/ResponsiveSlideShow";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { serializeJsonLd } from "@/lib/seo/structured-data";
import { getMejoresResenasProducto } from "@/resenas/actions/getMejoresResenasProducto";
import { PRODUCT_REVIEW_LIMIT } from "@/resenas/productReviewFilter";
import FeedResenasProducto from "@/resenas/componentes/FeedResenasProducto";
import Link from "next/link";
import { buildProfileUrl } from "@/perfil/helpers/catalog-group-url";
import { FaArrowLeft } from "react-icons/fa";

interface Props {
  params: Promise<{
    slug: string;
  }>;
  searchParams: Promise<{
    from?: string | string[];
    group?: string | string[];
    section?: string | string[];
  }>;
}

function getSingleSearchParam(value?: string | string[]): string | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
}

async function getProductPageData(slug: string) {
  const result = await getProductBySlug(slug);
  if (result.ok && result.product)
    return { ...result, product: result.product };
  if (result.message === "Producto no encontrado.") notFound();
  throw new Error("No se pudo cargar el producto público");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const result = await getProductPageData(slug);
  const siteUrl = (process.env.SITE_URL || "https://myckeo.com").replace(
    /\/$/,
    "",
  );

  const { product, nombreNegocio } = result;
  const renderableImages =
    product.imagenes?.filter(isRenderableImageSource) ?? [];
  const title = `${product.nombre} - ${nombreNegocio || "Negocio"} | Myckeo`;
  const description =
    product.descripcionCorta ||
    product.descripcion?.slice(0, 150) ||
    "Descubre este producto moderno y de alta calidad en nuestra plataforma social-comercial.";

  const image = renderableImages[0] || `${siteUrl}${PLACEHOLDER_PRODUCT_IMAGE}`;

  const url = `${siteUrl}/producto/${slug}`;
  const keywords =
    product.tags?.join(", ") ||
    `producto, compra, moderno, ${product.nombre}, ${product.nombreNegocio}`;

  return {
    title,
    description,
    keywords,
    openGraph: {
      title,
      description,
      url,
      siteName: nombreNegocio || "Myckeo",
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: product.nombre,
        },
      ],
      locale: "es_ES",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    robots: "index, follow",
    alternates: {
      canonical: url,
    },
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const result = await getProductPageData(slug);
  const {
    product,
    productosSimilares,
    telefonoNegocio,
    nombreNegocio,
    ubicacionNegocio,
  } = result;

  const origin = getSingleSearchParam(resolvedSearchParams.from);
  const originGroupSlug = getSingleSearchParam(resolvedSearchParams.group);
  const originSectionSlug = getSingleSearchParam(resolvedSearchParams.section);
  const catalogReturnHref =
    origin === "profile-products" && product.slugNegocio
      ? buildProfileUrl(
          product.slugNegocio,
          "productos",
          originGroupSlug ?? undefined,
          originGroupSlug ? undefined : (originSectionSlug ?? undefined),
        )
      : null;

  const renderableProductImages =
    product.imagenes?.filter(isRenderableImageSource) ?? [];

  const productosConvertidos: ProductRedSocial[] = (
    productosSimilares ?? []
  ).map((producto) => ({
    id: producto.id,
    nombre: producto.nombre,
    precio: producto.precio,
    imagenes: producto.imagenes,
    descripcion: producto.descripcion,
    descripcionCorta: producto.descripcionCorta,
    slug: producto.slug,
    tags: producto.tags,
    componentes: producto.componentes,
    prioridad: producto.prioridad,
    status: producto.status,
    categoriaId: producto.categoriaId,
    sections: producto.sections,
    stock: producto.stock,
    stockIlimitado: producto.stockIlimitado,
    usaVariantes: producto.usaVariantes,
    atributos: producto.atributos,
    variantes: producto.variantes,
    telefonoContacto: producto.telefonoContacto || "",
    slugNegocio: producto.slugNegocio || "",
    nombreNegocio: producto.nombreNegocio || "",
    negocioId: producto.negocioId,
    negocioFotoPerfil: producto.negocioFotoPerfil || "",
  }));

  // ✅ Structured Data (SEO Schema.org)
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.nombre,
    image: renderableProductImages.length
      ? renderableProductImages
      : [PLACEHOLDER_PRODUCT_IMAGE],
    description: product.descripcion,
    brand: {
      "@type": "Brand",
      name: nombreNegocio || "Myckeo",
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "COP",
      price: Number(product.precio) || 0,
      availability: "https://schema.org/InStock",
      url: `https://myckeo.com/producto/${slug}`,
    },
  };

  return (
    <div className={styles.page} data-product-page>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      {product.slugNegocio && (
        <Link
          href={catalogReturnHref || `/perfil/${product.slugNegocio}`}
          className={styles.return}
        >
          <FaArrowLeft aria-hidden="true" />{" "}
          {catalogReturnHref
            ? "Volver al catálogo"
            : `Ver negocio · ${nombreNegocio || product.nombreNegocio}`}
        </Link>
      )}
      <div className={styles.columns}>
        <ResponsiveSlideShow
          images={product.imagenes}
          title={product.nombre || ""}
          productSlug={product.slug}
          productId={product.id}
          variant="product-detail"
        />
        <DetallesProducto
          product={product}
          telefonoNegocio={telefonoNegocio}
          ubicacionNegocio={ubicacionNegocio}
        />
      </div>

      <section
        id="product-reviews"
        className={styles.section}
        aria-label="Reseñas de este producto"
      >
        <Suspense
          fallback={<p role="status">Cargando reseñas del producto…</p>}
        >
          <ProductReviews slug={slug} />
        </Suspense>
      </section>
      {product.slugNegocio && (
        <section className={`${styles.section} ${styles.businessContext}`}>
          <div>
            <h2 className={titulosPrincipales.className}>
              Conoce a {nombreNegocio || product.nombreNegocio}
            </h2>
            <p>
              Explora el perfil del negocio para conocer su información,
              publicaciones y reseñas generales.
            </p>
            <Suspense
              fallback={
                <p role="status">Cargando vista previa de publicaciones…</p>
              }
            >
              <ProductBusinessPreview slug={product.slugNegocio} />
            </Suspense>
          </div>
          <Link href={buildProfileUrl(product.slugNegocio, "publicaciones")}>
            Ver perfil y publicaciones →
          </Link>
        </section>
      )}
      {productosConvertidos.length > 0 && (
        <section
          className={`${styles.section} ${styles.recommendations}`}
          aria-label="Más productos del negocio"
        >
          <h2 className={titulosPrincipales.className}>
            Más de {nombreNegocio || product.nombreNegocio || "este negocio"}
          </h2>
          <ProductGridProduct products={productosConvertidos} />
        </section>
      )}
    </div>
  );
}

async function ProductReviews({ slug }: { slug: string }) {
  try {
    const result = await getMejoresResenasProducto(slug, PRODUCT_REVIEW_LIMIT);
    return (
      <FeedResenasProducto
        key={slug}
        resenas={result.resenas || []}
        productSlug={slug}
        initialError={!result.ok}
      />
    );
  } catch {
    return (
      <FeedResenasProducto
        key={slug}
        resenas={[]}
        productSlug={slug}
        initialError
      />
    );
  }
}
