// app/perfil/[slug]/page.tsx

import { getInfoPerfilBySlugNegocio } from "@/actions/perfil/getInfoPerfilSlugNegocio";
import { getNegocioProductsBySlug } from "@/actions/productos/getNegocioProductsBySlug";
import { getPublicacionesNegocio } from "@/publicaciones/actions/getPublicaciones";
import prisma from "@/lib/prisma";
import { auth } from "@/auth.config";
import PerfilUsuarioHeader from "@/ui/components/perfil-usuario-header/PerfilUsuarioHeader";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { businessStructuredData, serializeJsonLd } from "@/lib/seo/structured-data";
import { Suspense } from "react";
import { unstable_cache } from "next/cache";
import { getConteosSecciones } from "@/perfil/actions/getConteosSecciones";
import { preloadProfileCatalogData } from "@/actions/catalogGroups/preloadProfileCatalog";
import { buildPublishedBusinessWhere } from "@/lib/business/business-visibility-policy";
import { ServicioData } from "@/servicios/interfaces/servicios.interface";
import { EnhancedPublicacion } from "@/publicaciones/interfaces/enhancedPublicacion.interface";
import {
  PLACEHOLDER_BUSINESS_IMAGE,
  resolveSafeImageSource,
} from "@/lib/media/resolveSafeImageSource";

// A hidden profile can be approved after an initial 404. Every request must
// remain dynamic because the visible branch reads the current session.
export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{
    slug: string;
  }>;
  searchParams: Promise<{
    tab?: string;
    group?: string;
    section?: string;
  }>;
}

// Genera rutas estáticas iniciales
export async function generateStaticParams() {
  const slugs = await prisma.negocio.findMany({
    where: buildPublishedBusinessWhere(),
    select: { slug: true },
    take: 100,
  });
  return slugs.map((negocio) => ({ slug: negocio.slug }));
}

async function getProfilePageData(slug: string) {
  const result = await getInfoPerfilBySlugNegocio(slug);
  if (result.negocio) return result.negocio;
  if (result.message === "Negocio no encontrado") notFound();
  // A transient data failure must not be cached as a missing business.
  throw new Error("No se pudo cargar el perfil público");
}

// Página principal del perfil de negocio
export default async function NegocioPage({ params, searchParams }: Props) {
  const { slug } = await params;
  // Missing profiles do not need request-bound query or session data.
  const negocio = await getProfilePageData(slug);
  const { tab, group, section } = await searchParams;

  // Sesión del usuario autenticado (si existe)
  const session = await auth();
  const userId = session?.user?.id || null;

  // === CACHE: mejora el rendimiento y evita consultas repetidas ===
  const getCachedPublications = unstable_cache(
    async (slug: string, take: number, userId: string | null) =>
      getPublicacionesNegocio({ slug, take, userId }),
    ["negocio-publications"],
    { revalidate: 60, tags: [`negocio-publications-${slug}`] }
  );

  const getCachedCatalogData = unstable_cache(
    async (slug: string) => preloadProfileCatalogData(slug),
    ["negocio-catalog"],
    { revalidate: 1800, tags: [`negocio-catalog-${slug}`] }
  );

  // === Llamadas cacheadas ===
  const [result, publicacionesIniciales, conteos, catalogData] = await Promise.all([
    getNegocioProductsBySlug(slug, 20),
    getCachedPublications(slug, 20, userId),
    getConteosSecciones(slug),
    getCachedCatalogData(slug),
  ]);

  // === Manejo de errores ===
  if (!result.ok) {
    return (
      <div className="error-container text-center ">
        Error al cargar productos: {result.message}
      </div>
    );
  }
  if (!conteos.ok) {
    return (
      <div className="error-container text-center ">
        Error al cargar conteos: {conteos.message}
      </div>
    );
  }

  // === Construcción del resumen del perfil ===
  const resumenPerfil = {
    productos: conteos.productos,
    publicaciones: conteos.publicaciones,
    servicios: conteos.servicios,
    reseñas: conteos.resenas,
  };

  // Listas vacías iniciales (se cargan dinámicamente después)
  const servicios: ServicioData[] = [];
  const resenas: EnhancedPublicacion[] = [];

  const siteUrl = (process.env.SITE_URL || "https://myckeo.com").replace(/\/$/, "");
  const structuredData = businessStructuredData(negocio, `${siteUrl}/perfil/${slug}`);

  // === Render principal ===
  return (
    <div className=" mb-20">
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
        />
      )}
      <Suspense fallback={<div className="loading-skeleton">Cargando perfil...</div>}>
        <PerfilUsuarioHeader
          activeTabComponent="Inicio"
          productos={result.products || []}
          publicaciones={publicacionesIniciales.publicaciones || []}
          informacionNegocio={negocio}
          resumenPerfil={resumenPerfil}
          resenas={resenas}
          servicios={servicios}
          catalogPreloadData={catalogData}
          initialTab={tab}
          initialGroupSlug={group}
          initialSectionSlug={section}
        />
      </Suspense>
    </div>
  );
}

// Revalidación ISR (cada minuto)
export const revalidate = 60;

// === METADATOS DINÁMICOS (SEO) ===
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const siteUrl = (process.env.SITE_URL || "https://myckeo.com").replace(/\/$/, "");
  const negocio = await getProfilePageData(slug);

  const title = negocio
    ? `${negocio.nombreNegocio} | Myckeo`
    : "Perfil de Negocio | Myckeo";

  const description =
    negocio?.descripcionNegocio ||
    "Descubre negocios locales y productos en Myckeo, la plataforma social-comercial.";

  const image =
    resolveSafeImageSource(
      negocio?.imagenPortada || negocio?.imagenPerfil,
      `${siteUrl}${PLACEHOLDER_BUSINESS_IMAGE}`
    );

  const canonicalUrl = `${siteUrl}/perfil/${slug}`;
  const isPublished = negocio.visibility === "PUBLISHED";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "Myckeo",
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: negocio?.nombreNegocio || "Perfil de negocio",
        },
      ],
      locale: "es_ES",
      type: "website", // ✅ tipo válido según Next.js
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    robots: isPublished
      ? "index, follow"
      : {
          index: false,
          follow: false,
        },
    alternates: {
      canonical: canonicalUrl,
    },
  };
}
