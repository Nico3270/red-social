// Explicitly synthetic data. Never point this script at a shared or production DB.
import { PrismaClient } from "@prisma/client";
import { initialData } from "../../src/seed/seed";
const url = new URL(process.env.DATABASE_URL!);
if (
  url.hostname !== "127.0.0.1" ||
  url.port !== "5542" ||
  url.pathname !== "/myckeo_social_ui"
)
  throw new Error("Only the isolated social UI database is allowed");
const db = new PrismaClient();
async function main() {
  for (const c of initialData.categorias)
    await db.category.upsert({
      where: { id: c.id },
      update: {},
      create: {
        id: c.id,
        nombre: c.nombre,
        slug: c.slug,
        iconName: c.iconName,
        isActive: c.isActive,
      },
    });
  const category = await db.category.findFirstOrThrow({
    where: { slug: "comida" },
  });
  for (const [index, city, department, categorySlug] of [
    [0, "Tunja", "Boyacá", "comida"],
    [1, "Duitama", "Boyacá", "moda"],
    [2, "Bogotá", "Bogotá D.C.", "servicios"],
  ] as const) {
    const id = `social-ui-business-${index}`;
    const cat = await db.category.findFirstOrThrow({
      where: { slug: categorySlug },
    });
    const user = await db.usuario.upsert({
      where: { id: `social-ui-owner-${index}` },
      update: {},
      create: {
        id: `social-ui-owner-${index}`,
        nombre: "Prueba local",
        apellido: "Social UI",
        username: `social-ui-${index}`,
        email: `social-ui-${index}@example.invalid`,
        contraseña: "LOGIN_DISABLED",
        ciudad: city,
        departamento: department,
        genero: "otro",
        fechaNacimiento: new Date("1990-01-01"),
        preferencias: [],
        perfilCompleto: true,
        role: "negocio",
      },
    });
    await db.negocio.upsert({
      where: { id },
      update: {},
      create: {
        id,
        usuarioId: user.id,
        nombre:
          index === 0
            ? "Restaurante de prueba · Social UI"
            : index === 1
              ? "Tienda de prueba con nombre largo · Colecciones y accesorios locales"
              : "Profesional de prueba · Social UI",
        slug: `social-ui-${index}`,
        ciudad: city,
        departamento: department,
        tipo: index === 2 ? "PROFESIONAL" : "NEGOCIO",
        descripcion:
          "Contenido sintético para revisar la interfaz local. No es un negocio real.",
        direccion: "Dirección de prueba",
        urlGoogleMaps: "https://maps.google.com/?q=Tunja",
        imagenes: [],
        fotoPerfil: "/imgs/placeholder-negocio-2.png",
        fotoPortada: "/imgs/placeholder_productos.png",
        categorias: { create: { categoryId: cat.id } },
        telefonoContacto: "570000000000",
      },
    });
    for (let p = 0; p < (index === 0 ? 19 : 3); p++) {
      const productId = `social-ui-product-${index}-${String(p).padStart(2, "0")}`;
      await db.product.upsert({
        where: { id: productId },
        update: {},
        create: {
          id: productId,
          nombre: `${index === 0 ? "Plato" : "Opción"} de prueba ${p + 1}`,
          slug: productId,
          descripcion:
            "Descripción del producto sintético para evaluar lectura, precios y navegación.",
          descripcionCorta: "Producto de prueba local",
          precio: 8000 + p * 1500,
          negocioId: id,
          categoryId: cat.id,
          tags: [],
          componentes: [],
          usaVariantes: p === 0,
          imagenes: { create: { url: "/imgs/placeholder_productos.png" } },
          ...(p === 0
            ? {
                variantes: {
                  create: [
                    { nombre: "Pequeño", precio: 8000, stockIlimitado: true },
                    { nombre: "Grande", precio: 15000, stockIlimitado: true },
                  ],
                },
              }
            : {}),
        },
      });
      if (index === 0 && p < 13) {
        const g = p % 4;
        const group = await db.catalogGroup.upsert({
          where: { negocioId_slug: { negocioId: id, slug: `grupo-${g}` } },
          update: {},
          create: {
            id: `social-ui-group-${g}`,
            negocioId: id,
            nombre: ["Platos fuertes", "Bebidas", "Postres", "Entradas"][g],
            slug: `grupo-${g}`,
            order: g,
          },
        });
        await db.catalogGroupProduct.upsert({
          where: {
            catalogGroupId_productId: { catalogGroupId: group.id, productId },
          },
          update: {},
          create: { catalogGroupId: group.id, productId },
        });
      }
    }
    for (let p = 0; p < 2; p++)
      await db.publicacion.upsert({
        where: { id: `social-ui-publication-${index}-${p}` },
        update: {},
        create: {
          id: `social-ui-publication-${index}-${p}`,
          usuarioId: user.id,
          negocioId: id,
          tipo: "CARRUSEL_IMAGENES",
          titulo: `Publicación de prueba ${p + 1} · ${city}`,
          descripcion:
            "Esta publicación es sintética y sirve para comprobar la presencia social. No representa actividad real.",
          createdAt: new Date("2026-11-28T12:00:00Z"),
          multimedia: {
            create: { url: "/imgs/placeholder_productos.png", tipo: "IMAGEN" },
          },
        },
      });
    if (index === 2)
      await db.servicio.upsert({
        where: { slug: "social-ui-service" },
        update: {},
        create: {
          id: "social-ui-service",
          slug: "social-ui-service",
          negocioId: id,
          titulo: "Asesoría de prueba local",
          descripcion: ["Servicio sintético para revisión"],
          tags: [],
          precio: 50000,
        },
      });
  }
  console.log(
    "Isolated synthetic fixtures ready: restaurant 19 products / 4 groups / 6 ungrouped; 6 publications across 3 scopes.",
  );
}
main().finally(() => db.$disconnect());
