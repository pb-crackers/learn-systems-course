#!/usr/bin/env bash
# DOC-05: Docker Networking Verification
# Run from project root: bash docker/app/verify-networking.sh
set -euo pipefail

PASS=0
FAIL=0

check() {
  local desc="$1"
  local result="$2"
  if [ "$result" = "pass" ]; then
    printf "  \033[32mPASS\033[0m: %s\n" "$desc"
    PASS=$((PASS + 1))
  else
    printf "  \033[31mFAIL\033[0m: %s\n" "$desc"
    FAIL=$((FAIL + 1))
  fi
}

echo "=== DOC-05: Docker Networking Verification ==="
echo ""

if ! docker network inspect appnet >/dev/null; then
  echo "Start the exercise containers on appnet before verifying."
  exit 1
fi

members=$(docker network inspect appnet --format '{{range .Containers}}{{println .Name}}{{end}}')
for service in web api; do
  if grep -qx "$service" <<< "$members"; then
    check "$service is connected to appnet" pass
  else
    check "Connect $service to appnet" fail
  fi
done

if [ "$FAIL" -eq 0 ] && docker exec web curl -fsS --max-time 5 http://api:3000/ | grep -q '"healthy"'; then
  check "web resolved api by name and received its health response" pass
else
  check "Check curl in web, the api listener and service discovery" fail
fi

if docker port api 3000/tcp | grep -qxF '127.0.0.1:3000'; then
  check "api is published on 127.0.0.1:3000" pass
else
  check "Publish the API with -p 127.0.0.1:3000:3000" fail
fi

echo ""
if [ "$FAIL" -eq 0 ]; then
  printf "\033[32mRESULT: PASS\033[0m — All %d checks passed.\n" "$PASS"
else
  printf "\033[31mRESULT: FAIL\033[0m — %d of %d checks failed.\n" "$FAIL" "$((PASS + FAIL))"
  exit 1
fi
