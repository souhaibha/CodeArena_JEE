#!/usr/bin/env bash
set -euo pipefail

# Default port 10000 for Render (overridable via $PORT on any cloud host)
PORT="${PORT:-10000}"
export CODEARENA_JUDGE_MODE="${CODEARENA_JUDGE_MODE:-local}"
export CODEARENA_SEED_DEMO="${CODEARENA_SEED_DEMO:-true}"
export CODEARENA_COOKIE_SECURE="${CODEARENA_COOKIE_SECURE:-true}"

# Auto-detect container memory limit (cgroup v2 or v1) to tune JVM safely on 512 MB free tiers
CGROUP_MEM_MB=0
if [ -r /sys/fs/cgroup/memory.max ]; then
  RAW_LIMIT="$(cat /sys/fs/cgroup/memory.max)"
  if [ "${RAW_LIMIT}" != "max" ] && [ "${RAW_LIMIT}" -gt 0 ] 2>/dev/null; then
    CGROUP_MEM_MB="$((RAW_LIMIT / 1024 / 1024))"
  fi
elif [ -r /sys/fs/cgroup/memory/memory.limit_in_bytes ]; then
  RAW_LIMIT="$(cat /sys/fs/cgroup/memory/memory.limit_in_bytes)"
  if [ "${RAW_LIMIT}" -gt 0 ] 2>/dev/null && [ "${RAW_LIMIT}" -lt 9000000000000000 ] 2>/dev/null; then
    CGROUP_MEM_MB="$((RAW_LIMIT / 1024 / 1024))"
  fi
fi

if [ -z "${JAVA_OPTS:-}" ]; then
  if [ "${CGROUP_MEM_MB}" -gt 0 ] && [ "${CGROUP_MEM_MB}" -le 640 ]; then
    echo "[codearena] Detected low-memory container (${CGROUP_MEM_MB} MB) — applying 512 MB JVM & judge profile."
    export JAVA_OPTS="-Xms48m -Xmx112m -XX:MaxMetaspaceSize=168m -XX:ReservedCodeCacheSize=28m -XX:MaxDirectMemorySize=24m -Xss256k -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -XX:MaxHeapFreeRatio=20 -XX:MinHeapFreeRatio=10 -Djava.net.preferIPv4Stack=true"
    export CODEARENA_MAX_CONCURRENT_JUDGES="${CODEARENA_MAX_CONCURRENT_JUDGES:-1}"
    export CODEARENA_LOCAL_MAX_MEM_MB="${CODEARENA_LOCAL_MAX_MEM_MB:-64}"
  else
    export JAVA_OPTS="-Xms192m -Xmx768m -XX:MaxMetaspaceSize=256m -Djava.net.preferIPv4Stack=true"
  fi
fi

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
  echo "[codearena] WARNING: DATABASE_URL is not set. Add DATABASE_URL in your cloud Environment settings (e.g. Neon.tech)."
fi

export DB_HOST="${DB_HOST:-127.0.0.1}"
export DB_PORT="${DB_PORT:-5432}"
export DB_NAME="${DB_NAME:-codearena}"
export DB_USER="${DB_USER:-codearena}"
export DB_PASS="${DB_PASS:-codearena}"
export DB_SSL_MODE="${DB_SSL_MODE:-require}"

# Idempotent database schema initialization & incremental migrations (with retry for Neon cold wake-up)
echo "[codearena] Connecting to PostgreSQL ${DB_HOST}:${DB_PORT}/${DB_NAME} (sslmode=${DB_SSL_MODE})..."
PG_CONN="host=${DB_HOST} port=${DB_PORT} dbname=${DB_NAME} user=${DB_USER} sslmode=${DB_SSL_MODE} connect_timeout=15"
export PGPASSWORD="${DB_PASS}"

HAS_USERS=""
for attempt in 1 2 3; do
  if HAS_USERS="$(psql "${PG_CONN}" -t -A -c "SELECT COALESCE(to_regclass('public.users')::text, '');")"; then
    break
  fi
  echo "[codearena] Waiting for PostgreSQL wake-up (attempt ${attempt}/3)..."
  sleep 2
done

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

# Start WildFly 34 on loopback 8081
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
