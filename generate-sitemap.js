require("tsx/cjs");

const { PrismaClient, ProductStatus } = require("@prisma/client");
const fs = require("fs");
const path = require("path");
const {
  buildPublishedBusinessRelationWhere,
  buildPublishedBusinessWhere,
} = require("./src/lib/business/business-visibility-policy.ts");

const prisma = new PrismaClient();
const siteUrl = new URL(process.env.SITE_URL || "https://myckeo.com").origin;

async function fetchDynamicEntities(client = prisma) {
  const [negocios, productos, categorias, encuestas] = await Promise.all([
    client.negocio.findMany({
      where: buildPublishedBusinessWhere(),
      select: { slug: true, updatedAt: true },
    }),
    client.product.findMany({
      where: { status: ProductStatus.disponible, negocio: buildPublishedBusinessRelationWhere() },
      select: { slug: true, updatedAt: true },
    }),
    client.category.findMany({ select: { slug: true, updatedAt: true } }),
    client.encuesta.findMany({
      where: { negocio: buildPublishedBusinessRelationWhere() },
      select: { id: true, updatedAt: true, negocio: { select: { slug: true } } },
    }),
  ]);

  return { negocios, productos, categorias, encuestas };
}

function escapeXml(value) {
  return String(value).replace(/[<>&"']/g, (character) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;",
  })[character]);
}

function buildSitemapContent({ negocios, productos, categorias, encuestas }) {
  // URLs estáticas (de tu sitemap actual)
  const staticUrls = [
    { loc: `${siteUrl}/`, lastmod: new Date().toISOString(), changefreq: "daily", priority: 0.7 },
    { loc: `${siteUrl}/inicio`, lastmod: new Date().toISOString(), changefreq: "daily", priority: 0.7 },
    { loc: `${siteUrl}/carrusel`, lastmod: new Date().toISOString(), changefreq: "daily", priority: 0.7 },
  ];

  // URLs dinámicas para perfiles/negocios
  const perfilUrls = negocios
    .filter((negocio) => negocio.slug) // Solo si tiene slug válido
    .map((negocio) => ({
      loc: `${siteUrl}/perfil/${encodeURIComponent(negocio.slug)}`,
      lastmod: negocio.updatedAt.toISOString(),
      changefreq: "daily",
      priority: 0.8,
    }));

  // URLs dinámicas para productos
  const productoUrls = productos
    .filter((producto) => producto.slug)
    .map((producto) => ({
      loc: `${siteUrl}/producto/${encodeURIComponent(producto.slug)}`,
      lastmod: producto.updatedAt.toISOString(),
      changefreq: "weekly",
      priority: 0.7,
    }));

  // URLs dinámicas para categorías
  const categoriaUrls = categorias
    .filter((categoria) => categoria.slug)
    .map((categoria) => ({
      loc: `${siteUrl}/category/${encodeURIComponent(categoria.slug)}`,
      lastmod: categoria.updatedAt.toISOString(),
      changefreq: "weekly",
      priority: 0.6,
    }));

  // URLs dinámicas para encuestas/reseñas (usando el slug del negocio asociado)
  const encuestaUrls = encuestas
    .filter((encuesta) => encuesta.negocio?.slug) // Solo si el negocio tiene slug
    .map((encuesta) => ({
      loc: `${siteUrl}/encuestas/${encodeURIComponent(encuesta.negocio.slug)}`,
      lastmod: encuesta.updatedAt.toISOString(),
      changefreq: "weekly",
      priority: 0.6,
    }));

  // Combina todas las URLs
  const uniqueUrls = new Map();
  for (const entry of [...staticUrls, ...perfilUrls, ...productoUrls, ...categoriaUrls, ...encuestaUrls]) {
    const previous = uniqueUrls.get(entry.loc);
    if (!previous || entry.lastmod > previous.lastmod) uniqueUrls.set(entry.loc, entry);
  }
  const allUrls = [...uniqueUrls.values()];
  if (allUrls.length > 50000) {
    throw new Error("Sitemap exceeds 50000 URLs; partition it before publishing.");
  }

  // Genera XML
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
        ${allUrls
          .map(
            (url) => `
              <url>
                <loc>${escapeXml(url.loc)}</loc>
                <lastmod>${url.lastmod}</lastmod>
                <changefreq>${url.changefreq}</changefreq>
                <priority>${url.priority}</priority>
              </url>
            `
          )
          .join("\n")}
      </urlset>`;
  if (Buffer.byteLength(xml, "utf8") > 50 * 1024 * 1024) {
    throw new Error("Sitemap exceeds 50 MB; partition it before publishing.");
  }
  return xml;
}

async function main(client = prisma, fileSystem = fs) {
  try {
    console.log("🔍 Fetching dynamic routes for sitemap...");

    const entities = await fetchDynamicEntities(client);
    const sitemapContent = buildSitemapContent(entities);

    // Escribe el archivo en public/
    const targetPath = path.join(process.cwd(), "public", "sitemap.xml");
    fileSystem.writeFileSync(targetPath, sitemapContent.trim());
    console.log(`✅ Sitemap generated successfully at ${targetPath} with updated routes!`);
  } catch (error) {
    console.error("❌ Error generating sitemap:", error);
    process.exit(1);
  } finally {
    await client.$disconnect();
  }
}

if (require.main === module) {
  void main();
}

module.exports = { buildSitemapContent, fetchDynamicEntities, main };
