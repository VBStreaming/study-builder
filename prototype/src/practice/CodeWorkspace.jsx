import {
  Bot,
  CheckCircle2,
  ChevronDown,
  CircleX,
  FileCode2,
  Play,
  TerminalSquare,
  TestTube2,
  X,
} from "lucide-react";
import {
  codeAfter,
  codeBefore,
  command,
} from "./practiceData.js";
import { ActionButton, IconAction } from "../ui/UiPrimitives.jsx";
import { ResizeHandle } from "./ResizeHandle.jsx";

function CodeEditor({ applied }) {
  const lines = applied ? codeAfter : codeBefore;
  return (
    <div className="code-editor">
      <div className="editor-tabbar">
        <button type="button" className="selected">
          <FileCode2 size={14} />
          PostController.java
          {applied ? <i aria-label="수정됨">M</i> : null}
        </button>
      </div>
      <div className="editor-scroll" role="region" aria-label="코드 편집기">
        <pre>
          <code>
            {lines.map((line, index) => (
              <span
                key={`${index}-${line}`}
                className={
                  index === 4
                    ? applied
                      ? "changed-line"
                      : "problem-line"
                    : ""
                }
              >
                <b>{index + 1}</b>
                <em>{line || " "}</em>
              </span>
            ))}
          </code>
        </pre>
      </div>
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
  applied,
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
      <CodeEditor applied={applied} />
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
