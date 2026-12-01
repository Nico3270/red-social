import { PrismaClient } from "@prisma/client";
import { initialData } from "../../src/seed/seed";
import { assertSmokeDatabaseIdentity } from "../../scripts/smoke-database-safety.mjs";

// Reserved fictional NANP range. Links are inspected only; no messages are sent.
const phone = "12025550123";
const image = "/imgs/placeholder_productos.png";
export const smokeSlugs = {
  traditional: "smoke-traditional",
  restaurant: "smoke-restaurant",
  catalog: "smoke-catalog-groups-no-restaurante",
};

export async function seedIsolatedSmoke(prisma: PrismaClient) {
  await assertSmokeDatabaseIdentity(prisma);
  // Atomic, create-only and deliberately not reusable with pre-existing business data.
  await prisma.$transaction(async (tx) => {
    if (
      (await tx.usuario.count()) ||
      (await tx.negocio.count()) ||
      (await tx.category.count())
    ) {
      throw new Error(
        "SMOKE_DATABASE_NOT_EMPTY: recreate the disposable container before seeding.",
      );
    }
    for (const [mode, slug] of Object.entries(smokeSlugs)) {
      const restaurant = mode === "restaurant";
      // The public filter and deep-link resolver use this checked-in taxonomy by ID.
      // Import taxonomy only, never execute the application seed scripts.
      const categoryData = initialData.categorias.find(
        (row) => row.slug === (restaurant ? "comida" : "moda"),
      )!;
      const sectionData = initialData.secciones.find(
        (row) =>
          row.id === (restaurant ? "s8" : mode === "traditional" ? "s1" : "s4"),
      )!;
      const category = await tx.category.upsert({
        where: { id: categoryData.id },
        update: {},
        create: categoryData,
      });
      const {
        categorySlug: _categorySlug,
        href: _href,
        ...sectionFields
      } = sectionData;
      const section = await tx.section.create({
        data: { ...sectionFields, categoryId: category.id },
      });
      const user = await tx.usuario.create({
        data: {
          id: `smoke-user-${mode}`,
          nombre: "Smoke",
          apellido: mode,
          username: `smoke_${mode}`,
          email: `smoke.${mode}@example.invalid`,
          contraseña: "!disabled-smoke-login",
          ciudad: "Ciudad sintética",
          departamento: "Departamento sintético",
          genero: "otro",
          fechaNacimiento: new Date("1990-01-01T00:00:00Z"),
          role: "negocio",
          preferencias: [],
          perfilCompleto: true,
          isPlaceholder: false,
        },
      });
      const business = await tx.negocio.create({
        data: {
          id: `smoke-business-${mode}`,
          usuarioId: user.id,
          slug,
          nombre: `Negocio de ensayo ${mode}`,
          descripcion: "Catálogo sintético para CI aislada",
          ciudad: "Ciudad sintética",
          departamento: "Departamento sintético",
          // Public visibility excludes isTestData rows; isolation is enforced at database level.
          telefonoContacto: phone,
          estado: "activo",
          isTestData: false,
          imagenes: [image],
          fotoPerfil: image,
          fotoPortada: image,
          categorias: { create: { categoryId: category.id } },
          secciones: { create: { sectionId: section.id } },
        },
      });
      let rootId: string | undefined;
      let primaryId: string | undefined;
      let secondaryId: string | undefined;
      if (mode !== "traditional") {
        const root = await tx.catalogGroup.create({
          data: {
            id: `smoke-root-${mode}`,
            negocioId: business.id,
            nombre: restaurant ? "Menú" : "Colecciones",
            slug: "colecciones",
            order: 0,
          },
        });
        rootId = root.id;
        for (const [index, name] of (restaurant
          ? ["Platos", "Bebidas"]
          : ["Temporada actual", "Accesorios destacados"]
        ).entries()) {
          const group = await tx.catalogGroup.create({
            data: {
              id: `smoke-group-${mode}-${index}`,
              negocioId: business.id,
              parentId: rootId,
              nombre: name,
              slug: index === 0 ? "principal" : "secundario",
              order: index,
            },
          });
          if (index === 0) primaryId = group.id;
          else secondaryId = group.id;
        }
      }
      for (let index = 0; index < (mode === "traditional" ? 1 : 3); index++) {
        const variants = restaurant && index === 0;
        const product = await tx.product.create({
          data: {
            id: `smoke-product-${mode}-${index}`,
            negocioId: business.id,
            categoryId: category.id,
            slug: `smoke-product-${mode}-${index}`,
            nombre: `Producto Smoke ${mode} ${index}`,
            descripcion:
              "Producto sintético disponible para navegación y carrito local.",
            descripcionCorta: "Producto de prueba",
            precio: 12000 + index * 1000,
            prioridad: 100 - index,
            status: "disponible",
            tags: ["smoke"],
            componentes: ["Componente sintético"],
            stock: 12,
            stockIlimitado: false,
            usaVariantes: variants,
            imagenes: {
              create: { id: `smoke-image-${mode}-${index}`, url: image },
            },
            secciones: { create: { sectionId: section.id } },
            ...(variants
              ? {
                  variantes: {
                    create: {
                      id: "smoke-variant-restaurant",
                      nombre: "Mediano",
                      precio: 12500,
                      stock: 10,
                      stockIlimitado: false,
                      isActive: true,
                      options: {
                        create: { nombre: "Tamaño", valor: "Mediano" },
                      },
                    },
                  },
                }
              : {}),
          },
        });
        const groupId =
          index === 0 ? primaryId : index === 1 ? secondaryId : undefined;
        if (groupId)
          await tx.catalogGroupProduct.create({
            data: {
              catalogGroupId: groupId,
              productId: product.id,
              order: 0,
              isFeatured: true,
            },
          });
      }
    }
  });
}
