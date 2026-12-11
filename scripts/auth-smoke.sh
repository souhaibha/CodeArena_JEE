#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:8080/api}"
JAR="$(mktemp)"
trap 'rm -f "$JAR"' EXIT

PASS=0
FAIL=0

check() {
  local name="$1"
  local cond="$2"
  if eval "$cond"; then
    echo "PASS: $name"
    PASS=$((PASS + 1))
  else
    echo "FAIL: $name"
    FAIL=$((FAIL + 1))
  fi
}

RAND="$(date +%s)_$RANDOM"
USER_NAME="smoke_${RAND}"
USER_EMAIL="smoke_${RAND}@codearena.edu"
USER_PASS="SmokePass123!"

# 1. GET /auth/csrf gives XSRF-TOKEN cookie
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -c "$JAR" "$BASE_URL/auth/csrf")
XSRF=$(awk '$6=="XSRF-TOKEN" {print $7}' "$JAR" | tail -n1)
check "1. GET /auth/csrf issues XSRF-TOKEN cookie (204)" "[ \"$STATUS\" = \"204\" ] && [ -n \"$XSRF\" ]"

# 2. POST /auth/register without CSRF header -> 403
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -b "$JAR" -c "$JAR" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$USER_NAME\",\"email\":\"$USER_EMAIL\",\"password\":\"$USER_PASS\"}" \
  "$BASE_URL/auth/register")
check "2. POST /auth/register without X-XSRF-TOKEN -> 403" "[ \"$STATUS\" = \"403\" ]"

# 3. POST /auth/register with header -> 201 and role STUDENT even if body sends ADMIN
BODY_FILE="$(mktemp)"
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" -b "$JAR" -c "$JAR" \
  -H "Content-Type: application/json" \
  -H "X-XSRF-TOKEN: $XSRF" \
  -d "{\"username\":\"$USER_NAME\",\"email\":\"$USER_EMAIL\",\"password\":\"$USER_PASS\",\"role\":\"ADMIN\"}" \
  "$BASE_URL/auth/register")
BODY=$(cat "$BODY_FILE")
rm -f "$BODY_FILE"
check "3. POST /auth/register with CSRF -> 201 and role STUDENT" "[ \"$STATUS\" = \"201\" ] && echo \"$BODY\" | grep -q '\"role\":\"STUDENT\"'"

# 4. Wrong password -> 401 generic
BODY_FILE="$(mktemp)"
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" -b "$JAR" -c "$JAR" \
  -H "Content-Type: application/json" \
  -H "X-XSRF-TOKEN: $XSRF" \
  -d "{\"login\":\"$USER_NAME\",\"password\":\"WrongPassword!\"}" \
  "$BASE_URL/auth/login")
BODY=$(cat "$BODY_FILE")
rm -f "$BODY_FILE"
check "4. Wrong password -> 401 generic message" "[ \"$STATUS\" = \"401\" ] && echo \"$BODY\" | grep -q 'Invalid username or password.'"

# 5. Login -> 200 and JSESSIONID changed
OLD_SID=$(awk '$6=="JSESSIONID" {print $7}' "$JAR" | tail -n1)
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -b "$JAR" -c "$JAR" \
  -H "Content-Type: application/json" \
  -H "X-XSRF-TOKEN: $XSRF" \
  -d "{\"login\":\"$USER_NAME\",\"password\":\"$USER_PASS\"}" \
  "$BASE_URL/auth/login")
NEW_SID=$(awk '$6=="JSESSIONID" {print $7}' "$JAR" | tail -n1)
XSRF=$(awk '$6=="XSRF-TOKEN" {print $7}' "$JAR" | tail -n1)
check "5. Login -> 200 and session id rotated" "[ \"$STATUS\" = \"200\" ] && [ -n \"$NEW_SID\" ] && [ \"$OLD_SID\" != \"$NEW_SID\" ]"

# 6. GET /auth/me -> 200
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -b "$JAR" "$BASE_URL/auth/me")
check "6. GET /auth/me -> 200" "[ \"$STATUS\" = \"200\" ]"

# 7. GET /api/admin/ping as student -> 403
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -b "$JAR" "$BASE_URL/admin/ping")
check "7. GET /admin/ping as STUDENT -> 403" "[ \"$STATUS\" = \"403\" ]"

# 8. POST /auth/logout -> 204, then GET /auth/me -> 401
STATUS_OUT=$(curl -s -o /dev/null -w "%{http_code}" -b "$JAR" -c "$JAR" \
  -H "X-XSRF-TOKEN: $XSRF" \
  -X POST "$BASE_URL/auth/logout")
STATUS_ME=$(curl -s -o /dev/null -w "%{http_code}" -b "$JAR" "$BASE_URL/auth/me")
check "8. Logout -> 204 then /auth/me -> 401" "[ \"$STATUS_OUT\" = \"204\" ] && [ \"$STATUS_ME\" = \"401\" ]"

# 9. Six wrong logins -> 429 on 6th attempt
curl -s -o /dev/null -c "$JAR" "$BASE_URL/auth/csrf"
XSRF=$(awk '$6=="XSRF-TOKEN" {print $7}' "$JAR" | tail -n1)
LAST_STATUS="000"
for i in 1 2 3 4 5 6; do
  LAST_STATUS=$(curl -s -o /dev/null -w "%{http_code}" -b "$JAR" -c "$JAR" \
    -H "Content-Type: application/json" \
    -H "X-XSRF-TOKEN: $XSRF" \
    -d "{\"login\":\"$USER_NAME\",\"password\":\"WrongPassword!\"}" \
    "$BASE_URL/auth/login")
done
check "9. Six wrong logins -> 429" "[ \"$LAST_STATUS\" = \"429\" ]"

echo ""
echo "Summary: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
