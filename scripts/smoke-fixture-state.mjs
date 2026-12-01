import { createHash } from "node:crypto";

// Read only, after the caller verifies the disposable database identity.
// All public tables participate, so orders or other accidental writes cannot hide.
export async function fingerprintSmokeDatabase(tx) {
  const tables = await tx.$queryRawUnsafe(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename",
  );
  const rows = [];
  const counts = {};
  for (const { tablename } of tables) {
    const identifier = tablename.replaceAll('"', '""');
    const result = await tx.$queryRawUnsafe(
      `SELECT COALESCE(jsonb_agg(row ORDER BY row::text), '[]'::jsonb) AS rows
       FROM (SELECT to_jsonb(t) AS row FROM public."${identifier}" t) snapshot`,
    );
    counts[tablename] = result[0].rows.length;
    rows.push([tablename, result[0].rows]);
  }
  const content = rows.map(([table, entries]) => [
    table,
    entries.map((entry) =>
      Object.fromEntries(
        Object.entries(entry).filter(
          ([key]) =>
            !["createdAt", "updatedAt", "ultimaActividad"].includes(key),
        ),
      ),
    ),
  ]);
  return {
    contentDigest: createHash("sha256")
      .update(JSON.stringify(content))
      .digest("hex"),
    digest: createHash("sha256").update(JSON.stringify(rows)).digest("hex"),
    counts,
  };
}

export function verifySmokeFixtureState(saved, identity, actual) {
  if (
    !saved ||
    saved.version !== 1 ||
    saved.database !== identity.name ||
    saved.marker !== identity.marker ||
    !/^[a-f0-9]{64}$/.test(saved.digest ?? "") ||
    saved.digest !== actual.digest ||
    !/^[a-f0-9]{64}$/.test(saved.contentDigest ?? "") ||
    saved.contentDigest !== actual.contentDigest ||
    JSON.stringify(saved.counts) !== JSON.stringify(actual.counts)
  ) {
    throw new Error(
      "SMOKE_FIXTURE_STATE_REJECTED: missing, changed or foreign bootstrap state; recreate the disposable database.",
    );
  }
}
