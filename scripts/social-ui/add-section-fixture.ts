import { PrismaClient } from "@prisma/client";
import { initialData } from "../../src/seed/seed";
const target = new URL(process.env.DATABASE_URL!);
if (
  target.hostname !== "127.0.0.1" ||
  target.port !== "5542" ||
  target.pathname !== "/myckeo_social_ui"
)
  throw new Error("Isolated social UI database only");
const db = new PrismaClient();
async function main() {
  const category = initialData.categorias.find((c) => c.slug === "moda")!;
  const section = initialData.secciones.find(
    (s) => s.categorySlug === category.slug,
  )!;
  await db.section.upsert({
    where: { id: section.id },
    update: {},
    create: {
      id: section.id,
      nombre: section.nombre,
      slug: section.slug,
      iconName: section.iconName,
      order: section.order,
      isActive: section.isActive,
      categoryId: category.id,
    },
  });
  const user = await db.usuario.upsert({
    where: { id: "social-ui-section-owner" },
    update: {},
    create: {
      id: "social-ui-section-owner",
      nombre: "Prueba local",
      apellido: "Secciones",
      username: "social-ui-section-owner",
      email: "social-ui-section@example.invalid",
      contraseña: "LOGIN_DISABLED",
      ciudad: "Tunja",
      departamento: "Boyacá",
      genero: "otro",
      fechaNacimiento: new Date("1990-01-01"),
      preferencias: [],
      perfilCompleto: false,
      role: "negocio",
    },
  });
  const business = await db.negocio.upsert({
    where: { id: "social-ui-section-shop" },
    update: {},
    create: {
      id: "social-ui-section-shop",
      slug: "social-ui-section-shop",
      usuarioId: user.id,
      nombre: "Tienda de prueba de grupos y secciones",
      ciudad: "Tunja",
      departamento: "Boyacá",
      imagenes: [],
      categorias: { create: { categoryId: category.id } },
      secciones: { create: { sectionId: section.id } },
    },
  });
  const parent = await db.catalogGroup.upsert({
    where: {
      negocioId_slug: { negocioId: business.id, slug: "coleccion-prueba" },
    },
    update: {},
    create: {
      id: "social-ui-parent",
      negocioId: business.id,
      nombre: "Colección de prueba",
      slug: "coleccion-prueba",
    },
  });
  const child = await db.catalogGroup.upsert({
    where: {
      negocioId_slug: { negocioId: business.id, slug: "subgrupo-prueba" },
    },
    update: {},
    create: {
      id: "social-ui-child",
      negocioId: business.id,
      parentId: parent.id,
      nombre: "Selección de prueba",
      slug: "subgrupo-prueba",
    },
  });
  for (let i = 0; i < 2; i++) {
    const id = `social-ui-section-product-${i}`;
    await db.product.upsert({
      where: { id },
      update: {},
      create: {
        id,
        slug: id,
        nombre: i ? "Producto fuera de sección" : "Producto en sección",
        descripcion: "Producto sintético de revisión local",
        precio: 10000,
        negocioId: business.id,
        categoryId: category.id,
        tags: [],
        componentes: [],
        imagenes: { create: { url: "/imgs/placeholder_productos.png" } },
        ...(i === 0
          ? {
              secciones: { create: { sectionId: section.id } },
              catalogGroupProducts: { create: { catalogGroupId: child.id } },
            }
          : {}),
      },
    });
  }
  console.log(
    JSON.stringify({
      slug: business.slug,
      section: section.slug,
      sectionName: section.nombre,
      parent: parent.slug,
      child: child.slug,
    }),
  );
}
main().finally(() => db.$disconnect());
