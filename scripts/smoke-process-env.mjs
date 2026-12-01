import {
  assertSmokeApplicationEnvironment,
  assertSmokeDatabaseEnvironment,
} from "./smoke-database-safety.mjs";

// Build/start must not inherit integration credentials from a developer shell.
export function smokeProcessEnvironment(env = process.env) {
  assertSmokeDatabaseEnvironment(env);
  const { baseURL } = assertSmokeApplicationEnvironment(env);
  const allowed = [
    "PATH", "HOME", "PNPM_HOME", "TMPDIR", "TMP", "TEMP", "LANG", "LC_ALL",
    "PLAYWRIGHT_BROWSERS_PATH", "DATABASE_URL", "SMOKE_DB_ISOLATED",
    "SMOKE_RUN_ID", "SMOKE_RUN_ATTEMPT", "SMOKE_DB_PORT", "SMOKE_HOST",
    "SMOKE_PORT", "SMOKE_EXPECTED_TESTS", "SMOKE_BOOTSTRAP_FIXTURES",
  ];
  return {
    ...Object.fromEntries(allowed.filter((key) => env[key] !== undefined).map((key) => [key, env[key]])),
    CI: "true",
    NEXT_TELEMETRY_DISABLED: "1",
    AUTH_URL: baseURL,
    NEXTAUTH_URL: baseURL,
    AUTH_SECRET: "smoke-tests-auth-secret",
    NEXTAUTH_SECRET: "smoke-tests-auth-secret",
    GOOGLE_CLIENT_ID: "smoke-google-client-id",
    GOOGLE_CLIENT_SECRET: "smoke-google-client-secret",
    // These modules are evaluated by next build; no integration is invoked.
    MYCKEO_ADMIN_KEY: "smoke-ci-admin-only",
    OPENAI_API_KEY: "smoke-ci-openai-disabled",
  };
}
