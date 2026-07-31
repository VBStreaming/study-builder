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
  SquareTerminal,
  TerminalSquare,
  TestTube2,
  X,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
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
import { ActionButton, IconAction } from "../ui/UiPrimitives.jsx";
import { ResizeHandle } from "./ResizeHandle.jsx";
import {
  editorOptionsForPath,
  editorStatusForPath,
  registerJavaSpringEditor,
} from "./java-editor-setup.js";

globalThis.MonacoEnvironment = {
  getWorker: (_workerId, label) =>
    label === "json" ? new JsonWorker() : new EditorWorker(),
};
loader.config({ monaco });
registerJavaSpringEditor(monaco);

export function languageForPath(relativePath) {
  const extension = relativePath?.split(".").at(-1)?.toLowerCase();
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
    kts: "kotlin",
    md: "markdown",
    properties: "properties",
    py: "python",
    rs: "rust",
    sh: "shell",
    sql: "sql",
    ts: "typescript",
    tsx: "typescript",
    xml: "xml",
    yaml: "yaml",
    yml: "yaml",
  }[extension] ?? "plaintext";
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
  const saveRef = useRef(onSave);
  saveRef.current = onSave;
  const editorStatus = editorStatusForPath(file?.relativePath);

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
    );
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
        onMount={(editor, monacoApi) => {
          registerJavaSpringEditor(monacoApi);
          editor.addCommand(
            monacoApi.KeyMod.CtrlCmd | monacoApi.KeyCode.KeyS,
            () => saveRef.current(),
          );
        }}
        options={{
          ...editorOptionsForPath(file.relativePath),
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
          wordWrap: "off",
        }}
      />
      <footer className="editor-statusbar" aria-label="편집기 상태">
        <span>{editorStatus.language}</span>
        {editorStatus.runtime ? <span>{editorStatus.runtime}</span> : null}
        <span>{editorStatus.indentation}</span>
        <span>UTF-8</span>
        <span>LF</span>
      </footer>
    </div>
  );
}

function terminalDimensions(host) {
  const width = Math.max(140, host.clientWidth - 20);
  const height = Math.max(90, host.clientHeight - 20);
  return {
    cols: Math.max(20, Math.min(400, Math.floor(width / 7.2))),
    rows: Math.max(5, Math.min(200, Math.floor(height / 16.5))),
  };
}

function TerminalSurface({
  output,
  interactive = false,
  onInput,
  onResize,
  label = "터미널 출력",
}) {
  const host = useRef(null);
  const terminal = useRef(null);
  const outputRef = useRef("");
  const inputRef = useRef(onInput);
  const resizeRef = useRef(onResize);
  inputRef.current = onInput;
  resizeRef.current = onResize;

  useEffect(() => {
    if (host.current === null) return undefined;
    const instance = new Terminal({
      cols: 120,
      rows: 30,
      convertEol: true,
      cursorBlink: interactive,
      cursorStyle: "bar",
      disableStdin: !interactive,
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      scrollback: 8_000,
      theme: {
        background: "#19201c",
        foreground: "#dce6df",
        cursor: "#8fd0aa",
        selectionBackground: "rgba(143, 208, 170, 0.3)",
        black: "#19201c",
        red: "#f0a49a",
        green: "#8fd0aa",
        yellow: "#e5c07b",
        blue: "#61afef",
        magenta: "#c678dd",
        cyan: "#56b6c2",
        white: "#dce6df",
        brightBlack: "#5c6370",
        brightRed: "#e06c75",
        brightGreen: "#98c379",
        brightYellow: "#d19a66",
        brightBlue: "#61afef",
        brightMagenta: "#c678dd",
        brightCyan: "#56b6c2",
        brightWhite: "#ffffff",
      },
    });
    instance.open(host.current);
    terminal.current = instance;
    outputRef.current = output;
    if (output) instance.write(output);

    const inputSubscription = interactive
      ? instance.onData((data) => inputRef.current?.(data))
      : null;
    let lastDimensions = { cols: 0, rows: 0 };
    const resize = () => {
      if (host.current === null) return;
      const next = terminalDimensions(host.current);
      if (next.cols === lastDimensions.cols && next.rows === lastDimensions.rows) return;
      lastDimensions = next;
      instance.resize(next.cols, next.rows);
      resizeRef.current?.(next.cols, next.rows);
    };
    const observer = typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(resize);
    observer?.observe(host.current);
    resize();
    if (interactive) window.requestAnimationFrame(() => instance.focus());

    return () => {
      observer?.disconnect();
      inputSubscription?.dispose();
      instance.dispose();
      terminal.current = null;
      outputRef.current = "";
    };
  }, [interactive]);

  useEffect(() => {
    const instance = terminal.current;
    if (instance === null || output === outputRef.current) return;
    if (output.startsWith(outputRef.current)) {
      instance.write(output.slice(outputRef.current.length));
    } else {
      instance.reset();
      if (output) instance.write(output);
    }
    outputRef.current = output;
  }, [output]);

  return (
    <div
      className={`terminal-xterm ${interactive ? "interactive" : ""}`}
      ref={host}
      aria-label={label}
      onClick={() => terminal.current?.focus()}
    />
  );
}

function CommandApproval({ command, onConfirm, onCancel }) {
  return (
    <div className="command-approval">
      <div>
        <span>실행하려는 명령</span>
        <code>{command.display}</code>
        <dl className="command-tuple">
          <div><dt>실행 파일</dt><dd><code>{command.executable}</code></dd></div>
          <div><dt>인자</dt><dd><code>{JSON.stringify(command.args)}</code></dd></div>
        </dl>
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

function TestTerminalContent({
  testState,
  output,
  error,
  onCancel,
  onFindCause,
  onRerun,
  onSaveNote,
}) {
  if (testState === "running") {
    return (
      <div className="terminal-running terminal-live" role="status">
        <div className="terminal-live-header">
          <span className="terminal-loader" />
          <strong>Studymate 테스트 실행 중</strong>
          <ActionButton onClick={onCancel}>중지</ActionButton>
        </div>
        <TerminalSurface output={output} />
      </div>
    );
  }

  if (testState === "failed") {
    return (
      <div className="terminal-result failed" role="status">
        <div>
          <strong><CircleX size={15} /> 테스트 결과 · 실패</strong>
          {error ? <p role="alert">{error}</p> : null}
          <TerminalSurface output={output} />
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
        <TerminalSurface output={output} />
      </div>
      <div>
        <ActionButton icon={Play} onClick={onRerun}>다시 실행</ActionButton>
        <ActionButton onClick={onSaveNote}>결과를 노트로 저장</ActionButton>
      </div>
    </div>
  );
}

function InteractiveTerminal({ output, error, onInput, onResize }) {
  return (
    <div className="interactive-terminal" role="region" aria-label="상호작용 터미널">
      <div className="interactive-terminal-heading">
        <span><SquareTerminal size={15} /> 프로젝트 터미널</span>
        <small>현재 실습 폴더에서 실행됩니다.</small>
      </div>
      {error ? <p className="interactive-terminal-error" role="alert">{error}</p> : null}
      <TerminalSurface
        output={output}
        interactive
        onInput={onInput}
        onResize={onResize}
        label="상호작용 가능한 프로젝트 터미널"
      />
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
  runCommand,
  terminalOutput,
  terminalError,
  onApproveRun,
  onCancelRun,
  onCancelTerminal,
  onFindCause,
  onRunTest,
  onSaveNote,
  onOpenShell,
  onTerminalInput,
  onTerminalResize,
  onClosePanel,
  terminalHeight,
  onTerminalHeightChange,
}) {
  const panelOpen = bottomState !== "closed";
  const shellOpen = bottomState === "shell";
  const testOpen = bottomState === "approval" || bottomState === "terminal";

  return (
    <section
      className={`code-workspace ${panelOpen ? "" : "terminal-closed"}`}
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
      {panelOpen ? (
        <ResizeHandle
          orientation="horizontal"
          label="터미널 높이 조절"
          value={terminalHeight}
          min={160}
          max={520}
          direction={-1}
          onResize={onTerminalHeightChange}
        />
      ) : null}
      <section
        className={`bottom-panel ${panelOpen ? "" : "closed"}`}
        aria-label="터미널과 테스트"
      >
        <header>
          <nav aria-label="하단 패널">
            <button
              type="button"
              className={shellOpen ? "selected" : ""}
              onClick={onOpenShell}
            >
              <TerminalSquare size={14} /> 터미널
            </button>
            <button
              type="button"
              className={testOpen ? "selected" : ""}
              onClick={onRunTest}
            >
              <TestTube2 size={14} /> 테스트
            </button>
            <button type="button" disabled aria-disabled="true" title="문제 진단은 Java Language Server 연동 이후 제공됩니다.">
              문제 0
            </button>
          </nav>
          {!panelOpen ? (
            <div className="bottom-panel-closed-actions">
              <ActionButton tone="ghost" icon={TerminalSquare} onClick={onOpenShell}>
                터미널 열기
              </ActionButton>
              <ActionButton tone="ghost" icon={Play} onClick={onRunTest}>
                테스트 실행
              </ActionButton>
            </div>
          ) : (
            <div className="bottom-panel-controls">
              <button type="button" aria-label="패널 접기" onClick={onClosePanel}>
                <ChevronDown size={15} />
              </button>
              <IconAction label="패널 닫기" onClick={onClosePanel}><X size={15} /></IconAction>
            </div>
          )}
        </header>
        {bottomState === "approval" ? (
          <CommandApproval
            command={runCommand}
            onConfirm={onApproveRun}
            onCancel={onCancelRun}
          />
        ) : null}
        {bottomState === "terminal" ? (
          <TestTerminalContent
            testState={testState}
            output={terminalOutput}
            error={terminalError}
            onCancel={onCancelTerminal}
            onFindCause={onFindCause}
            onRerun={onRunTest}
            onSaveNote={onSaveNote}
          />
        ) : null}
        {bottomState === "shell" ? (
          <InteractiveTerminal
            output={terminalOutput}
            error={terminalError}
            onInput={onTerminalInput}
            onResize={onTerminalResize}
          />
        ) : null}
      </section>
    </section>
  );
}
