import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();

async function patch(relativePath, transform) {
  const path = resolve(root, relativePath);
  const source = await readFile(path, "utf8");
  const next = transform(source);
  if (next !== source) await writeFile(path, next, "utf8");
}

function replaceOnce(source, before, after, label) {
  if (source.includes(after)) return source;
  const index = source.indexOf(before);
  if (index < 0) throw new Error(`${label} 적용 위치를 찾지 못했습니다.`);
  if (source.indexOf(before, index + before.length) >= 0) {
    throw new Error(`${label} 적용 위치가 둘 이상입니다.`);
  }
  return `${source.slice(0, index)}${after}${source.slice(index + before.length)}`;
}

await patch("prototype/src/hooks/useWorkspaceEditor.js", (source) => {
  let next = replaceOnce(
    source,
    "const [pending, setPending] = useState(false)",
    "const [pending, setPending] = useState(Boolean(restorePrevious && workspaceService.isDesktop))",
    "최근 작업공간 복원 대기 상태",
  );
  next = replaceOnce(
    next,
    `if (selected === null) {\n        setMessage(\n          restoring\n            ? "이전에 사용한 실습 폴더를 찾지 못했습니다. 폴더를 다시 선택해 주세요."\n            : "폴더 선택을 취소했습니다.",\n        )\n        return null\n      }`,
    `if (selected === null) {\n        if (restoring) setMessage(null)\n        else setMessage("폴더 선택을 취소했습니다.")\n        return null\n      }`,
    "최근 작업공간 조용한 복원",
  );
  next = replaceOnce(
    next,
    "const create = useCallback(async (kind, relativePath) => {",
    'const create = useCallback(async (kind, relativePath, content = "") => {',
    "새 파일 초기 내용 전달",
  );
  next = replaceOnce(
    next,
    "await workspaceService.createFile(relativePath)",
    "await workspaceService.createFile(relativePath, content)",
    "새 파일 초기 내용 저장",
  );
  return next;
});

await patch("prototype/src/main.jsx", (source) => replaceOnce(
  source,
  'import "./practice/practice-guide-tree.css";\n',
  'import "./practice/practice-guide-tree.css";\nimport "./practice/vscode-explorer.css";\n',
  "Code OSS Explorer 스타일 import",
));

await patch("prototype/src/practice/PracticeScreen.jsx", (source) => {
  let next = replaceOnce(
    source,
    `  onHome,\n  onOpenWiki,\n  onSavedToWiki,`,
    `  onHome,\n  onOpenWiki,\n  onNavigateStep,\n  onSavedToWiki,`,
    "실습 단계 탐색 callback",
  );
  next = replaceOnce(
    next,
    "restorePrevious: position.workspace !== null,",
    "restorePrevious: true,",
    "실습 폴더 항상 복원",
  );
  next = replaceOnce(
    next,
    `          onStepChange={(step) => {\n            onLearningEvent({ type: "RESET_RUN" });\n            void onPositionChange({\n              step: step.id,\n              page: step.pageId,\n              run: null,\n            });\n          }}`,
    `          onStepChange={(step, event) => {\n            if (onNavigateStep) {\n              void onNavigateStep(step, event);\n              return;\n            }\n            onLearningEvent({ type: "RESET_RUN" });\n            void onPositionChange({\n              step: step.id,\n              page: step.pageId,\n              run: null,\n            });\n          }}`,
    "브라우저식 실습 단계 이동",
  );
  next = replaceOnce(
    next,
    `<ProjectFileTree\n            grant={workspace.grant}`,
    `<ProjectFileTree\n            grant={workspace.grant}\n            action={workspaceActions.action}\n            onActionConfirm={workspaceActions.confirm}\n            onActionCancel={workspaceActions.cancel}`,
    "Explorer inline action 전달",
  );
  next = replaceOnce(
    next,
    `            onTrash={workspaceActions.trash}\n            query={fileQuery}`,
    `            onTrash={workspaceActions.trash}\n            onRefresh={workspace.refreshTree}\n            query={fileQuery}`,
    "Explorer 새로 고침 전달",
  );
  next = replaceOnce(
    next,
    "{workspaceActions.action ? (\n        <WorkspaceActionDialog",
    "{workspaceActions.action?.type === \"trash\" ? (\n        <WorkspaceActionDialog",
    "삭제 확인만 dialog 유지",
  );
  return next;
});

console.log("Practice workspace restore and Code OSS Explorer wiring applied.");
