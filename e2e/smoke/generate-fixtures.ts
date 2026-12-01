import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  assertSmokeDatabaseEnvironment,
  assertSmokeDatabaseIdentity,
} from "../../scripts/smoke-database-safety.mjs";
import { seedIsolatedSmoke, smokeSlugs } from "./seed-isolated";
import appPrisma from "../../src/lib/prisma";
import { PrismaClient } from "@prisma/client";
import { getGroupProductsPublic } from "../../src/actions/catalogGroups/getGroupProductsPublic";
import { getUngroupedProductsPublic } from "../../src/actions/catalogGroups/getUngroupedProductsPublic";
import { preloadProfileCatalogData } from "../../src/actions/catalogGroups/preloadProfileCatalog";
import {
  findGroupInTree,
  findRootGroupIdForGroupId,
  getFirstValidGroup,
} from "../../src/perfil/helpers/catalog-group-url";
assertSmokeDatabaseEnvironment();
const prisma = new PrismaClient({ log: [] });
const outputPath = path.join(
  process.cwd(),
  "e2e",
  "smoke",
  ".generated",
  "fixtures.json",
);
const invalidGroupSlug = "grupo-smoke-inexistente";

type CatalogGroupsProfileStatus = "existing" | "bootstrapped" | "missing";

interface ProductFixture {
  slug: string;
  name: string;
  hasWhatsApp: boolean;
  hasVariants: boolean;
  isOutOfStock: boolean;
}

interface TraditionalProfileFixture {
  slug: string;
  businessName: string;
  product: ProductFixture;
}

interface GroupTargetFixture {
  id: string;
  slug: string;
  name: string;
  rootName: string;
  sampleProduct: ProductFixture;
}

interface CatalogGroupsProfileFixture {
  slug: string;
  businessName: string;
  fixtureSource: Exclude<CatalogGroupsProfileStatus, "missing">;
  fallbackTarget: GroupTargetFixture;
  secondaryTarget: GroupTargetFixture;
  ungroupedSampleProduct?: ProductFixture | null;
}

interface SmokeFixturesFile {
  isolation: { runId: string; attempt: string };
  fixtureVersion: number;
  generatedAt: string;
  invalidGroupSlug: string;
  catalogGroupsProfileStatus: CatalogGroupsProfileStatus;
  catalogGroupsProfileReason?: string;
  traditionalProfile: TraditionalProfileFixture;
  catalogGroupsProfile: CatalogGroupsProfileFixture | null;
  restaurantProfile: CatalogGroupsProfileFixture;
}

function toProductFixture(product: {
  slug: string;
  nombre: string;
  telefonoContacto?: string | null;
  usaVariantes?: boolean;
  variantes?: Array<{
    isActive: boolean;
    stockIlimitado?: boolean | null;
    stock?: number | null;
  }>;
  stockIlimitado?: boolean | null;
  stock?: number | null;
}): ProductFixture {
  const activeVariants = (product.variantes ?? []).filter(
    (variant) => variant.isActive,
  );
  const hasVariants = Boolean(
    product.usaVariantes && activeVariants.length > 0,
  );
  const areAllVariantsOutOfStock =
    hasVariants &&
    activeVariants.every(
      (variant) =>
        variant.stockIlimitado === false &&
        typeof variant.stock === "number" &&
        variant.stock <= 0,
    );
  const simpleOutOfStock =
    !hasVariants &&
    product.stockIlimitado === false &&
    typeof product.stock === "number" &&
    product.stock <= 0;

  return {
    slug: product.slug,
    name: product.nombre,
    hasWhatsApp: Boolean(product.telefonoContacto?.replace(/\D/g, "")),
    hasVariants,
    isOutOfStock: hasVariants ? areAllVariantsOutOfStock : simpleOutOfStock,
  };
}

async function buildTraditionalProfileFixture(
  slug: string,
): Promise<TraditionalProfileFixture> {
  const negocio = await prisma.negocio.findUnique({
    where: { slug },
    select: {
      slug: true,
      nombre: true,
      telefonoContacto: true,
    },
  });

  if (!negocio?.slug) {
    throw new Error(`No se encontró el negocio tradicional ${slug}.`);
  }

  const product = await prisma.product.findFirst({
    where: {
      status: "disponible",
      negocio: {
        slug,
      },
    },
    select: {
      slug: true,
      nombre: true,
      usaVariantes: true,
      stockIlimitado: true,
      stock: true,
      variantes: {
        where: {
          isActive: true,
        },
        select: {
          isActive: true,
          stockIlimitado: true,
          stock: true,
        },
        orderBy: {
          orden: "asc",
        },
      },
    },
    orderBy: [{ prioridad: "desc" }, { slug: "asc" }],
  });

  if (!product) {
    throw new Error(
      `El negocio tradicional ${slug} no tiene productos disponibles para smoke tests.`,
    );
  }

  return {
    slug: negocio.slug,
    businessName: negocio.nombre || negocio.slug,
    product: toProductFixture({
      ...product,
      telefonoContacto: negocio.telefonoContacto,
    }),
  };
}

async function buildCatalogGroupsFixture(
  slug: string,
  fixtureSource: Exclude<CatalogGroupsProfileStatus, "missing"> = "existing",
): Promise<CatalogGroupsProfileFixture> {
  const negocio = await prisma.negocio.findUnique({
    where: { slug },
    select: {
      slug: true,
      nombre: true,
    },
  });

  if (!negocio?.slug) {
    throw new Error(`No se encontró el negocio con CatalogGroups ${slug}.`);
  }

  const preload = await preloadProfileCatalogData(slug);
  const tree = preload.catalogGroupsTree ?? [];
  const targetGroupId = preload.initialGroupId || getFirstValidGroup(tree);

  if (!preload.hasCatalogGroups || !targetGroupId) {
    throw new Error(
      `El negocio ${slug} no tiene un grupo público válido para smoke tests.`,
    );
  }

  const targetGroup = findGroupInTree(targetGroupId, tree);
  if (!targetGroup) {
    throw new Error(
      `No se pudo resolver el grupo inicial ${targetGroupId} para ${slug}.`,
    );
  }

  const rootGroupId =
    findRootGroupIdForGroupId(targetGroupId, tree) || targetGroupId;
  const rootGroup = findGroupInTree(rootGroupId, tree) || targetGroup;

  const initialProducts = preload.initialGroupProducts?.length
    ? preload.initialGroupProducts
    : undefined;

  const groupProducts = initialProducts
    ? initialProducts
    : (await getGroupProductsPublic(targetGroupId, slug)).products?.map(
        (row) => ({
          slug: row.product.slug,
          nombre: row.product.nombre,
          telefonoContacto: row.product.negocio?.telefonoContacto,
          usaVariantes: row.product.usaVariantes,
          variantes: row.product.variantes,
          stockIlimitado: row.product.stockIlimitado,
          stock: row.product.stock,
        }),
      ) || [];

  const sampleProduct = groupProducts[0];
  if (!sampleProduct) {
    throw new Error(
      `El grupo inicial ${targetGroup.slug} de ${slug} no tiene productos visibles.`,
    );
  }

  const secondaryGroup = rootGroup.children.find(
    (group) => group.id !== targetGroup.id,
  );
  if (!secondaryGroup)
    throw new Error(
      "SMOKE_FIXTURES_INCOMPLETE: second navigable group required.",
    );
  const secondaryRows = await getGroupProductsPublic(secondaryGroup.id, slug);
  const secondaryProduct = secondaryRows.products?.[0]?.product;
  if (!secondaryRows.ok || !secondaryProduct)
    throw new Error(
      "SMOKE_FIXTURES_INCOMPLETE: second group requires a visible product.",
    );

  const ungroupedProducts = await getUngroupedProductsPublic(slug);
  const ungroupedSampleProduct =
    ungroupedProducts.ok && ungroupedProducts.products?.length
      ? toProductFixture(ungroupedProducts.products[0])
      : null;

  return {
    slug: negocio.slug,
    businessName: negocio.nombre || negocio.slug,
    fixtureSource,
    fallbackTarget: {
      id: targetGroup.id,
      slug: targetGroup.slug,
      name: targetGroup.nombre,
      rootName: rootGroup.nombre,
      sampleProduct: toProductFixture(sampleProduct),
    },
    secondaryTarget: {
      id: secondaryGroup.id,
      slug: secondaryGroup.slug,
      name: secondaryGroup.nombre,
      rootName: rootGroup.nombre,
      sampleProduct: toProductFixture({
        ...secondaryProduct,
        telefonoContacto: secondaryProduct.negocio?.telefonoContacto,
      }),
    },
    ungroupedSampleProduct,
  };
}

async function main(): Promise<void> {
  await assertSmokeDatabaseIdentity(prisma);
  if (process.env.SMOKE_BOOTSTRAP_FIXTURES !== "1") {
    throw new Error(
      "SMOKE_BOOTSTRAP_FIXTURES=1 is required for complete synthetic coverage.",
    );
  }
  await seedIsolatedSmoke(prisma);
  const traditionalSlug = smokeSlugs.traditional;
  const restaurantSlug = smokeSlugs.restaurant;
  const genericCatalogGroupsTarget = {
    slug: smokeSlugs.catalog,
    status: "bootstrapped" as const,
    reason:
      "Complete synthetic fixtures in an identity-verified ephemeral PostgreSQL 16 database.",
  };
  const restaurantPreload = await preloadProfileCatalogData(restaurantSlug);
  const genericPreload = await preloadProfileCatalogData(smokeSlugs.catalog);
  if (
    !restaurantPreload.isRestaurantMenuMode ||
    !genericPreload.hasCatalogGroups ||
    genericPreload.isRestaurantMenuMode
  ) {
    throw new Error("Synthetic profile classification failed.");
  }

  const fixtures: SmokeFixturesFile = {
    fixtureVersion: 4,
    isolation: {
      runId: process.env.SMOKE_RUN_ID!,
      attempt: process.env.SMOKE_RUN_ATTEMPT!,
    },
    generatedAt: new Date().toISOString(),
    invalidGroupSlug,
    catalogGroupsProfileStatus: genericCatalogGroupsTarget.status,
    catalogGroupsProfileReason: genericCatalogGroupsTarget.reason,
    traditionalProfile: await buildTraditionalProfileFixture(traditionalSlug),
    catalogGroupsProfile: genericCatalogGroupsTarget.slug
      ? await buildCatalogGroupsFixture(
          genericCatalogGroupsTarget.slug,
          genericCatalogGroupsTarget.status === "bootstrapped"
            ? "bootstrapped"
            : "existing",
        )
      : null,
    restaurantProfile: await buildCatalogGroupsFixture(
      restaurantSlug,
      "bootstrapped",
    ),
  };

  if (
    !fixtures.traditionalProfile.product.hasWhatsApp ||
    !fixtures.catalogGroupsProfile?.ungroupedSampleProduct ||
    !fixtures.restaurantProfile.ungroupedSampleProduct ||
    !fixtures.restaurantProfile.fallbackTarget.sampleProduct.hasVariants
  ) {
    throw new Error(
      "Incomplete synthetic coverage: contact, ungrouped products or variants missing.",
    );
  }
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(fixtures, null, 2)}\n`, "utf8");
  console.log(`Fixtures de smoke generadas en ${outputPath}`);
}

void main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "";
    const code =
      message.match(/^SMOKE_[A-Z_]+:/)?.[0] ?? "SMOKE_FIXTURES_FAILED:";
    console.error(
      `${code} isolated bootstrap failed; connection details suppressed.`,
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await Promise.all([prisma.$disconnect(), appPrisma.$disconnect()]);
  });
