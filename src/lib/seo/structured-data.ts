import type { InformacionInicialNegocio } from "@/actions/perfil/getInfoPerfilSlugNegocio";
import {
  PLACEHOLDER_BUSINESS_IMAGE,
  resolveSafeImageSource,
} from "@/lib/media/resolveSafeImageSource";

/** Preserve JSON values while preventing an HTML parser from closing the script. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function businessStructuredData(
  business: InformacionInicialNegocio,
  canonicalUrl: string,
) {
  if (business.visibility !== "PUBLISHED") return null;
  const origin = new URL(canonicalUrl).origin;
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.nombreNegocio,
    description: business.descripcionNegocio,
    image: [
      resolveSafeImageSource(
        business.imagenPortada || business.imagenPerfil,
        `${origin}${PLACEHOLDER_BUSINESS_IMAGE}`,
      ),
    ],
    url: canonicalUrl,
    address: {
      "@type": "PostalAddress",
      addressLocality: business.ciudadNegocio || "",
      addressRegion: business.departamentoNegocio || "",
      addressCountry: "CO",
    },
    telephone: business.telefonoNegocio || "",
    sameAs: [business.facebook, business.instagram].filter(
      (value): value is string => {
        if (!value) return false;
        try {
          return ["https:", "http:"].includes(new URL(value).protocol);
        } catch {
          return false;
        }
      },
    ),
  };
}
