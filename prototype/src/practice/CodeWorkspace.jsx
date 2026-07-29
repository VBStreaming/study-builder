import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  CircleX,
  FileCode2,
  Play,
  RefreshCcw,
  Save,
  TerminalSquare,
  TestTube2,
  X,
} from "lucide-react";
import { useRef } from "react";
import { Editor, loader } from "@monaco-editor/react";
import * as monaco from "monaco-editor/editor/editor.api.js";
import EditorWorker from "monaco-editor/editor/editor.worker.js?worker";
import JsonWorker from "monaco-editor/language/json/json.worker.js?worker";
import "monaco-editor/language/json/monaco.contribution.js";
import "monaco-editor/languages/definitions/cpp/register.js";
import "monaco-editor/languages/definitions/css/register.js";
import "monaco-editor/languages/definitions/go/register.js";
import "monaco-editor/languages/definitions/html/register.js";
import "monaco-editor/languages/definitions/java/register.js";
import "monaco-editor/languages/definitions/javascript/register.js";
import "monaco-editor/languages/definitions/kotlin/register.js";
import "monaco-editor/languages/definitions/markdown/register.js";
import "monaco-editor/languages/definitions/python/register.js";
import "monaco-editor/languages/definitions/rust/register.js";
import "monaco-editor/languages/definitions/shell/register.js";
import "monaco-editor/languages/definitions/sql/register.js";
import "monaco-editor/languages/definitions/typescript/register.js";
import "monaco-editor/languages/definitions/xml/register.js";
import "monaco-editor/languages/definitions/yaml/register.js";
import {
  command,
} from "./practiceData.js";
import { ActionButton, IconAction } from "../ui/UiPrimitives.jsx";
import { ResizeHandle } from "./ResizeHandle.jsx";

globalThis.MonacoEnvironment = {
  getWorker: (_workerId, label) =>
    label === "json" ? new JsonWorker() : new EditorWorker(),
}
loader.config({ monaco })

export function languageForPath(relativePath) {
  const extension = relativePath?.split(".").at(-1)?.toLowerCase()
  return {
    c: "c",
    cpp: "cpp",
    css: "css",
    go: "go",
    html: "html",
    java: "java",
    js: "javascript",
    json: "json",
    jsx: "javascript",
    kt: "kotlin",
    md: "markdown",
    py: "python",
    rs: "rust",
    sh: "shell",
    sql: "sql",
    ts: "typescript",
    tsx: "typescript",
    xml: "xml",
    yaml: "yaml",
    yml: "yaml",
  }[extension] ?? "plaintext"
}

function CodeEditor({
  file,
  dirty,
  conflict,
  pending,
  onChange,
  onSave,
  onReload,
}) {
  const saveRef = useRef(onSave)
  saveRef.current = onSave

  if (!file) {
    return (
      <div className="code-editor editor-empty">
        <div className="editor-tabbar" />
        <div>
          <FileCode2 size={22} />
          <strong>편집할 텍스트 파일을 선택하세요.</strong>
          <span>바이너리, 비밀 파일, 2 MiB를 넘는 파일은 열지 않습니다.</span>
        </div>
      </div>
    )
  }

  return (
    <div className={`code-editor ${conflict ? "has-conflict" : ""}`}>
      <div className="editor-tabbar">
        <button type="button" className="selected" title={file.relativePath}>
          <FileCode2 size={14} />
          {file.relativePath.split("/").at(-1)}
          {dirty ? <i aria-label="수정됨">M</i> : null}
        </button>
        <button
          type="button"
          className="editor-save"
          disabled={!dirty || conflict || pending}
          onClick={onSave}
        >
          <Save size={14} /> 저장
        </button>
      </div>
      {conflict ? (
        <div className="editor-conflict" role="alert">
          <AlertTriangle size={14} />
          <span>외부 변경과 충돌했습니다. 편집 내용은 유지되며 저장은 잠겼습니다.</span>
          <button type="button" onClick={onReload}>
            <RefreshCcw size={13} /> 다시 불러오기
          </button>
        </div>
      ) : null}
      <Editor
        path={file.relativePath}
        value={file.content}
        language={languageForPath(file.relativePath)}
        theme="vs"
        loading={<span className="editor-loading">편집기를 불러오는 중…</span>}
        onChange={(value) => onChange(value ?? "")}
        onMount={(editor, monaco) => {
          editor.addCommand(
            monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS,
            () => saveRef.current(),
          )
        }}
        options={{
          ariaLabel: `${file.relativePath} 코드 편집기`,
          accessibilitySupport: "on",
          automaticLayout: true,
          fontFamily: "var(--font-mono)",
          fontSize: 13,
          lineHeight: 22,
          minimap: { enabled: false },
          padding: { top: 18 },
          renderWhitespace: "selection",
          scrollBeyondLastLine: false,
          tabSize: 2,
          wordWrap: "off",
        }}
      />
    </div>
  );
}

function CommandApproval({ onConfirm, onCancel }) {
  return (
    <div className="command-approval">
      <div>
        <span>실행하려는 명령</span>
        <code>{command}</code>
        <p>프로젝트 테스트를 실행하며 파일을 직접 수정하지 않습니다.</p>
      </div>
      <div>
        <ActionButton onClick={onCancel}>취소</ActionButton>
        <ActionButton tone="primary" icon={Play} onClick={onConfirm}>
          실행
        </ActionButton>
      </div>
    </div>
  );
}

function TerminalContent({ testState, onFindCause, onRerun, onSaveNote }) {
  if (testState === "running") {
    return (
      <div className="terminal-running" role="status">
        <span className="terminal-loader" />
        <div>
          <strong>PostControllerTest 실행 중</strong>
          <code>{command}</code>
        </div>
      </div>
    );
  }

  if (testState === "failed") {
    return (
      <div className="terminal-result failed" role="status">
        <div>
          <strong><CircleX size={15} /> 테스트 결과 · 실패</strong>
          <pre>{`Expected status: 201\nActual status: 404\nPOST /posts\n\nPostControllerTest  FAILED`}</pre>
        </div>
        <ActionButton tone="primary" icon={Bot} onClick={onFindCause}>
          AI와 원인 찾기
        </ActionButton>
      </div>
    );
  }

  return (
    <div className="terminal-result passed" role="status">
      <div>
        <strong><CheckCircle2 size={15} /> 테스트 결과 · 통과</strong>
        <pre>{`PostControllerTest  PASSED\n1 test completed\nBUILD SUCCESSFUL`}</pre>
      </div>
      <div>
        <ActionButton icon={Play} onClick={onRerun}>다시 실행</ActionButton>
        <ActionButton tone="primary" onClick={onSaveNote}>
          이번 오류를 노트로 저장
        </ActionButton>
      </div>
    </div>
  );
}

export function CodeWorkspace({
  file,
  dirty,
  conflict,
  pending,
  onFileChange,
  onSaveFile,
  onReloadFile,
  bottomState,
  testState,
  onApproveRun,
  onCancelRun,
  onFindCause,
  onRunTest,
  onSaveNote,
  terminalHeight,
  onTerminalHeightChange,
}) {
  return (
    <section
      className={`code-workspace ${bottomState === "closed" ? "terminal-closed" : ""}`}
      aria-label="코드 작업공간"
    >
      <CodeEditor
        file={file}
        dirty={dirty}
        conflict={conflict}
        pending={pending}
        onChange={onFileChange}
        onSave={onSaveFile}
        onReload={onReloadFile}
      />
      {bottomState !== "closed" ? (
        <ResizeHandle
          orientation="horizontal"
          label="터미널 높이 조절"
          value={terminalHeight}
          min={160}
          max={420}
          direction={-1}
          onResize={onTerminalHeightChange}
        />
      ) : null}
      <section
        className={`bottom-panel ${bottomState === "closed" ? "closed" : ""}`}
        aria-label="터미널과 테스트"
      >
        <header>
          <nav aria-label="하단 패널">
            <button type="button" className="selected">
              <TerminalSquare size={14} /> 터미널
            </button>
            <button type="button"><TestTube2 size={14} /> 테스트</button>
            <button type="button">문제 0</button>
          </nav>
          {bottomState === "closed" ? (
            <ActionButton tone="ghost" icon={Play} onClick={onRunTest}>
              테스트 실행
            </ActionButton>
          ) : (
            <div className="bottom-panel-controls">
              <button type="button" aria-label="패널 접기">
                <ChevronDown size={15} />
              </button>
              <IconAction label="패널 닫기"><X size={15} /></IconAction>
            </div>
          )}
        </header>
        {bottomState === "approval" ? (
          <CommandApproval onConfirm={onApproveRun} onCancel={onCancelRun} />
        ) : null}
        {bottomState === "terminal" ? (
          <TerminalContent
            testState={testState}
            onFindCause={onFindCause}
            onRerun={onRunTest}
            onSaveNote={onSaveNote}
          />
        ) : null}
      </section>
    </section>
  );
}
