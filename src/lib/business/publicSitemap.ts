import "server-only";
import prisma from "@/lib/prisma";
import {
  buildPublishedBusinessWhere,
  buildPublishedBusinessRelationWhere,
} from "./business-visibility-policy";

export async function publicSitemapEntries() {
  const [businesses, products, categories, surveys] = await Promise.all([
    prisma.negocio.findMany({
      where: buildPublishedBusinessWhere(),
      select: { slug: true, updatedAt: true },
    }),
    prisma.product.findMany({
      where: {
        status: "disponible",
        negocio: buildPublishedBusinessRelationWhere(),
      },
      select: { slug: true, updatedAt: true },
    }),
    prisma.category.findMany({
      select: { slug: true, updatedAt: true },
    }),
    prisma.encuesta.findMany({
      where: { negocio: buildPublishedBusinessRelationWhere() },
      select: { updatedAt: true, negocio: { select: { slug: true } } },
    }),
  ]);
  const entries = [
    ...["/", "/inicio", "/carrusel"].map((path) => ({
      path,
      updatedAt: new Date(),
    })),
    ...businesses.map((b) => ({
      path: `/perfil/${encodeURIComponent(b.slug)}`,
      updatedAt: b.updatedAt,
    })),
    ...products.map((p) => ({
      path: `/producto/${encodeURIComponent(p.slug)}`,
      updatedAt: p.updatedAt,
    })),
    ...categories.map((c) => ({
      path: `/category/${encodeURIComponent(c.slug)}`,
      updatedAt: c.updatedAt,
    })),
    ...surveys.map((s) => ({
      path: `/encuestas/${encodeURIComponent(s.negocio.slug)}`,
      updatedAt: s.updatedAt,
    })),
  ];
  // A business may have several surveys sharing the same canonical URL.
  // Preserve the deduplication and newest lastmod used by main's generator.
  const unique = new Map<string, (typeof entries)[number]>();
  for (const entry of entries) {
    const previous = unique.get(entry.path);
    if (!previous || entry.updatedAt > previous.updatedAt) unique.set(entry.path, entry);
  }
  return [...unique.values()];
}
