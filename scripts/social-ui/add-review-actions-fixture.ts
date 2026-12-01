import { PrismaClient } from "@prisma/client";
const target = new URL(process.env.DATABASE_URL!);
if (
  target.hostname !== "127.0.0.1" ||
  target.port !== "5542" ||
  target.pathname !== "/myckeo_social_ui"
)
  throw new Error("Isolated social UI database only");
const db = new PrismaClient();
async function main() {
  const base = await db.negocio.findUniqueOrThrow({
    where: { slug: "social-ui-0" },
    select: { fotoPerfil: true, fotoPortada: true },
  });
  const user = await db.usuario.upsert({
    where: { id: "social-ui-actions-owner" },
    update: {},
    create: {
      id: "social-ui-actions-owner",
      nombre: "Prueba local",
      apellido: "Acciones",
      username: "social-ui-actions-owner",
      email: "social-ui-actions@example.invalid",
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
    where: { id: "social-ui-actions" },
    update: {},
    create: {
      id: "social-ui-actions",
      slug: "social-ui-actions",
      usuarioId: user.id,
      nombre: "Negocio de prueba · acciones disponibles",
      descripcion:
        "Fixture local para revisar controles. No representa un negocio real.",
      ciudad: "Tunja",
      departamento: "Boyacá",
      direccion: "Dirección de prueba",
      urlGoogleMaps: "https://maps.google.com/?q=Tunja",
      telefonoContacto: "570000000000",
      imagenes: [],
      ...base,
      categorias: { create: { categoryId: "2" } },
    },
  });
  await db.businessAvailability.upsert({
    where: { negocioId: business.id },
    update: {},
    create: {
      negocioId: business.id,
      diasAtencion: ["Lunes"],
      intervaloMinutos: 60,
      capacidadPorIntervalo: 1,
    },
  });
  await db.encuesta.upsert({
    where: { id: "social-ui-actions-survey" },
    update: {},
    create: {
      id: "social-ui-actions-survey",
      negocioId: business.id,
      titulo: "Encuesta de prueba local",
    },
  });
  await db.product.upsert({
    where: { id: "social-ui-actions-product" },
    update: {},
    create: {
      id: "social-ui-actions-product",
      slug: "social-ui-actions-product",
      nombre: "Producto de prueba · favoritos",
      descripcion: "Contenido sintético para revisión de favoritos.",
      precio: 10000,
      negocioId: business.id,
      categoryId: "2",
      tags: [],
      componentes: [],
      imagenes: { create: { url: "/imgs/placeholder_productos.png" } },
    },
  });
  console.log(
    "UNLISTED fixture social-ui-actions ready; no survey responses or reservations created.",
  );
}
main().finally(() => db.$disconnect());
