// No dotenv loading here: smoke must never discover a developer/production URL.
export function assertSmokeDatabaseEnvironment(env = process.env) {
  const fail = () => {
    throw new Error(
      "SMOKE_DATABASE_UNAUTHORIZED: expected an explicitly provisioned loopback PostgreSQL 16 test database; connection details suppressed.",
    );
  };
  if (!env.DATABASE_URL)
    throw new Error(
      "SMOKE_DATABASE_MISSING: DATABASE_URL is required; no fallback is permitted.",
    );
  if (
    env.SMOKE_DB_ISOLATED !== "1" ||
    !/^\d+$/.test(env.SMOKE_RUN_ID ?? "") ||
    !/^\d+$/.test(env.SMOKE_RUN_ATTEMPT ?? "")
  )
    fail();
  const name = `myckeo_smoke_${env.SMOKE_RUN_ID}_${env.SMOKE_RUN_ATTEMPT}`;
  const port = env.SMOKE_DB_PORT;
  if (!/^\d+$/.test(port ?? "") || Number(port) < 1024 || Number(port) > 65535)
    fail();
  let url;
  try {
    url = new URL(env.DATABASE_URL);
  } catch {
    fail();
  }
  if (
    url.protocol !== "postgresql:" ||
    url.hostname !== "127.0.0.1" ||
    url.port !== port ||
    url.pathname !== `/${name}` ||
    url.username !== "smoke_ci" ||
    url.password !== "smoke_ci_only" ||
    url.search !== "?schema=public" ||
    url.hash ||
    (env.SMOKE_DATABASE_URL !== undefined &&
      env.SMOKE_DATABASE_URL !== env.DATABASE_URL)
  )
    fail();
  return {
    name,
    marker: `myckeo-public-smoke:${env.SMOKE_RUN_ID}:${env.SMOKE_RUN_ATTEMPT}`,
  };
}

export async function assertSmokeDatabaseIdentity(prisma, env = process.env) {
  const expected = assertSmokeDatabaseEnvironment(env);
  try {
    const rows =
      await prisma.$queryRawUnsafe(`SELECT current_database() AS database,
      current_user AS role, current_setting('server_version_num') AS version,
      shobj_description(oid, 'pg_database') AS marker
      FROM pg_database WHERE datname = current_database()`);
    const identity = rows[0];
    const version = Number(identity?.version);
    if (
      !identity ||
      identity.database !== expected.name ||
      identity.role !== "smoke_ci" ||
      !Number.isInteger(version) ||
      version < 160000 ||
      version >= 170000 ||
      identity.marker !== expected.marker
    ) {
      throw new Error("identity mismatch");
    }
  } catch {
    throw new Error(
      "SMOKE_DATABASE_IDENTITY_REJECTED: test database identity could not be verified; connection details suppressed.",
    );
  }
  return expected;
}

export function assertSmokeApplicationEnvironment(env = process.env) {
  const host = env.SMOKE_HOST || "127.0.0.1";
  const port = env.SMOKE_PORT || "3100";
  const expected = `http://127.0.0.1:${port}`;
  if (
    host !== "127.0.0.1" ||
    !/^\d+$/.test(port) ||
    Number(port) < 1024 ||
    Number(port) > 65535 ||
    env.SMOKE_BASE_URL
  ) {
    throw new Error(
      "SMOKE_APPLICATION_UNAUTHORIZED: smoke must use its own loopback application.",
    );
  }
  return { host, port: Number(port), baseURL: expected };
}
