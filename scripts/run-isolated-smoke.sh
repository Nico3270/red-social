#!/usr/bin/env bash
# Disposable local equivalent of the GitHub service job. Never sources .env files.
set -euo pipefail
cd "$(dirname "$0")/.."
export SMOKE_RUN_ID="$(date +%s)$$" SMOKE_RUN_ATTEMPT=1 SMOKE_DB_ISOLATED=1
container="myckeo-public-smoke-${SMOKE_RUN_ID}"
database="myckeo_smoke_${SMOKE_RUN_ID}_1"
cleanup() { docker rm --force --volumes "$container" >/dev/null; }
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
docker run --detach --rm --name "$container" --label myckeo.scope=public-smoke-review-20261130 --tmpfs /var/lib/postgresql/data:rw \
  --publish 127.0.0.1::5432 --env "POSTGRES_DB=$database" \
  --env POSTGRES_USER=smoke_ci --env POSTGRES_PASSWORD=smoke_ci_only postgres:16 >/dev/null
for attempt in {1..30}; do
  if docker exec "$container" pg_isready -U smoke_ci -d "$database" >/dev/null 2>&1; then break; fi
  sleep 1
done
export SMOKE_DB_PORT="$(docker port "$container" 5432/tcp | cut -d: -f2)"
export DATABASE_URL="postgresql://smoke_ci:smoke_ci_only@127.0.0.1:${SMOKE_DB_PORT}/${database}?schema=public"
unset SMOKE_DATABASE_URL SMOKE_BASE_URL
export SMOKE_HOST=127.0.0.1 SMOKE_PORT="${SMOKE_PORT:-3100}"
export CI=true SMOKE_BOOTSTRAP_FIXTURES=1 NEXT_TELEMETRY_DISABLED=1
export AUTH_URL="http://127.0.0.1:${SMOKE_PORT}" NEXTAUTH_URL="http://127.0.0.1:${SMOKE_PORT}"
export AUTH_SECRET=smoke-tests-auth-secret NEXTAUTH_SECRET=smoke-tests-auth-secret
export GOOGLE_CLIENT_ID=smoke-google-client-id GOOGLE_CLIENT_SECRET=smoke-google-client-secret
echo "[smoke-local] container=$container database=$database PostgreSQL=16 credentials=synthetic"
node scripts/check-env.mjs smoke
docker exec "$container" psql -U smoke_ci -d "$database" -v ON_ERROR_STOP=1 \
  -c "COMMENT ON DATABASE ${database} IS 'myckeo-public-smoke:${SMOKE_RUN_ID}:1';"
pnpm install --frozen-lockfile
pnpm run prisma:generate
pnpm run smoke:security
node --test scripts/smoke-fixture-state.test.mjs scripts/smoke-results.test.mjs scripts/smoke-process-env.test.mjs
pnpm run smoke:db:prepare
pnpm run smoke:fixtures
pnpm run smoke:fixtures
pnpm run typecheck
pnpm run smoke:build
pnpm exec playwright install chromium
pnpm run smoke "$@"
pnpm run smoke:fixtures
