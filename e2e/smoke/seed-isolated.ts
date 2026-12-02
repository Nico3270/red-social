import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  fingerprintSmokeDatabase,
  verifySmokeFixtureState,
} from "../../scripts/smoke-fixture-state.mjs";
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
  const identity = await assertSmokeDatabaseIdentity(prisma);
  const statePath = path.join(
    process.cwd(),
    "e2e/smoke/.generated/bootstrap-state.json",
  );
  let recorded;
  try {
    recorded = JSON.parse(await readFile(statePath, "utf8"));
  } catch {
    recorded = null;
  }
  // First creation is atomic. Reuse is read-only and requires an exact prior snapshot.
  const result = await prisma.$transaction(
    async (tx) => {
      const current = await fingerprintSmokeDatabase(tx);
      if (Object.values(current.counts).some((count) => count > 0)) {
        verifySmokeFixtureState(recorded, identity, current);
        return { created: false, ...current };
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
            row.id ===
            (restaurant ? "s8" : mode === "traditional" ? "s1" : "s4"),
        )!;
        const category = await tx.category.upsert({
          where: { id: categoryData.id },
          update: {},
          create: categoryData,
        });
        const section = await tx.section.create({
          data: {
            id: sectionData.id,
            nombre: sectionData.nombre,
            slug: sectionData.slug,
            iconName: sectionData.iconName,
            order: sectionData.order,
            isActive: sectionData.isActive,
            categoryId: category.id,
          },
        });
        // A distinct restaurant section makes losing the filter observable.
        const otherSectionData = initialData.secciones.find(
          (row) => row.id === "s12",
        )!;
        const otherSection = restaurant
          ? await tx.section.create({
              data: {
                id: otherSectionData.id,
                nombre: otherSectionData.nombre,
                slug: otherSectionData.slug,
                iconName: otherSectionData.iconName,
                order: otherSectionData.order,
                isActive: otherSectionData.isActive,
                categoryId: category.id,
              },
            })
          : null;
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
            secciones: {
              create: [section, ...(otherSection ? [otherSection] : [])].map(
                (row) => ({ sectionId: row.id }),
              ),
            },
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
              secciones: {
                create: {
                  id: `smoke-product-section-${mode}-${index}`,
                  sectionId:
                    restaurant && index === 1 ? otherSection!.id : section.id,
                },
              },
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
                          create: {
                            id: "smoke-variant-option-restaurant",
                            nombre: "Tamaño",
                            valor: "Mediano",
                          },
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
                id: `smoke-group-product-${mode}-${index}`,
                catalogGroupId: groupId,
                productId: product.id,
                order: 0,
                isFeatured: true,
              },
            });
        }
      }
      return { created: true, ...(await fingerprintSmokeDatabase(tx)) };
    },
    { isolationLevel: "Serializable", timeout: 15_000 },
  );
  if (result.created) {
    await mkdir(path.dirname(statePath), { recursive: true });
    const temporary = `${statePath}.${process.pid}.tmp`;
    await writeFile(
      temporary,
      JSON.stringify(
        {
          version: 1,
          database: identity.name,
          marker: identity.marker,
          digest: result.digest,
          contentDigest: result.contentDigest,
          counts: result.counts,
        },
        null,
        2,
      ) + "\n",
    );
    await rename(temporary, statePath);
  }
  console.log(
    `[smoke-fixtures] ${result.created ? "created" : "reused"}; rows verified; fingerprint=${result.digest}`,
  );
}
