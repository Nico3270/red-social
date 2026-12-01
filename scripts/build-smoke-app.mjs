import { spawnSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";
import { assertSmokeDatabaseIdentity } from "./smoke-database-safety.mjs";
import { smokeProcessEnvironment } from "./smoke-process-env.mjs";

try {
  const env = smokeProcessEnvironment();
  const prisma = new PrismaClient({ log: [] });
  try {
    await assertSmokeDatabaseIdentity(prisma, env);
  } finally {
    await prisma.$disconnect();
  }
  // No application build scripts, sitemap writes, migrations or deployment.
  const result = spawnSync("pnpm", ["exec", "next", "build"], {
    stdio: "inherit",
    env,
  });
  process.exitCode = result.status ?? 1;
} catch {
  console.error("SMOKE_BUILD_FAILED: verify the isolated environment and build output.");
  process.exitCode = 1;
}
