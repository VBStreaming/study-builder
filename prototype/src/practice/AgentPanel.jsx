import {
  ArrowRight,
  Bot,
  Check,
  LoaderCircle,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { ActionButton, IconAction, StatusLabel } from "../ui/UiPrimitives.jsx";
import { assistantMarkdownBlocks } from "./assistant-markdown.js";

function InlineMarkdown({ children }) {
  return String(children).split(/(\*\*[^*]+\*\*|`[^`]+`)/gu).map((part, index) => {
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
  if (!content) return <p className="assistant-thinking">응답을 작성하고 있습니다…</p>;
  return (
    <div className="assistant-markdown">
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

function AgentContextSummary({ preview, file, relatedPaths, includeTerminal, onIncludeTerminalChange }) {
  const manifest = preview?.manifest;
  const approvedRelated = manifest?.relatedFiles ?? [];
  return (
    <section className="agent-context" aria-label="전송할 학습 문맥">
      <div className="agent-context-heading">
        <strong>전송할 문맥</strong>
        <span>{preview ? `${preview.byteCount.toLocaleString()} / 131,072 bytes` : "미리보기 전"}</span>
      </div>
      <dl>
        <div><dt>현재 페이지</dt><dd>{manifest?.page ?? "선택된 챕터"}</dd></div>
        <div><dt>현재 단계</dt><dd>{manifest?.step ?? "현재 실습"}</dd></div>
        <div>
          <dt>현재 파일</dt>
          <dd>{manifest?.file.relativePath ?? file?.relativePath ?? "선택된 파일 없음"}</dd>
        </div>
      </dl>
      <details className="agent-context-details">
        <summary>추가 문맥 · 관련 파일 {manifest ? approvedRelated.length : relatedPaths.length}개</summary>
        <dl>
          <div>
            <dt>대화 기록</dt>
            <dd>{manifest ? `${manifest.history.messageCount}개 메시지` : "최근 질문 포함"}</dd>
          </div>
        </dl>
        {(manifest ? approvedRelated : relatedPaths.map((relativePath) => ({ relativePath }))).length > 0 ? (
          <ul className="agent-context-files">
            {(manifest ? approvedRelated : relatedPaths.map((relativePath) => ({ relativePath }))).map((item) => (
              <li key={item.relativePath} title={item.relativePath}>
                {item.relativePath}
                {item.truncated ? <span>일부</span> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </details>
      <label className="agent-terminal-context">
        <input
          type="checkbox"
          checked={includeTerminal}
          onChange={(event) => onIncludeTerminalChange(event.target.checked)}
        />
        <span>터미널 결과를 문맥에 포함</span>
        {manifest?.terminal.included ? (
          <small>{manifest.terminal.byteCount.toLocaleString()} bytes</small>
        ) : null}
      </label>
    </section>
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
  if (stage === "error") return { tone: "error", text: "확인 필요" };
  if (stage === "applied") return { tone: "success", text: "버퍼에 적용됨" };
  if (stage === "streaming") return { tone: "neutral", text: "응답 중" };
  if (stage === "loadingPreview") return { tone: "neutral", text: "문맥 확인 중" };
  if (stage === "preview") return { tone: "neutral", text: "전송 전 확인" };
  if (stage === "complete" || stage === "diff") {
    return { tone: "success", text: "계속 질문 가능" };
  }
  return { tone: "neutral", text: "질문 준비" };
}

const QUICK_QUESTIONS = [
  "현재 파일의 역할과 호출 흐름을 설명해 주세요.",
  "관련 파일과 연결해서 다음 구현 순서를 알려주세요.",
  "현재 코드에서 실수하기 쉬운 부분을 찾아주세요.",
  "테스트 또는 터미널 결과가 있다면 원인을 분석해 주세요.",
];

function Conversation({ messages }) {
  if (messages.length === 0) {
    return (
      <section className="agent-empty-conversation">
        <MessageCircleQuestion size={20} aria-hidden="true" />
        <strong>현재 코드에 대해 자유롭게 질문하세요.</strong>
        <p>선택한 파일과 관련 Java·Spring 파일을 함께 확인한 뒤 답변합니다.</p>
      </section>
    );
  }
  return (
    <section className="agent-conversation" aria-label="AI 대화">
      {messages.map((message) => (
        <article key={message.id} className={`agent-message ${message.role}`}>
          <span>{message.role === "user" ? "나" : "AI"}</span>
          {message.role === "assistant" ? (
            <AssistantMarkdown content={message.content} />
          ) : (
            <p>{message.content}</p>
          )}
        </article>
      ))}
    </section>
  );
}

export function AgentPanel({
  open,
  stage,
  preview,
  messages,
  draft,
  error,
  proposal,
  file,
  relatedPaths,
  includeTerminal,
  onIncludeTerminalChange,
  onDraftChange,
  onPrepareQuestion,
  onOpen,
  onClose,
  onConfirmContext,
  onReviewDiff,
  onApply,
  onCancelDiff,
  onCancelRequest,
  onRerun,
  onResetConversation,
}) {
  const panelRef = useRef(null);
  const inputRef = useRef(null);
  const previousFocus = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    previousFocus.current = document.activeElement;
    panelRef.current?.focus();
    return () => {
      window.requestAnimationFrame(() => {
        const replacement = document.querySelector('[aria-label="AI 도움 열기"]');
        (replacement ?? previousFocus.current)?.focus?.();
      });
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      if (stage === "streaming") onCancelRequest();
      onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onCancelRequest, onClose, open, stage]);

  useEffect(() => {
    if (open && (stage === "summary" || stage === "complete" || stage === "error")) {
      inputRef.current?.focus();
    }
  }, [open, stage]);

  if (!open) {
    return (
      <aside className="agent-rail" aria-label="AI Agent">
        <IconAction label="AI 도움 열기" onClick={onOpen}>
          <Bot size={17} />
        </IconAction>
      </aside>
    );
  }

  const status = statusFor(stage);
  const canPrepare = draft.trim() !== "" && stage !== "streaming" && stage !== "loadingPreview";

  return (
    <aside
      ref={panelRef}
      tabIndex={-1}
      className="agent-panel"
      aria-label="AI 학습 도우미"
    >
      <header>
        <div>
          <span>AI 학습 도우미</span>
          <StatusLabel tone={status.tone} compact>{status.text}</StatusLabel>
        </div>
        <div className="agent-header-actions">
          <IconAction label="대화 지우기" onClick={onResetConversation}>
            <Trash2 size={16} />
          </IconAction>
          <IconAction label="Agent 패널 닫기" onClick={onClose}>
            <X size={17} />
          </IconAction>
        </div>
      </header>

      <div className="agent-scroll">
        <AgentContextSummary
          preview={preview}
          file={file}
          relatedPaths={relatedPaths}
          includeTerminal={includeTerminal}
          onIncludeTerminalChange={onIncludeTerminalChange}
        />

        <Conversation messages={messages} />

        {stage === "loadingPreview" ? (
          <section className="agent-hint" role="status">
            <span><LoaderCircle size={14} /> 선택한 문맥을 안전하게 확인하는 중</span>
          </section>
        ) : null}

        {stage === "preview" ? (
          <div className="agent-actions agent-preview-actions">
            <span>확인 전에는 어떤 코드나 터미널 내용도 제공자에게 전송되지 않습니다.</span>
            <ActionButton tone="primary" onClick={onConfirmContext}>
              확인하고 질문 보내기 <ArrowRight size={14} />
            </ActionButton>
          </div>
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

        {stage !== "diff" ? (
          <section className="agent-composer" aria-label="AI에게 질문하기">
            <div className="agent-quick-questions">
              {QUICK_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  disabled={stage === "streaming" || stage === "loadingPreview"}
                  onClick={() => onDraftChange(question)}
                >
                  {question}
                </button>
              ))}
            </div>
            <textarea
              ref={inputRef}
              value={draft}
              rows={4}
              placeholder="현재 코드, Spring 동작, 오류 원인, 다음 구현 순서를 질문하세요."
              aria-label="AI 질문"
              disabled={stage === "streaming" || stage === "loadingPreview"}
              onChange={(event) => onDraftChange(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter"
                  && (event.metaKey || event.ctrlKey)
                  && canPrepare
                ) {
                  event.preventDefault();
                  void onPrepareQuestion();
                }
              }}
            />
            <div className="agent-composer-footer">
              <small>⌘/Ctrl + Enter로 문맥 미리보기</small>
              <ActionButton
                tone="primary"
                icon={Send}
                disabled={!canPrepare}
                onClick={() => void onPrepareQuestion()}
              >
                문맥 미리보기
              </ActionButton>
            </div>
          </section>
        ) : null}

        <p className="agent-policy">
          Agent는 승인 없이 파일을 수정하거나 명령을 실행하지 않습니다.
        </p>
      </div>
    </aside>
  );
}
