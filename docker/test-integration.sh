#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

test_dir=$(mktemp -d)
project="medstorage-integration-$(openssl rand -hex 5)"
port=${MEDSTORAGE_TEST_PORT:-5191}
export MEDSTORAGE_TEST_URL="http://127.0.0.1:$port"
export MEDSTORAGE_TEST_JWT_SECRET
MEDSTORAGE_TEST_JWT_SECRET=$(openssl rand -hex 32)
export MEDSTORAGE_TEST_ADMIN_PASSWORD
MEDSTORAGE_TEST_ADMIN_PASSWORD="MedStorage@9$(openssl rand -hex 16)"

compose=(docker compose --project-name "$project" --env-file "$test_dir/compose.env")
cleanup() {
  local status=$?
  if [ "$status" -ne 0 ]; then
    "${compose[@]}" logs --tail 50 postgres backend frontend >&2 || true
  fi
  "${compose[@]}" down --volumes --rmi local >/dev/null 2>&1 || true
  rm -f "$test_dir/compose.env"
  rmdir "$test_dir"
}
trap cleanup EXIT

umask 077
{
  printf 'SECRET_KEY=%s\n' "$MEDSTORAGE_TEST_JWT_SECRET"
  printf 'POSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 32)"
  printf 'ENABLE_SWAGGER=true\n'
  printf 'AUTH_THROTTLE_LIMIT=100\n'
  printf 'COOKIE_SECURE=false\n'
  printf 'CORS_ORIGINS=http://127.0.0.1:%s,http://localhost:%s\n' "$port" "$port"
  printf 'FRONTEND_PORT=127.0.0.1:%s\n' "$port"
} > "$test_dir/compose.env"

"${compose[@]}" up -d --build --wait --wait-timeout 180
node -p 'JSON.stringify({
  name: "Administrador de Teste",
  email: "admin@example.test",
  password: process.env.MEDSTORAGE_TEST_ADMIN_PASSWORD,
  institution: "Instituto Teste",
  country: "Brasil",
})' | "${compose[@]}" exec -T backend npm run provision:admin

curl --fail --silent --show-error "$MEDSTORAGE_TEST_URL/" >/dev/null
npm --prefix med-storage-back-v2 run test:e2e
"${compose[@]}" up -d --build --force-recreate --wait --wait-timeout 180

node --input-type=module <<'NODE'
const response = await fetch(process.env.MEDSTORAGE_TEST_URL + '/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'admin@example.test',
    password: process.env.MEDSTORAGE_TEST_ADMIN_PASSWORD,
  }),
});
if (!response.ok) throw new Error('O administrador deve continuar disponível após o rebuild.');
const setCookie = response.headers.get('set-cookie') ?? '';
if (!setCookie.includes('medstorage_refresh=')) {
  throw new Error('O cookie HttpOnly de refresh deve ser emitido no login.');
}
NODE
