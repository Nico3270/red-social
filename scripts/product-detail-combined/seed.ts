import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";
import { initialData } from "../../src/seed/seed";
const prisma = new PrismaClient();
async function supplement() {
  for (const kind of ["reviews-order", "reviews-unrated", "price-long"]) {
    await prisma.product.upsert({
      where: { id: `product-review-${kind}` },
      update: {},
      create: {
        id: `product-review-${kind}`,
        slug: `product-review-${kind}`,
        negocioId: "product-review-business",
        categoryId: "1",
        nombre: `Artículo de ensayo · ${kind}`,
        precio: kind === "price-long" ? 123456789 : 24000,
        descripcion:
          "Artículo sintético para comprobar reseñas y composición, sin datos comerciales.",
        stockIlimitado: true,
        status: "disponible",
        prioridad: -100,
        tags: [],
        componentes: [],
        imagenes: { create: { url: "/product-detail-review/1.png" } },
      },
    });
  }
  for (const [id, slug, rating, date, description] of [
    [
      "c333333333333333333333333",
      "reviews-order",
      5,
      "2026-01-01T12:00:00Z",
      "Reseña sintética antigua de calificación alta",
    ],
    [
      "c444444444444444444444444",
      "reviews-order",
      1,
      "2026-11-30T12:00:00Z",
      "Reseña sintética reciente de calificación baja",
    ],
    [
      "c555555555555555555555555",
      "reviews-order",
      null,
      "2026-12-01T12:00:00Z",
      "Reseña sintética sin calificación",
    ],
    [
      "c666666666666666666666666",
      "reviews-unrated",
      null,
      "2026-12-01T12:00:00Z",
      "Existe esta reseña sintética sin calificación",
    ],
  ] as const) {
    await prisma.publicacion.upsert({
      where: { id },
      update: {},
      create: {
        id,
        usuarioId: "product-review-user",
        negocioId: "product-review-business",
        tipo: "TESTIMONIO",
        visibilidad: "PUBLICA",
        calificacion: rating,
        createdAt: new Date(date),
        descripcion: description,
        productosEnPublicacion: {
          create: { productoId: `product-review-${slug}`, esResena: true },
        },
      },
    });
  }

  await prisma.publicacion.upsert({
    where: { id: "c222222222222222222222222" },
    update: {},
    create: {
      id: "c222222222222222222222222",
      usuarioId: "product-review-user",
      negocioId: "product-review-business",
      tipo: "CARRUSEL_IMAGENES",
      visibilidad: "PUBLICA",
      titulo: "Publicación sintética para revisión",
      descripcion:
        "Este contenido de ensayo demuestra la conexión con publicaciones públicas del negocio. No representa actividad real de NovaThread.",
      createdAt: new Date("2026-12-01T12:00:00Z"),
    },
  });

  await prisma.publicacion.upsert({
    where: { id: "c111111111111111111111111" },
    update: {},
    create: {
      id: "c111111111111111111111111",
      usuarioId: "product-review-user",
      negocioId: "product-review-business",
      tipo: "TESTIMONIO",
      visibilidad: "PUBLICA",
      descripcion:
        "Reseña sintética para comprobar filtros y errores; no es una opinión real.",
      calificacion: 4,
      productosEnPublicacion: {
        create: { productoId: "product-review-multi", esResena: true },
      },
    },
  });
  const food = initialData.categorias.find((c) => c.slug === "comida")!;
  await prisma.category.upsert({
    where: { id: food.id },
    update: {},
    create: food,
  });
  await prisma.product.upsert({
    where: { id: "product-review-food" },
    update: {},
    create: {
      id: "product-review-food",
      slug: "product-review-food",
      negocioId: "product-review-business",
      categoryId: food.id,
      nombre: "Plato del día · ensayo local",
      descripcion: "Descripción breve de comida sintética para revisión.",
      precio: 18000,
      status: "disponible",
      stockIlimitado: true,
      tags: [],
      componentes: ["Ingrediente de ensayo"],
      imagenes: { create: { url: "/imgs/placeholder_productos.png" } },
    },
  });
  await prisma.product.upsert({
    where: { id: "product-review-all-sold" },
    update: {},
    create: {
      id: "product-review-all-sold",
      slug: "product-review-all-sold",
      negocioId: "product-review-business",
      categoryId: "1",
      nombre: "Opciones agotadas · ensayo local",
      descripcion: "Producto de ensayo con todas las variantes agotadas.",
      precio: 20000,
      status: "disponible",
      stockIlimitado: false,
      stock: 0,
      usaVariantes: true,
      tags: [],
      componentes: [],
      variantes: {
        create: [
          {
            id: "product-review-all-sold-0",
            nombre: "Opción A",
            precio: 20000,
            stockIlimitado: false,
            stock: 0,
            isActive: true,
          },
          {
            id: "product-review-all-sold-1",
            nombre: "Opción B",
            precio: 21000,
            stockIlimitado: false,
            stock: 0,
            isActive: true,
          },
        ],
      },
    },
  });
}
async function main() {
  if (
    process.env.DATABASE_URL !==
    "postgresql://product_review:local_review_only@127.0.0.1:5545/myckeo_product_combined"
  )
    throw new Error("Review seed target mismatch");
  const identity = await prisma.$queryRaw<
    Array<{ name: string; marker: string }>
  >`SELECT current_database() AS name, shobj_description(oid, 'pg_database') AS marker FROM pg_database WHERE datname=current_database()`;
  if (
    identity[0]?.name !== "myckeo_product_combined" ||
    identity[0]?.marker !== "myckeo-product-detail-combined-20261201"
  )
    throw new Error("Review seed identity mismatch");
  if (process.argv.includes("--supplement")) {
    await supplement();
    return;
  }
  if (await prisma.usuario.count())
    throw new Error("Review seed requires an empty disposable schema");
  const reference = JSON.parse(
    readFileSync("scripts/product-detail/reference.json", "utf8"),
  );
  const category = initialData.categorias.find((c) => c.slug === "moda")!;
  const section = initialData.secciones.find((s) => s.id === "s1")!;
  await prisma.category.create({ data: category });
  await prisma.section.create({
    data: {
      id: section.id,
      nombre: section.nombre,
      slug: section.slug,
      iconName: section.iconName,
      categoryId: category.id,
      order: section.order,
      isActive: section.isActive,
    },
  });
  await prisma.usuario.create({
    data: {
      id: "product-review-user",
      nombre: "Revisión",
      apellido: "local",
      username: "product_review",
      email: "product-review@example.invalid",
      contraseña: "!disabled-review-login",
      ciudad: "Tunja",
      departamento: "Boyacá",
      genero: "otro",
      fechaNacimiento: new Date("1990-01-01"),
      role: "negocio",
      perfilCompleto: true,
      isPlaceholder: false,
    },
  });
  await prisma.negocio.create({
    data: {
      id: "product-review-business",
      usuarioId: "product-review-user",
      nombre: "NovaThread · revisión local",
      slug: "product-review-local",
      descripcion:
        "Negocio sintético para revisión local. Fotos y texto de ZenShorts tomados de su ficha pública; inventario y contactos de ensayo.",
      ciudad: "Tunja",
      departamento: "Boyacá",
      estado: "activo",
      isTestData: false,
      telefonoContacto: "12025550123",
      imagenes: ["/imgs/placeholder_productos.png"],
      fotoPerfil: "/imgs/placeholder_productos.png",
      fotoPortada: "/imgs/placeholder_productos.png",
      categorias: { create: { categoryId: category.id } },
      secciones: { create: { sectionId: section.id } },
    },
  });
  const root = await prisma.catalogGroup.create({
    data: {
      id: "product-review-root",
      negocioId: "product-review-business",
      nombre: "Colección local",
      slug: "coleccion-local",
    },
  });
  const group = await prisma.catalogGroup.create({
    data: {
      id: "product-review-group",
      negocioId: "product-review-business",
      parentId: root.id,
      nombre: "Shorts",
      slug: "shorts",
    },
  });
  for (const [index, kind] of [
    "reference",
    "multi",
    "single",
    "sold",
    "broken",
    "empty",
  ].entries()) {
    const isReference = kind === "reference";
    const variants = kind === "multi" || kind === "single";
    const product = await prisma.product.create({
      data: {
        id: `product-review-${kind}`,
        slug: isReference ? "zenshorts-review-local" : `product-review-${kind}`,
        negocioId: "product-review-business",
        categoryId: category.id,
        nombre: isReference ? reference.nombre : `Artículo de ensayo · ${kind}`,
        precio: isReference ? reference.precio : 24000,
        descripcion: isReference
          ? reference.descripcion
          : "Descripción real de la fixture sintética. Conservamos el texto completo para probar su expansión sin añadir promesas comerciales. Este artículo existe únicamente en la base local desechable de revisión.",
        descripcionCorta: isReference
          ? reference.descripcionCorta
          : kind === "single"
            ? "Artículo con una única opción."
            : null,
        status: "disponible",
        prioridad: 100 - index,
        stockIlimitado: false,
        stock: kind === "sold" ? 0 : 12,
        usaVariantes: variants,
        tags: ["revisión local"],
        componentes: isReference
          ? reference.componentes
          : ["Atributo sintético de revisión"],
        atributos: {
          create: [{ nombre: "Origen", valor: "Fixture local", orden: 0 }],
        },
        imagenes:
          kind === "empty"
            ? undefined
            : {
                create: (isReference
                  ? [1, 2, 3]
                  : kind === "broken"
                    ? [0]
                    : [1]
                ).map((n) => ({
                  url:
                    n === 0
                      ? "/product-detail-review/missing.png"
                      : `/product-detail-review/${n}.png`,
                })),
              },
        secciones: { create: { sectionId: section.id } },
      },
    });
    await prisma.catalogGroupProduct.create({
      data: { catalogGroupId: group.id, productId: product.id, order: index },
    });
    if (variants)
      for (const [n, label] of (kind === "multi"
        ? ["S", "M", "Agotada"]
        : ["Única"]
      ).entries()) {
        await prisma.productVariant.create({
          data: {
            id: `product-review-${kind}-${n}`,
            productId: product.id,
            nombre: label,
            precio: n === 0 ? 25000 : n === 1 ? 31000 : 35000,
            stockIlimitado: false,
            stock: n === 2 ? 0 : 4,
            isActive: true,
            orden: n,
            options: { create: { nombre: "Talla", valor: label, orden: 0 } },
          },
        });
      }
  }
  await supplement();
  console.log(
    "Product review fixtures created; synthetic identities, local cart only.",
  );
}
main().finally(() => prisma.$disconnect());
