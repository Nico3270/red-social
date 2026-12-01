import { spawnSync } from "node:child_process";
import {
  assertSmokeDatabaseEnvironment,
  assertSmokeDatabaseIdentity,
} from "./smoke-database-safety.mjs";

try {
  assertSmokeDatabaseEnvironment();
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient({ log: [] });
  try {
    await assertSmokeDatabaseIdentity(prisma);
    if (!process.argv.includes("--verify-only")) {
      const tables = await prisma.$queryRawUnsafe(
        "SELECT tablename FROM pg_tables WHERE schemaname = 'public'",
      );
      if (tables.length)
        throw new Error(
          "SMOKE_DATABASE_NOT_EMPTY: schema preparation requires a fresh container.",
        );
    }
  } finally {
    await prisma.$disconnect();
  }
  console.log("[smoke-db] PostgreSQL 16 test identity verified.");
  // The historical migration 20260815163831 requires four named commercial users.
  // Smoke tests the current schema, not that data-dependent migration history.
  // Never accept data loss or reset an existing schema, even inside a marked DB.
  if (!process.argv.includes("--verify-only")) {
    const result = spawnSync(
      "pnpm",
      ["exec", "prisma", "db", "push", "--skip-generate"],
      { stdio: "inherit", env: process.env },
    );
    if (result.status !== 0) process.exitCode = 1;
  }
} catch (error) {
  console.error(
    error.message?.startsWith("SMOKE_")
      ? error.message
      : "SMOKE_DATABASE_PREPARATION_FAILED: connection details suppressed.",
  );
  process.exitCode = 1;
}
