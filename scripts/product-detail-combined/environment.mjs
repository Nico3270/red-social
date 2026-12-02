import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
export const databaseName = "myckeo_product_combined";
export const marker = "myckeo-product-detail-combined-20261201";
export function reviewEnvironment(port = 3236) {
  // Fixed disposable local target; never source .env or inherit integration credentials.
  const url =
    "postgresql://product_review:local_review_only@127.0.0.1:5545/myckeo_product_combined";
  const base = Object.fromEntries(
    [
      "PATH",
      "HOME",
      "USER",
      "TMPDIR",
      "LANG",
      "PNPM_HOME",
      "PLAYWRIGHT_BROWSERS_PATH",
    ]
      .filter((key) => process.env[key])
      .map((key) => [key, process.env[key]]),
  );
  return {
    ...base,
    DATABASE_URL: url,
    DIRECT_URL: url,
    SHADOW_DATABASE_URL: url,
    AUTH_URL: `http://127.0.0.1:${port}`,
    NEXTAUTH_URL: `http://127.0.0.1:${port}`,
    SITE_URL: `http://127.0.0.1:${port}`,
    AUTH_SECRET: "product-review-local-only",
    NEXTAUTH_SECRET: "product-review-local-only",
    AUTH_TRUST_HOST: "true",
    GOOGLE_CLIENT_ID: "review-disabled",
    GOOGLE_CLIENT_SECRET: "review-disabled",
    OPENAI_API_KEY: "review-disabled",
    MYCKEO_ADMIN_KEY: "review-disabled",
    MYCKEO_DISABLE_OUTBOUND_NOTIFICATIONS: "true",
    MYCKEO_NO_INDEX: "true",
    NEXT_TELEMETRY_DISABLED: "1",
    NODE_OPTIONS: "--max-old-space-size=6144",
  };
}
export async function assertReviewDatabase(prisma) {
  const rows =
    await prisma.$queryRaw`SELECT current_database() AS name, shobj_description(oid, 'pg_database') AS marker FROM pg_database WHERE datname=current_database()`;
  if (rows[0]?.name !== databaseName || rows[0]?.marker !== marker)
    throw new Error("Refusing database without product review identity");
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [action, ...args] = process.argv.slice(2);
  const env = reviewEnvironment();
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient({ datasourceUrl: env.DATABASE_URL });
  try {
    await assertReviewDatabase(prisma);
  } finally {
    await prisma.$disconnect();
  }
  const commands = {
    prepare: ["pnpm", ["exec", "prisma", "db", "push", "--skip-generate"]],
    seed: ["pnpm", ["exec", "tsx", "scripts/product-detail-combined/seed.ts"]],
    build: ["pnpm", ["exec", "next", "build"]],
    start: [
      "pnpm",
      ["exec", "next", "start", "--hostname", "127.0.0.1", "--port", "3236"],
    ],
    command: [args[0], args.slice(1)],
  };
  if (!commands[action]?.[0])
    throw new Error("Use prepare, seed, build, start or command");
  const [command, commandArgs] = commands[action];
  const result = spawnSync(command, commandArgs, {
    cwd: root,
    env,
    stdio: "inherit",
  });
  process.exitCode = result.status ?? 1;
}
