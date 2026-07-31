#!/usr/bin/env bash
set -euo pipefail

if [[ ! -f "prototype/package.json" ]]; then
  echo "study-builder 저장소 루트에서 실행해 주세요." >&2
  exit 1
fi

node ./apply-study-builder-java-tooling.mjs
