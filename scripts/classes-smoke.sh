#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:8080/api}"
COOKIE_DIR="$(mktemp -d)"
trap 'rm -rf "$COOKIE_DIR"' EXIT

fail() {
  echo "FAIL: $1" >&2
  exit 1
}

login_as() {
  local username="$1"
  local password="$2"
  local cookie_jar="$3"
  local csrf status

  status="$(curl -sS -o /dev/null -w '%{http_code}' -c "$cookie_jar" "$BASE_URL/auth/csrf")"
  [[ "$status" == "204" ]] || fail "$username could not obtain a CSRF cookie (HTTP $status)"
  csrf="$(awk '$6=="XSRF-TOKEN" {print $7}' "$cookie_jar" | tail -n1)"
  [[ -n "$csrf" ]] || fail "$username did not receive an XSRF-TOKEN"

  status="$(curl -sS -o /dev/null -w '%{http_code}' -b "$cookie_jar" -c "$cookie_jar" \
    -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $csrf" \
    -d "{\"login\":\"$username\",\"password\":\"$password\"}" \
    "$BASE_URL/auth/login")"
  [[ "$status" == "200" ]] || fail "$username login failed (HTTP $status)"
  echo "PASS: $username login -> 200"
}

class_id_by_name() {
  local cookie_jar="$1"
  local class_name="$2"
  local body status
  body="$(curl -sS -b "$cookie_jar" -w $'\n%{http_code}' "$BASE_URL/classes")"
  status="${body##*$'\n'}"
  body="${body%$'\n'*}"
  if [[ "$status" != "200" ]]; then
    local me
    me="$(curl -sS -b "$cookie_jar" "$BASE_URL/auth/me")"
    fail "class list for session returned HTTP $status: $body (session: $me)"
  fi
  python -c 'import json,sys; name=sys.argv[1]; rows=json.load(sys.stdin); print(next((str(row["id"]) for row in rows if row["name"] == name), ""))' \
    "$class_name" <<< "$body"
}

expect_status() {
  local label="$1"
  local expected="$2"
  local url="$3"
  local cookie_jar="$4"
  local actual
  actual="$(curl -sS -o /dev/null -w '%{http_code}' -b "$cookie_jar" "$url")"
  [[ "$actual" == "$expected" ]] || fail "$label expected HTTP $expected, got $actual"
  echo "PASS: $label -> $actual"
}

TEACHER_A_JAR="$COOKIE_DIR/teacher-a.cookies"
TEACHER_B_JAR="$COOKIE_DIR/teacher-b.cookies"
STUDENT_JAR="$COOKIE_DIR/student.cookies"

login_as teacher teacher123 "$TEACHER_A_JAR"
login_as teacher2 teacher123 "$TEACHER_B_JAR"
login_as student12 student123 "$STUDENT_JAR"

TEACHER_A_CLASS="$(class_id_by_name "$TEACHER_A_JAR" 'Algorithms A')"
TEACHER_B_CLASS="$(class_id_by_name "$TEACHER_B_JAR" 'Programming A')"
[[ -n "$TEACHER_A_CLASS" ]] || fail "teacher A's seeded class was not found"
[[ -n "$TEACHER_B_CLASS" ]] || fail "teacher B's seeded class was not found"

expect_status "teacher A own class ranking" 200 "$BASE_URL/ranking?classId=$TEACHER_A_CLASS" "$TEACHER_A_JAR"
expect_status "teacher B own class ranking" 200 "$BASE_URL/ranking?classId=$TEACHER_B_CLASS" "$TEACHER_B_JAR"
expect_status "teacher A cannot read teacher B ranking" 403 "$BASE_URL/ranking?classId=$TEACHER_B_CLASS" "$TEACHER_A_JAR"
expect_status "student outside teacher B class is denied" 403 "$BASE_URL/ranking?classId=$TEACHER_B_CLASS" "$STUDENT_JAR"

echo ""
echo "Class smoke checks passed."
