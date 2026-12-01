// Only extend the disposable copy used for visual checks; never production/CI.
const { PrismaClient } = require("@prisma/client");
const u = new URL(process.env.DATABASE_URL);
if (
  u.hostname !== "127.0.0.1" ||
  u.port !== "5543" ||
  u.pathname !== "/myckeo_social_ui_final"
)
  throw Error("Isolated visual database only");
const db = new PrismaClient();
(async () => {
  const empty = await db.negocio.findUniqueOrThrow({
    where: { slug: "social-ui-empty" },
  });
  const { id, usuarioId, slug, nombre, createdAt, updatedAt, ...copy } = empty;
  // A second profile for the same synthetic owner is prevented by the schema.
  const owner = await db.usuario.findUniqueOrThrow({
    where: { id: usuarioId },
  });
  const {
    id: oid,
    email,
    username,
    createdAt: oc,
    updatedAt: ou,
    ...userCopy
  } = owner;
  await db.usuario.upsert({
    where: { id: "social-final-social-only-owner" },
    update: {},
    create: {
      ...userCopy,
      id: "social-final-social-only-owner",
      email: "social-final-social-only@example.invalid",
      username: "social-final-social-only",
    },
  });
  await db.negocio.upsert({
    where: { id: "social-final-social-only" },
    update: {},
    create: {
      ...copy,
      id: "social-final-social-only",
      usuarioId: "social-final-social-only-owner",
      slug: "social-ui-social-only",
      nombre: "Prueba local · solo publicación",
    },
  });
  const original = await db.publicacion.findFirstOrThrow({
    where: { negocioId: "social-ui-business-0" },
  });
  const {
    id: pid,
    negocioId,
    usuarioId: pubUser,
    createdAt: pc,
    updatedAt: pu,
    ...pubCopy
  } = original;
  await db.publicacion.upsert({
    where: { id: "social-final-social-only-post" },
    update: {},
    create: {
      ...pubCopy,
      id: "social-final-social-only-post",
      usuarioId: "social-final-social-only-owner",
      negocioId: "social-final-social-only",
    },
  });
  console.log(
    "UNLISTED social-only fixture: one copied synthetic text publication, zero offer; no feed ranking changes.",
  );
})()
  .finally(() => db.$disconnect())
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
