import { toWhatsAppNumber } from "@/lib/contact/phone";

/** Public contact links only. A bare social handle is data to confirm, not a hostname. */
export function publicExternalHref(value?: string): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  try {
    const url = new URL(
      raw.startsWith("//")
        ? `https:${raw}`
        : /^[a-z][a-z\d+.-]*:/i.test(raw)
          ? raw
          : `https://${raw}`,
    );
    if (
      !["https:", "http:"].includes(url.protocol) ||
      !url.hostname.includes(".") ||
      url.username ||
      url.password
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}

export function profileContactHref(phone?: string): string | null {
  const number = phone ? toWhatsAppNumber(phone, "CO") : null;
  return number ? `https://wa.me/${number}` : null;
}

export function canonicalBusinessProfileUrl(
  slug: string,
  siteUrl = "https://myckeo.com",
): string {
  return new URL(`/perfil/${encodeURIComponent(slug)}`, siteUrl).href;
}

export function profileOfferLabel(
  isRestaurant: boolean,
  productCount: number,
  serviceCount: number,
) {
  if (isRestaurant && productCount > 0)
    return { tab: "Productos" as const, label: "Ver menú" };
  if (serviceCount > productCount)
    return { tab: "Negocio" as const, label: "Ver servicios" };
  if (productCount > 0)
    return { tab: "Productos" as const, label: "Ver productos" };
  if (serviceCount > 0)
    return { tab: "Negocio" as const, label: "Ver servicios" };
  return null;
}
