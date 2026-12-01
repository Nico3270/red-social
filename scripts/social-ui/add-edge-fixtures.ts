import { PrismaClient } from "@prisma/client";
const url = new URL(process.env.DATABASE_URL!);
if (
  url.hostname !== "127.0.0.1" ||
  url.port !== "5542" ||
  url.pathname !== "/myckeo_social_ui"
)
  throw new Error("Isolated social UI database only");
const db = new PrismaClient();
async function main() {
  const category = await db.category.findFirstOrThrow({
    where: { slug: "servicios" },
  });
  for (const kind of ["empty", "professional"] as const) {
    const id = `social-ui-${kind}`;
    const user = await db.usuario.upsert({
      where: { id: id + "-owner" },
      update: {},
      create: {
        id: id + "-owner",
        nombre: "Prueba local",
        apellido: kind,
        username: id,
        email: id + "@example.invalid",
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
    await db.negocio.upsert({
      where: { id },
      update: {},
      create: {
        id,
        usuarioId: user.id,
        nombre:
          kind === "empty"
            ? "Negocio de prueba sin contenido"
            : "Profesional de prueba con un servicio",
        slug: id,
        ciudad: "Tunja",
        departamento: "Boyacá",
        tipo: kind === "empty" ? "NEGOCIO" : "PROFESIONAL",
        imagenes: [],
        categorias: { create: { categoryId: category.id } },
      },
    });
    if (kind === "professional")
      await db.servicio.upsert({
        where: { slug: "social-ui-single-service" },
        update: {},
        create: {
          slug: "social-ui-single-service",
          titulo: "Consulta de prueba local",
          descripcion: ["Servicio sintético; no se pueden hacer citas reales."],
          tags: [],
          negocioId: id,
        },
      });
  }
  // UNLISTED profiles are accessible directly but do not alter discovery datasets.
  const products = await db.product.findMany({
    where: { negocioId: "social-ui-business-0" },
    select: {
      id: true,
      catalogGroupProducts: { select: { catalogGroupId: true } },
      variantes: { select: { id: true } },
    },
    orderBy: { id: "asc" },
  });
  const groups = await db.catalogGroup.count({
    where: { negocioId: "social-ui-business-0" },
  });
  console.log(
    JSON.stringify(
      {
        fixture: "social-ui-business-0",
        products: products.length,
        groups,
        ungrouped: products.filter((p) => !p.catalogGroupProducts.length)
          .length,
        variants: products.reduce((sum, p) => sum + p.variantes.length, 0),
        ids: products.map((p) => p.id),
      },
      null,
      2,
    ),
  );
}
main().finally(() => db.$disconnect());
