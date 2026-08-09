#!/usr/bin/env bash
set -euo pipefail

if [[ ! -f "prototype/package.json" ]]; then
  echo "study-builder 저장소 루트에서 실행해 주세요." >&2
  exit 1
fi

required_files=(
  "prototype/src/practice/java-file-template.js"
  "prototype/src/practice/java-editor-setup.js"
  "prototype/src/practice/ProjectFileTree.jsx"
  "prototype/src/hooks/useWorkspaceActions.js"
  "prototype/src/wiki/CourseWorkspaceHeader.jsx"
  "prototype/src/wiki/SyntaxHighlightedCode.jsx"
  "prototype/electron/terminal/course-approved-commands.ts"
)

for required_file in "${required_files[@]}"; do
  if [[ ! -f "$required_file" ]]; then
    echo "필수 선행 파일이 없습니다: $required_file" >&2
    echo "앞서 적용한 Java/Spring 편집기 및 VS Code Explorer 수정본이 반영된 저장소에서 실행해 주세요." >&2
    exit 1
  fi
done

node ./scripts/apply-study-builder-practice-runtime-update.mjs
