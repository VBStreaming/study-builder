#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js를 찾지 못했습니다. 프로젝트에서 사용하는 Node.js를 먼저 활성화하세요." >&2
  exit 1
fi

node "$ROOT_DIR/apply-study-builder-hotfix.mjs"
