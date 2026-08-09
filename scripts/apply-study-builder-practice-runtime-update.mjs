import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const feedbackMarker = "study-builder-practice-runtime: transient feedback";

async function patch(relativePath, transform) {
  const path = resolve(root, relativePath);
  const source = await readFile(path, "utf8");
  const next = transform(source);
  if (next !== source) await writeFile(path, next, "utf8");
}

function replaceRequired(source, before, after, label) {
  if (source.includes(after)) return source;
  const index = source.indexOf(before);
  if (index < 0) throw new Error(`${label} 적용 위치를 찾지 못했습니다.`);
  if (source.indexOf(before, index + before.length) >= 0) {
    throw new Error(`${label} 적용 위치가 둘 이상입니다.`);
  }
  return `${source.slice(0, index)}${after}${source.slice(index + before.length)}`;
}

function insertAfter(source, anchor, insertion, label) {
  if (source.includes(insertion.trim())) return source;
  const index = source.indexOf(anchor);
  if (index < 0) throw new Error(`${label} 적용 위치를 찾지 못했습니다.`);
  return `${source.slice(0, index + anchor.length)}${insertion}${source.slice(index + anchor.length)}`;
}

await patch("prototype/src/main.jsx", (source) => {
  if (source.includes('import "./practice/runtime-fixes.css";')) return source;
  const anchor = 'import "./practice/practice-agent.css";\n';
  return replaceRequired(
    source,
    anchor,
    `${anchor}import "./practice/runtime-fixes.css";\n`,
    "실습 런타임 스타일 import",
  );
});

await patch("prototype/src/hooks/useWorkspaceEditor.js", (source) => {
  let next = source;
  if (!next.includes(feedbackMarker)) {
    const effect = `\n  // ${feedbackMarker}\n  useEffect(() => {\n    if (message === null || error !== null) return undefined\n    const timer = window.setTimeout(() => setMessage(null), 4200)\n    return () => window.clearTimeout(timer)\n  }, [message, error])\n`;
    next = insertAfter(
      next,
      `  useEffect(() => {\n    dirtyChangeRef.current?.(dirty)\n  }, [dirty])\n`,
      effect,
      "작업공간 성공 메시지 자동 닫기",
    );
  }
  if (!next.includes("clearFeedback:")) {
    next = replaceRequired(
      next,
      `    message,\n    error,\n    connect,`,
      `    message,\n    error,\n    clearFeedback: () => {\n      setMessage(null)\n      setError(null)\n    },\n    connect,`,
      "작업공간 피드백 닫기 API",
    );
  }
  return next;
});

await patch("prototype/src/state/learning-state.js", (source) => {
  let next = source;
  const broadenedStart = `    case "START_ASSISTANT":\n      return state.agent !== "closed" && state.assistant === "inactive"\n        ? accepted(state, { assistant: "streaming", agent: "summary" })\n        : rejected(state);`;
  if (!next.includes(broadenedStart)) {
    next = replaceRequired(
      next,
      `    case "START_ASSISTANT":\n      return state.agent === "summary" && state.assistant === "inactive"\n        ? accepted(state, { assistant: "streaming" })\n        : rejected(state);`,
      broadenedStart,
      "AI 후속 질문 상태 전이",
    );
  }
  if (!next.includes('case "OPEN_TERMINAL"')) {
    next = replaceRequired(
      next,
      `    case "REQUEST_RUN":`,
      `    case "OPEN_TERMINAL":\n      return state.terminal === "inactive"\n        ? accepted(state, { terminal: "active" })\n        : accepted(state, {});\n    case "CLOSE_TERMINAL":\n      return accepted(state, { terminal: "inactive" });\n    case "REQUEST_RUN":`,
      "상호작용 터미널 상태 전이",
    );
  }
  return next;
});

await patch("prototype/electron/ipc/validate.ts", (source) => {
  let next = source;
  if (!next.includes("export function validateTerminalInput")) {
    next = replaceRequired(
      next,
      `export function validateTerminalResize(`,
      `export function validateTerminalInput(\n  value: unknown,\n): Result<{ readonly sessionId: string; readonly data: string }> {\n  const record = exactRecord(value, ["sessionId", "data"])\n  if (!record.ok) return record\n  const sessionId = identifier(record.value["sessionId"])\n  const data = boundedBytes(record.value["data"], 1, 64 * 1_024)\n  if (!sessionId.ok || !data.ok) return failure("INVALID_INPUT")\n  return success({ sessionId: sessionId.value, data: data.value })\n}\n\nexport function validateTerminalResize(`,
      "터미널 입력 검증 함수",
    );
  }
  if (!next.includes('"terminal.input": validateTerminalInput')) {
    next = replaceRequired(
      next,
      `  "terminal.start": validateTerminalStart,\n  "terminal.resize": validateTerminalResize,`,
      `  "terminal.start": validateTerminalStart,\n  "terminal.input": validateTerminalInput,\n  "terminal.resize": validateTerminalResize,`,
      "터미널 입력 validator 등록",
    );
  }
  return next;
});

await patch("prototype/electron/ipc/register-handlers.ts", (source) => {
  let next = source;
  if (!next.includes('"terminal.input": "sb:terminal:input"')) {
    next = replaceRequired(
      next,
      `  "terminal.start": "sb:terminal:start",\n  "terminal.resize": "sb:terminal:resize",`,
      `  "terminal.start": "sb:terminal:start",\n  "terminal.input": "sb:terminal:input",\n  "terminal.resize": "sb:terminal:resize",`,
      "터미널 입력 IPC 채널",
    );
  }
  if (!next.includes('  "terminal.input",')) {
    next = replaceRequired(
      next,
      `  "terminal.start",\n  "terminal.resize",`,
      `  "terminal.start",\n  "terminal.input",\n  "terminal.resize",`,
      "터미널 입력 IPC 멤버",
    );
  }
  if (!next.includes('"terminal.input": INPUT_VALIDATORS["terminal.input"]')) {
    next = replaceRequired(
      next,
      `  "terminal.start": INPUT_VALIDATORS["terminal.start"],\n  "terminal.resize": INPUT_VALIDATORS["terminal.resize"],`,
      `  "terminal.start": INPUT_VALIDATORS["terminal.start"],\n  "terminal.input": INPUT_VALIDATORS["terminal.input"],\n  "terminal.resize": INPUT_VALIDATORS["terminal.resize"],`,
      "터미널 입력 IPC validator",
    );
  }
  return next;
});

await patch("prototype/electron/services/create-services.ts", (source) => {
  if (source.includes('terminalHandlers?.handlers["terminal.input"]')) return source;
  return replaceRequired(
    source,
    `      "terminal.start": terminalHandlers?.handlers["terminal.start"] ?? handler,\n      "terminal.resize": terminalHandlers?.handlers["terminal.resize"] ?? handler,`,
    `      "terminal.start": terminalHandlers?.handlers["terminal.start"] ?? handler,\n      "terminal.input": terminalHandlers?.handlers["terminal.input"] ?? handler,\n      "terminal.resize": terminalHandlers?.handlers["terminal.resize"] ?? handler,`,
    "터미널 입력 서비스 등록",
  );
});

await patch("prototype/electron/preload.cts", (source) => {
  if (source.includes('input: (input: unknown) => ipcRenderer.invoke("sb:terminal:input"')) {
    return source;
  }
  return replaceRequired(
    source,
    `    start: startTerminal,\n    resize: (input: unknown) => ipcRenderer.invoke("sb:terminal:resize", input),`,
    `    start: startTerminal,\n    input: (input: unknown) => ipcRenderer.invoke("sb:terminal:input", input),\n    resize: (input: unknown) => ipcRenderer.invoke("sb:terminal:resize", input),`,
    "터미널 입력 preload API",
  );
});

await patch("prototype/src/electron-api.d.ts", (source) => {
  let next = source;
  if (!next.includes("readonly input: (input: { readonly sessionId: string; readonly data: string })")) {
    next = replaceRequired(
      next,
      `    readonly start: (input: { readonly approvalToken: string; readonly cols: number; readonly rows: number }) => Promise<IpcResult<{ readonly sessionId: string }>>\n    readonly resize:`,
      `    readonly start: (input: { readonly approvalToken: string; readonly cols: number; readonly rows: number }) => Promise<IpcResult<{ readonly sessionId: string }>>\n    readonly input: (input: { readonly sessionId: string; readonly data: string }) => Promise<IpcResult<{ readonly sessionId: string; readonly accepted: true }>>\n    readonly resize:`,
      "터미널 입력 renderer 타입",
    );
  }
  if (!next.includes("readonly relatedFiles:")) {
    next = replaceRequired(
      next,
      `  readonly terminal: {\n    readonly byteCount: number\n    readonly truncated: boolean\n  }\n}`,
      `  readonly relatedFiles: readonly {\n    readonly relativePath: string\n    readonly byteCount: number\n    readonly includedByteCount: number\n    readonly revision: number\n    readonly truncated: boolean\n  }[]\n  readonly history: {\n    readonly messageCount: number\n    readonly byteCount: number\n  }\n  readonly terminal: {\n    readonly byteCount: number\n    readonly truncated: boolean\n    readonly included: boolean\n  }\n}`,
      "확장된 AI 문맥 타입",
    );
  }
  return next;
});

await patch("prototype/electron/main.mts", (source) => {
  if (source.includes("terminalService.contextSummary(ownerId)")) return source;
  return replaceRequired(
    source,
    "terminalSummary: (ownerId) => terminalService.latestSummary(ownerId),",
    "terminalSummary: (ownerId) => terminalService.contextSummary(ownerId),",
    "실행 중 터미널 문맥 연결",
  );
});

await patch("prototype/tests/e2e/shell.spec.ts", (source) => {
  let next = source
    .replace("only 43 capabilities exist", "only 44 capabilities exist")
    .replace("only 42 capabilities exist", "only 44 capabilities exist");
  if (!next.includes('"terminal.input"')) {
    next = replaceRequired(
      next,
      `        "terminal.approve", "terminal.cancel", "terminal.onData", "terminal.onExit", "terminal.resize", "terminal.start",`,
      `        "terminal.approve", "terminal.cancel", "terminal.input", "terminal.onData", "terminal.onExit", "terminal.resize", "terminal.start",`,
      "shell capability 목록",
    );
  }
  return next;
});

await patch("prototype/electron/ipc/contracts.cts", (source) => {
  let next = source;
  if (!next.includes('member: "terminal.input"')) {
    next = replaceRequired(
      next,
      '  { member: "terminal.start", channel: "sb:terminal:start", kind: "invoke", payload: ["approvalToken", "cols", "rows"], success: ["sessionId"], prerequisite: "matching unexpired one-use approval", failures: ["INVALID_INPUT", "PERMISSION_DENIED", "CONFLICT", "PROCESS_ERROR"], cancellation: "none" },\n',
      '  { member: "terminal.start", channel: "sb:terminal:start", kind: "invoke", payload: ["approvalToken", "cols", "rows"], success: ["sessionId"], prerequisite: "matching unexpired one-use approval", failures: ["INVALID_INPUT", "PERMISSION_DENIED", "CONFLICT", "PROCESS_ERROR"], cancellation: "none" },\n  { member: "terminal.input", channel: "sb:terminal:input", kind: "invoke", payload: ["sessionId", "data"], success: ["sessionId", "accepted"], prerequisite: "owned interactive terminal session", failures: ["INVALID_INPUT", "PERMISSION_DENIED", "PROCESS_ERROR"], cancellation: "none" },\n',
      "터미널 입력 계약",
    );
  }
  if (!next.includes("terminalInputBytes:")) {
    next = replaceRequired(
      next,
      "  terminalArg: 1_024,\n",
      "  terminalArg: 1_024,\n  terminalInputBytes: 64 * 1_024,\n",
      "터미널 입력 크기 계약",
    );
  }
  return next;
});

await patch("prototype/tests/unit/ipc-contracts.test.ts", (source) => {
  let next = source;
  if (!next.includes('["terminal.input", "sb:terminal:input"')) {
    next = replaceRequired(
      next,
      '  ["terminal.start", "sb:terminal:start", ["approvalToken", "cols", "rows"], ["sessionId"]],\n',
      '  ["terminal.start", "sb:terminal:start", ["approvalToken", "cols", "rows"], ["sessionId"]],\n  ["terminal.input", "sb:terminal:input", ["sessionId", "data"], ["sessionId", "accepted"]],\n',
      "터미널 입력 예상 계약",
    );
  }
  if (!next.includes('["terminal.input", "owned interactive terminal session"')) {
    next = replaceRequired(
      next,
      '  ["terminal.start", "matching unexpired one-use approval", ["INVALID_INPUT", "PERMISSION_DENIED", "CONFLICT", "PROCESS_ERROR"], "none"],\n',
      '  ["terminal.start", "matching unexpired one-use approval", ["INVALID_INPUT", "PERMISSION_DENIED", "CONFLICT", "PROCESS_ERROR"], "none"],\n  ["terminal.input", "owned interactive terminal session", ["INVALID_INPUT", "PERMISSION_DENIED", "PROCESS_ERROR"], "none"],\n',
      "터미널 입력 예상 정책",
    );
  }
  next = next
    .replace("expect(new Set(channels).size).toBe(44)", "expect(new Set(channels).size).toBe(45)")
    .replace("toHaveLength(39)", "toHaveLength(40)")
    .replace("expect(policyCount).toBe(44)", "expect(policyCount).toBe(45)");
  if (!next.includes("terminalInputBytes: 65_536")) {
    next = replaceRequired(
      next,
      "      terminalArg: 1_024,\n",
      "      terminalArg: 1_024,\n      terminalInputBytes: 65_536,\n",
      "터미널 입력 바운드 예상값",
    );
  }
  return next;
});

console.log("Study Builder 실습 런타임 통합 수정본을 적용했습니다.");
console.log("검증: cd prototype && npm run typecheck && npm test && npm run build:desktop");
