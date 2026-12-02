const { PrismaClient } = require("@prisma/client");
const fs = require("node:fs/promises");
const crypto = require("node:crypto");
const prisma = new PrismaClient();
(async () => {
  if (
    process.env.DATABASE_URL !==
    "postgresql://product_review:local_review_only@127.0.0.1:5545/myckeo_product_combined"
  )
    throw Error("Own review DB only");
  const products = await prisma.product.findMany({
    orderBy: { id: "asc" },
    select: {
      id: true,
      slug: true,
      precio: true,
      stock: true,
      stockIlimitado: true,
      usaVariantes: true,
      variantes: {
        orderBy: { id: "asc" },
        select: { id: true, precio: true, stock: true, isActive: true },
      },
    },
  });
  const reviews = await prisma.publicacion.findMany({
    orderBy: { id: "asc" },
    select: {
      id: true,
      tipo: true,
      calificacion: true,
      createdAt: true,
      descripcion: true,
      productosEnPublicacion: { select: { productoId: true, esResena: true } },
    },
  });
  const counts = {
    users: await prisma.usuario.count(),
    products: products.length,
    publications: reviews.length,
    orders: await prisma.order.count(),
    follows: await prisma.follow.count(),
    reservations: await prisma.reservation.count(),
  };
  const digest = crypto
    .createHash("sha256")
    .update(JSON.stringify({ products, reviews, counts }))
    .digest("hex");
  const file =
    process.argv[2] ||
    "/tmp/myckeo-product-combined-evidence/fixtures-before.json";
  await fs.mkdir("/tmp/myckeo-product-combined-evidence", { recursive: true });
  await fs.writeFile(
    file,
    JSON.stringify({ products, reviews, counts, digest }, null, 2),
  );
  console.log(JSON.stringify({ counts, digest }));
})().finally(() => prisma.$disconnect());
