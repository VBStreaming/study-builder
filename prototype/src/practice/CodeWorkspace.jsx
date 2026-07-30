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

function fileName(relativePath) {
  return relativePath.split("/").at(-1) ?? relativePath
}

function EditorTabBar({
  tabs,
  activePath,
  pending,
  onSelect,
  onClose,
  onSave,
}) {
  const tabListRef = useRef(null)
  const tabRefs = useRef(new Map())
  const activeTab = tabs.find((tab) => tab.relativePath === activePath) ?? null
  const activeDirty = activeTab !== null && activeTab.content !== activeTab.savedContent
  const focusActiveAfterCloseRef = useRef(false)

  useEffect(() => {
    const activeElement = tabRefs.current.get(activePath)
    activeElement?.scrollIntoView({
      behavior: "auto",
      block: "nearest",
      inline: "nearest",
    })
    if (focusActiveAfterCloseRef.current) {
      focusActiveAfterCloseRef.current = false
      activeElement?.focus()
    }
  }, [activePath, tabs.length])

  const selectAt = (index) => {
    const next = tabs[index]
    if (next === undefined) return
    onSelect(next.relativePath)
    tabRefs.current.get(next.relativePath)?.focus()
  }

  const requestClose = (relativePath) => {
    if (pending) return
    focusActiveAfterCloseRef.current = true
    void Promise.resolve(onClose(relativePath)).then(
      (closed) => {
        if (!closed) focusActiveAfterCloseRef.current = false
      },
      () => {
        focusActiveAfterCloseRef.current = false
      },
    )
  }

  const handleTabKeyDown = (event, index, relativePath) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault()
      selectAt(index === 0 ? tabs.length - 1 : index - 1)
      return
    }
    if (event.key === "ArrowRight") {
      event.preventDefault()
      selectAt(index === tabs.length - 1 ? 0 : index + 1)
      return
    }
    if (event.key === "Home") {
      event.preventDefault()
      selectAt(0)
      return
    }
    if (event.key === "End") {
      event.preventDefault()
      selectAt(tabs.length - 1)
      return
    }
    if (
      event.key === "Delete"
      || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "w")
    ) {
      event.preventDefault()
      requestClose(relativePath)
    }
  }

  const handleWheel = (event) => {
    const list = tabListRef.current
    if (
      list === null
      || list.scrollWidth <= list.clientWidth
      || Math.abs(event.deltaX) >= Math.abs(event.deltaY)
    ) return
    event.preventDefault()
    list.scrollLeft += event.deltaY
  }

  return (
    <div className="editor-tabbar">
      <div
        ref={tabListRef}
        className="editor-tabs"
        role="tablist"
        aria-label="열린 파일"
        onWheel={handleWheel}
      >
        {tabs.map((tab, index) => {
          const selected = tab.relativePath === activePath
          const dirty = tab.content !== tab.savedContent
          const name = fileName(tab.relativePath)
          const status = tab.conflict ? "충돌" : dirty ? "수정됨" : "저장됨"
          return (
            <div
              key={tab.relativePath}
              className={`editor-tab ${selected ? "selected" : ""}`}
              role="presentation"
            >
              <button
                ref={(element) => {
                  if (element === null) tabRefs.current.delete(tab.relativePath)
                  else tabRefs.current.set(tab.relativePath, element)
                }}
                type="button"
                className="editor-tab-select"
                role="tab"
                aria-selected={selected}
                aria-label={`${tab.relativePath}, ${status}`}
                tabIndex={selected ? 0 : -1}
                title={tab.relativePath}
                onClick={() => onSelect(tab.relativePath)}
                onKeyDown={(event) =>
                  handleTabKeyDown(event, index, tab.relativePath)}
              >
                <FileCode2 size={14} aria-hidden="true" />
                <span className="editor-tab-label">{name}</span>
                {tab.conflict ? (
                  <AlertTriangle
                    className="editor-tab-conflict"
                    size={13}
                    aria-label="외부 변경 충돌"
                  />
                ) : dirty ? (
                  <span className="editor-tab-dirty" aria-label="수정됨" />
                ) : null}
              </button>
              <button
                type="button"
                className="editor-tab-close"
                aria-label={`${tab.relativePath} 탭 닫기`}
                title={`${tab.relativePath} 닫기`}
                disabled={pending}
                onClick={(event) => {
                  event.stopPropagation()
                  requestClose(tab.relativePath)
                }}
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
          )
        })}
        {tabs.length === 0 ? (
          <span className="editor-tabs-empty">열린 파일 없음</span>
        ) : null}
      </div>
      <button
        type="button"
        className="editor-save"
        disabled={!activeDirty || activeTab?.conflict || pending}
        onClick={onSave}
      >
        <Save size={14} /> 저장
      </button>
    </div>
  )
}

function CodeEditor({
  tabs,
  activePath,
  file,
  conflict,
  pending,
  onSelectTab,
  onCloseTab,
  onChange,
  onSave,
  onReload,
}) {
  const saveRef = useRef(onSave)
  saveRef.current = onSave

  return (
    <div className={`code-editor ${file === null ? "editor-empty" : ""} ${conflict ? "has-conflict" : ""}`}>
      <EditorTabBar
        tabs={tabs}
        activePath={activePath}
        pending={pending}
        onSelect={onSelectTab}
        onClose={onCloseTab}
        onSave={onSave}
      />
      {file === null ? (
        <div>
          <FileCode2 size={22} />
          <strong>편집할 텍스트 파일을 선택하세요.</strong>
          <span>파일을 열면 상단 탭에 누적되며, 탭을 전환해도 편집 내용이 유지됩니다.</span>
        </div>
      ) : (
        <>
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
        </>
      )}
    </div>
  );
}

function CommandApproval({ onConfirm, onCancel }) {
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

function TerminalOutput({ output }) {
  const host = useRef(null)
  const terminal = useRef(null)
  const written = useRef(0)

  useEffect(() => {
    if (host.current === null) return undefined
    const instance = new Terminal({
      cols: 120,
      rows: 30,
      convertEol: true,
      disableStdin: true,
      fontFamily: "var(--font-mono)",
      fontSize: 12,
      theme: { background: "#fffdf8", foreground: "#3f342d" },
    })
    instance.open(host.current)
    terminal.current = instance
    return () => {
      instance.dispose()
      terminal.current = null
      written.current = 0
    }
  }, [])

  useEffect(() => {
    const next = output.slice(written.current)
    if (next.length === 0 || terminal.current === null) return
    terminal.current.write(next)
    written.current = output.length
  }, [output])

  return <div className="terminal-xterm" ref={host} aria-label="터미널 출력" />
}

function TerminalContent({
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
          <strong>PostControllerTest 실행 중</strong>
          <code>{command.display}</code>
          <ActionButton onClick={onCancel}>중지</ActionButton>
        </div>
        <TerminalOutput output={output} />
      </div>
    );
  }

  if (testState === "failed") {
    return (
      <div className="terminal-result failed" role="status">
        <div>
          <strong><CircleX size={15} /> 테스트 결과 · 실패</strong>
          {error ? <p role="alert">{error}</p> : null}
          <TerminalOutput output={output} />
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
        <TerminalOutput output={output} />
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
  tabs,
  activePath,
  file,
  conflict,
  pending,
  onSelectTab,
  onCloseTab,
  onFileChange,
  onSaveFile,
  onReloadFile,
  bottomState,
  testState,
  terminalOutput,
  terminalError,
  onApproveRun,
  onCancelRun,
  onCancelTerminal,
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
        tabs={tabs}
        activePath={activePath}
        file={file}
        conflict={conflict}
        pending={pending}
        onSelectTab={onSelectTab}
        onCloseTab={onCloseTab}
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
            output={terminalOutput}
            error={terminalError}
            onCancel={onCancelTerminal}
            onFindCause={onFindCause}
            onRerun={onRunTest}
            onSaveNote={onSaveNote}
          />
        ) : null}
      </section>
    </section>
  );
}
