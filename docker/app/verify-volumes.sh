#!/usr/bin/env bash
# DOC-04: Docker Volumes Verification
# Run from project root: bash docker/app/verify-volumes.sh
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

echo "=== DOC-04: Docker Volumes Verification ==="
echo ""

# Only inspect the exercise volume; never write into a learner's other volumes.
volume=${1:-appstate}
if ! docker volume inspect -- "$volume" >/dev/null; then
  echo "Create $volume and complete the counter exercise before verifying."
  exit 1
fi

count=$(docker run --rm -v "$volume:/data:ro" node:20-alpine cat /data/count.txt)
if [[ "$count" =~ ^[1-9][0-9]*$ ]]; then
  check "A fresh container read the saved counter ($count) from $volume" pass
else
  check "Expected a positive counter in $volume after sending a request" fail
fi

echo ""
if [ "$FAIL" -eq 0 ]; then
  printf "\033[32mRESULT: PASS\033[0m — All %d checks passed.\n" "$PASS"
else
  printf "\033[31mRESULT: FAIL\033[0m — %d of %d checks failed.\n" "$FAIL" "$((PASS + FAIL))"
  exit 1
fi
