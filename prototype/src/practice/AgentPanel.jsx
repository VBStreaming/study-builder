import {
  ArrowRight,
  Bot,
  Check,
  LoaderCircle,
  RotateCcw,
  X,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { ActionButton, IconAction, StatusLabel } from "../ui/UiPrimitives.jsx";
import { assistantMarkdownBlocks } from "./assistant-markdown.js";

function InlineMarkdown({ children }) {
  return children.split(/(\*\*[^*]+\*\*|`[^`]+`)/gu).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

function AssistantMarkdown({ content }) {
  return (
    <div className="assistant-markdown" aria-live="polite">
      {assistantMarkdownBlocks(content).map((block, index) => {
        if (block.type === "code") {
          return <pre key={index}><code>{block.content}</code></pre>;
        }
        if (block.type === "unordered-list" || block.type === "ordered-list") {
          const List = block.type === "ordered-list" ? "ol" : "ul";
          return (
            <List key={index}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}><InlineMarkdown>{item}</InlineMarkdown></li>
              ))}
            </List>
          );
        }
        if (block.type === "heading") {
          return <h3 key={index}><InlineMarkdown>{block.content}</InlineMarkdown></h3>;
        }
        return <p key={index}><InlineMarkdown>{block.content}</InlineMarkdown></p>;
      })}
    </div>
  );
}

function AgentContextSummary({ preview, file }) {
  const manifest = preview?.manifest;
  return (
    <div className="agent-context">
      <strong>전송할 문맥 미리보기</strong>
      <dl>
        <div><dt>현재 페이지</dt><dd>{manifest?.page ?? "선택된 챕터"}</dd></div>
        <div><dt>현재 단계</dt><dd>{manifest?.step ?? "현재 실습"}</dd></div>
        <div>
          <dt>선택 파일</dt>
          <dd>{manifest?.file.relativePath ?? file?.relativePath ?? "선택된 파일 없음"}</dd>
        </div>
        <div>
          <dt>파일 크기</dt>
          <dd>{manifest ? `${manifest.file.byteCount.toLocaleString()} bytes` : "확인 중"}</dd>
        </div>
        <div>
          <dt>터미널 요약</dt>
          <dd>{manifest ? `${manifest.terminal.byteCount.toLocaleString()} bytes` : "확인 중"}</dd>
        </div>
        <div>
          <dt>전체 전송량</dt>
          <dd>{preview ? `${preview.byteCount.toLocaleString()} / 131,072 bytes` : "확인 중"}</dd>
        </div>
      </dl>
    </div>
  );
}

function DiffView({ file, proposal, onApply, onCancel }) {
  const before = file?.content ?? "";
  const replacement = proposal?.replacement ?? "";
  return (
    <div className="agent-diff" aria-label="Diff Review">
      <div className="agent-diff-heading">
        <span>변경 파일</span>
        <strong>{proposal?.relativePath}</strong>
      </div>
      <p>이 변경은 디스크가 아니라 현재 편집기 버퍼에만 적용됩니다.</p>
      <pre aria-label="코드 변경 비교">
        <span className="removed">− {before}</span>
        <span className="added">+ {replacement}</span>
      </pre>
      <div className="agent-diff-actions">
        <ActionButton onClick={onCancel}>취소</ActionButton>
        <ActionButton tone="primary" icon={Check} onClick={onApply}>
          적용
        </ActionButton>
      </div>
    </div>
  );
}

function statusFor(stage) {
  if (stage === "error") return { tone: "error", text: "요청 실패" };
  if (stage === "applied") return { tone: "success", text: "버퍼에 적용됨" };
  if (stage === "streaming") return { tone: "neutral", text: "응답 받는 중" };
  if (stage === "complete" || stage === "diff") {
    return { tone: "success", text: "응답 완료" };
  }
  return { tone: "error", text: "테스트 실패" };
}

export function AgentPanel({
  open,
  stage,
  preview,
  content,
  error,
  proposal,
  file,
  onOpen,
  onClose,
  onConfirmContext,
  onReviewDiff,
  onApply,
  onCancelDiff,
  onCancelRequest,
  onRerun,
}) {
  const panelRef = useRef(null);
  const previousFocus = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    previousFocus.current = document.activeElement;
    panelRef.current?.focus();
    return () => {
      window.requestAnimationFrame(() => {
        const replacement = document.querySelector(
          '[aria-label="현재 오류 도움 열기"]',
        );
        (replacement ?? previousFocus.current)?.focus?.();
      });
    };
  }, [open]);

  if (!open) {
    return (
      <aside className="agent-rail" aria-label="AI Agent">
        <IconAction label="현재 오류 도움 열기" onClick={onOpen}>
          <Bot size={17} />
        </IconAction>
      </aside>
    );
  }

  const status = statusFor(stage);
  return (
    <aside
      ref={panelRef}
      tabIndex={-1}
      className="agent-panel"
      aria-label="현재 오류에 연결된 도움"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        if (stage === "streaming") onCancelRequest();
        onClose();
      }}
    >
      <header>
        <div>
          <span>현재 오류에 연결된 도움</span>
          <StatusLabel tone={status.tone} compact>{status.text}</StatusLabel>
        </div>
        <IconAction label="Agent 패널 닫기" onClick={onClose}>
          <X size={17} />
        </IconAction>
      </header>
      <div className="agent-scroll">
        <AgentContextSummary preview={preview} file={file} />
        {stage === "loadingPreview" ? (
          <section className="agent-hint" role="status">
            <span><LoaderCircle size={14} /> 안전한 문맥을 확인하는 중</span>
          </section>
        ) : null}
        {stage === "preview" ? (
          <div className="agent-actions">
            <span>확인 전에는 어떤 문맥도 제공자에게 전송되지 않습니다.</span>
            <ActionButton tone="primary" onClick={onConfirmContext}>
              이 문맥으로 질문하기 <ArrowRight size={14} />
            </ActionButton>
          </div>
        ) : null}
        {content ? (
          <section className="error-explanation" aria-label="AI 응답">
            <span>오류 설명</span>
            <AssistantMarkdown content={content} />
          </section>
        ) : null}
        {stage === "streaming" ? (
          <div className="agent-actions">
            <ActionButton onClick={onCancelRequest}>응답 중지</ActionButton>
          </div>
        ) : null}
        {stage === "complete" && proposal ? (
          <div className="agent-actions">
            <ActionButton tone="primary" onClick={onReviewDiff}>
              수정안 검토 <ArrowRight size={14} />
            </ActionButton>
          </div>
        ) : null}
        {stage === "diff" ? (
          <DiffView
            file={file}
            proposal={proposal}
            onApply={onApply}
            onCancel={onCancelDiff}
          />
        ) : null}
        {stage === "applied" ? (
          <section className="agent-applied" role="status">
            <strong><Check size={15} /> 편집기 버퍼에 적용했습니다</strong>
            <p>디스크에는 아직 저장되지 않았습니다. 편집기의 저장을 별도로 확인하세요.</p>
            <ActionButton tone="primary" icon={RotateCcw} onClick={onRerun}>
              테스트 다시 실행
            </ActionButton>
          </section>
        ) : null}
        {stage === "error" ? (
          <section className="agent-error" role="alert">{error}</section>
        ) : null}
        <p className="agent-policy">
          Agent는 승인 없이 파일을 수정하거나 명령을 실행하지 않습니다.
        </p>
      </div>
    </aside>
  );
}
