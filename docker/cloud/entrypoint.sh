#!/usr/bin/env bash
set -euo pipefail

# Default port 7860 for Hugging Face Spaces (overridable via $PORT on any cloud host)
PORT="${PORT:-7860}"
export CODEARENA_JUDGE_MODE="${CODEARENA_JUDGE_MODE:-local}"
export CODEARENA_SEED_DEMO="${CODEARENA_SEED_DEMO:-true}"
export CODEARENA_COOKIE_SECURE="${CODEARENA_COOKIE_SECURE:-true}"

# Parse DATABASE_URL (Neon, Supabase Session Pooler, or standard PostgreSQL URI)
if [ -n "${DATABASE_URL:-}" ]; then
  eval "$(python3 - <<'PY'
import os, shlex
from urllib.parse import urlparse, parse_qs, unquote

raw = os.environ["DATABASE_URL"].strip()
u = urlparse(raw)
host = u.hostname or "127.0.0.1"
port = str(u.port or 5432)
dbname = (u.path or "/codearena").lstrip("/") or "codearena"
user = unquote(u.username or "codearena")
password = unquote(u.password or "")
qs = parse_qs(u.query)
sslmode = (
    os.environ.get("DB_SSL_MODE")
    or (qs.get("sslmode", [None])[0])
    or ("disable" if host in ("127.0.0.1", "localhost", "db", "host.docker.internal") else "require")
)

for k, v in [
    ("DB_HOST", host),
    ("DB_PORT", port),
    ("DB_NAME", dbname),
    ("DB_USER", user),
    ("DB_PASS", password),
    ("DB_SSL_MODE", sslmode),
]:
    print(f"export {k}={shlex.quote(v)}")
PY
)"
else
  echo "[codearena] WARNING: DATABASE_URL is not set. Add DATABASE_URL in your cloud Secrets (e.g. Neon.tech or Supabase Session Pooler)."
fi

export DB_HOST="${DB_HOST:-127.0.0.1}"
export DB_PORT="${DB_PORT:-5432}"
export DB_NAME="${DB_NAME:-codearena}"
export DB_USER="${DB_USER:-codearena}"
export DB_PASS="${DB_PASS:-codearena}"
export DB_SSL_MODE="${DB_SSL_MODE:-require}"

# Idempotent database schema initialization & incremental migrations
echo "[codearena] Connecting to PostgreSQL ${DB_HOST}:${DB_PORT}/${DB_NAME} (sslmode=${DB_SSL_MODE})..."
PG_CONN="host=${DB_HOST} port=${DB_PORT} dbname=${DB_NAME} user=${DB_USER} sslmode=${DB_SSL_MODE}"
export PGPASSWORD="${DB_PASS}"

HAS_USERS="$(psql "${PG_CONN}" -t -A -c "SELECT COALESCE(to_regclass('public.users')::text, '');")"
if [ -z "${HAS_USERS}" ]; then
  echo "[codearena] Empty database detected — initializing schema from /app/db/init.sql..."
  psql "${PG_CONN}" -v ON_ERROR_STOP=1 -f /app/db/init.sql
fi

for mig in /app/db/migrations/*.sql; do
  if [ -f "${mig}" ]; then
    echo "[codearena] Ensuring migration $(basename "${mig}")..."
    psql "${PG_CONN}" -v ON_ERROR_STOP=1 -f "${mig}" >/dev/null
  fi
done
unset PGPASSWORD

# Writable non-root Nginx directories & dynamic port binding
mkdir -p /tmp/nginx/body /tmp/nginx/proxy /tmp/nginx/fastcgi /tmp/nginx/uwsgi /tmp/nginx/scgi
sed "s|__PORT__|${PORT}|g" /app/cloud/nginx.conf.template > /tmp/nginx/nginx.conf

echo "[codearena] Starting Nginx on port ${PORT}..."
nginx -c /tmp/nginx/nginx.conf -g "daemon off;" &
NGINX_PID=$!

# Start WildFly 34 on loopback 8081 (comfortable defaults for Hugging Face 16 GB free tier)
export JAVA_OPTS="${JAVA_OPTS:--Xms192m -Xmx768m -XX:MaxMetaspaceSize=256m -Djava.net.preferIPv4Stack=true}"
echo "[codearena] Starting WildFly 34 on 127.0.0.1:8081 (judge mode=${CODEARENA_JUDGE_MODE})..."
/opt/jboss/wildfly/bin/standalone.sh \
  -b 127.0.0.1 \
  -Djboss.http.port=8081 \
  -Djboss.server.temp.dir=/tmp/wildfly-tmp \
  -Djboss.server.data.dir=/tmp/wildfly-data \
  -Djboss.server.log.dir=/tmp/wildfly-log &
WF_PID=$!

trap 'kill -TERM "${WF_PID}" "${NGINX_PID}" 2>/dev/null || true' TERM INT

wait -n "${NGINX_PID}" "${WF_PID}"
EXIT_CODE=$?
kill -TERM "${WF_PID}" "${NGINX_PID}" 2>/dev/null || true
exit "${EXIT_CODE}"
