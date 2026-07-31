#!/usr/bin/env bash
set -euo pipefail

if [[ ! -f "prototype/package.json" ]]; then
  echo "study-builder 저장소 루트에서 실행해 주세요." >&2
  exit 1
fi

node ./scripts/patch-navigation.mjs
node ./scripts/patch-practice.mjs

echo "적용 완료"
echo "검증: cd prototype && npm run typecheck && npm test"
