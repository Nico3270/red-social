import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import {
  assertSmokeApplicationEnvironment,
  assertSmokeDatabaseEnvironment,
  assertSmokeDatabaseIdentity,
} from "../../scripts/smoke-database-safety.mjs";
import { smokeFixtures } from "./lib/fixtures";

export default async function preparePublicRoutes() {
  assertSmokeDatabaseEnvironment();
  const identity = await (async () => {
    const prisma = new PrismaClient({ log: [] });
    try {
      return await assertSmokeDatabaseIdentity(prisma);
    } finally {
      await prisma.$disconnect();
    }
  })();
  const { baseURL } = assertSmokeApplicationEnvironment();
  const {
    traditionalProfile: traditional,
    restaurantProfile: restaurant,
    catalogGroupsProfile: catalog,
  } = smokeFixtures;
  // Warm real local SSR routes before starting per-test timers. Never stub a route.
  const routes = [
    "/api/auth/session",
    `/perfil/${traditional.slug}`,
    `/perfil/${restaurant.slug}?tab=productos&group=${restaurant.fallbackTarget.slug}`,
    `/perfil/${catalog.slug}?tab=productos&group=${catalog.fallbackTarget.slug}`,
    `/producto/${traditional.product.slug}`,
    `/producto/${restaurant.fallbackTarget.sampleProduct.slug}`,
    `/producto/${catalog.secondaryTarget.sampleProduct.slug}?from=profile-products&group=${catalog.secondaryTarget.slug}`,
    `/producto/${restaurant.secondaryTarget.sampleProduct.slug}?from=profile-products&group=${restaurant.secondaryTarget.slug}`,
  ];
  const deadline = Date.now() + 120_000;
  const checks: Array<{ route: string; status: number; durationMs: number }> =
    [];
  let ready = false;
  try {
    for (const route of routes) {
      const remaining = deadline - Date.now();
      if (remaining <= 0)
        throw new Error(
          "SMOKE_STARTUP_TIMEOUT: public routes did not become ready.",
        );
      const started = Date.now();
      const response = await fetch(baseURL + route, {
        redirect: "error",
        signal: AbortSignal.timeout(remaining),
      });
      await response.arrayBuffer();
      checks.push({
        route,
        status: response.status,
        durationMs: Date.now() - started,
      });
      if (response.status !== 200)
        throw new Error(
          `SMOKE_STARTUP_FAILED: local public route returned ${response.status}.`,
        );
    }
    ready = true;
    console.log(
      `[smoke-startup] ${checks.length} real public routes ready; test timeouts unchanged.`,
    );
  } finally {
    const directory = path.join(process.cwd(), "e2e/smoke/.generated");
    await mkdir(directory, { recursive: true });
    await writeFile(
      path.join(directory, "startup.json"),
      JSON.stringify({ identity, ready, checks }, null, 2) + "\n",
    );
  }
}
