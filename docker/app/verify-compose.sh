#!/usr/bin/env bash
# DOC-06: Docker Compose Verification
# Run from project root: bash docker/app/verify-compose.sh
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

echo "=== DOC-06: Docker Compose Verification ==="
echo ""

# Expected compose file location for the exercise
COMPOSE_FILE="docker/app/compose.yml"

# Check 1: compose.yml exists at the expected location
if [ -f "$COMPOSE_FILE" ]; then
  check "compose.yml exists at $COMPOSE_FILE" "pass"
else
  check "compose.yml not found at $COMPOSE_FILE — create it as part of the lesson exercise" "fail"
fi

# Check 2: at least 2 services are running via docker compose
if [ -f "$COMPOSE_FILE" ]; then
  SERVICE_COUNT=$(docker compose -f "$COMPOSE_FILE" ps --services --status running | wc -l)
  if [ "$SERVICE_COUNT" -ge 2 ]; then
    check "At least two services running in the exercise stack" pass
  else
    check "Start the exercise stack with docker compose -f $COMPOSE_FILE up -d" fail
  fi
else
  exit 1
fi

# Check 3: at least one service shows healthy status (healthcheck configured)
if [ -f "$COMPOSE_FILE" ]; then
  if docker compose -f "$COMPOSE_FILE" ps | grep -q '(healthy)'; then
    check "A service reports a passing health check" pass
  else
    check "No healthy service yet. Inspect health checks and logs." fail
  fi
fi

# Check 4: a named volume is defined (compose-managed volume exists)
if [ -f "$COMPOSE_FILE" ]; then
  # Check if any volume related to the compose file project exists
  COMPOSE_VOLUMES=$(docker compose -f "$COMPOSE_FILE" config --volumes 2>/dev/null | head -5 || echo "")
  if [ -n "$COMPOSE_VOLUMES" ]; then
    check "named volume(s) defined in compose.yml: $COMPOSE_VOLUMES" "pass"
  else
    check "no named volumes defined in compose.yml — add a top-level volumes: block and mount it in a service" "fail"
  fi
else
  check "named volume check — skipped (compose.yml not found)" "fail"
fi

echo ""
if [ "$FAIL" -eq 0 ]; then
  printf "\033[32mRESULT: PASS\033[0m — All %d checks passed.\n" "$PASS"
else
  printf "\033[31mRESULT: FAIL\033[0m — %d of %d checks failed.\n" "$FAIL" "$((PASS + FAIL))"
  exit 1
fi
