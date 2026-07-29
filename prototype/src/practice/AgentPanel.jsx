import {
  ArrowRight,
  Bot,
  Check,
  FileCode2,
  Lightbulb,
  RotateCcw,
  X,
} from "lucide-react";
import { ActionButton, IconAction, StatusLabel } from "../ui/UiPrimitives.jsx";

function AgentContextSummary() {
  return (
    <div className="agent-context">
      <strong>참고 중인 문맥</strong>
      <dl>
        <div><dt>현재 페이지</dt><dd>04-2. Controller에서 요청 받기</dd></div>
        <div><dt>현재 단계</dt><dd>POST /posts 구현</dd></div>
        <div><dt>현재 파일</dt><dd>PostController.java</dd></div>
        <div><dt>실패 테스트</dt><dd>PostControllerTest</dd></div>
      </dl>
    </div>
  );
}

function DiffView({ onApply, onCancel }) {
  return (
    <div className="agent-diff">
      <div className="agent-diff-heading">
        <span>변경 파일</span>
        <strong>PostController.java</strong>
      </div>
      <p>
        테스트가 요청한 `/posts`와 현재 Controller의 `/post` 경로를 맞춥니다.
      </p>
      <pre aria-label="코드 변경 비교">
        <span className="removed">− @PostMapping("/post")</span>
        <span className="added">+ @PostMapping("/posts")</span>
      </pre>
      <div className="agent-diff-actions">
        <ActionButton onClick={onCancel}>취소</ActionButton>
        <ActionButton>직접 수정</ActionButton>
        <ActionButton tone="primary" icon={Check} onClick={onApply}>
          적용
        </ActionButton>
      </div>
    </div>
  );
}

export function AgentPanel({
  open,
  stage,
  applied,
  onOpen,
  onClose,
  onShowHint,
  onReviewDiff,
  onApply,
  onCancelDiff,
  onRerun,
}) {
  if (!open) {
    return (
      <aside className="agent-rail" aria-label="AI Agent">
        <IconAction label="현재 오류 도움 열기" onClick={onOpen}>
          <Bot size={17} />
        </IconAction>
      </aside>
    );
  }

  return (
    <aside className="agent-panel" aria-label="현재 오류에 연결된 도움">
      <header>
        <div>
          <span>현재 오류에 연결된 도움</span>
          <StatusLabel tone={applied ? "success" : "error"} compact>
            {applied ? "변경 적용됨" : "테스트 실패"}
          </StatusLabel>
        </div>
        <IconAction label="Agent 패널 닫기" onClick={onClose}>
          <X size={17} />
        </IconAction>
      </header>
      <div className="agent-scroll">
        <AgentContextSummary />
        <section className="error-explanation">
          <span>오류 요약</span>
          <p>
            테스트는 `/posts` 경로로 요청하지만 현재 Controller는 `/post`
            경로를 사용하고 있습니다. 요청 경로가 일치하지 않아 Controller가
            호출되지 않았을 가능성이 높습니다.
          </p>
        </section>
        {stage === "hint" ? (
          <section className="agent-hint">
            <span><Lightbulb size={14} /> 힌트 · 1 / 3</span>
            <p>
              HTTP Method가 같아도 URL path가 다르면 Spring은 해당 메서드를
              찾지 못합니다. 테스트 요청과 `@PostMapping` 값을 비교해 보세요.
            </p>
          </section>
        ) : null}
        {stage === "diff" ? (
          <DiffView onApply={onApply} onCancel={onCancelDiff} />
        ) : null}
        {applied ? (
          <section className="agent-applied">
            <strong><Check size={15} /> 변경을 적용했습니다</strong>
            <p>PostController.java의 요청 경로가 `/posts`로 변경되었습니다.</p>
            <ActionButton tone="primary" icon={RotateCcw} onClick={onRerun}>
              테스트 다시 실행
            </ActionButton>
          </section>
        ) : null}
        {!applied && stage !== "diff" ? (
          <div className="agent-actions">
            <span>도움 단계 1 / 5</span>
            <ActionButton onClick={onShowHint}>원인 자세히 보기</ActionButton>
            <ActionButton icon={FileCode2}>관련 코드 위치 열기</ActionButton>
            <ActionButton icon={Lightbulb} onClick={onShowHint}>힌트만 보기</ActionButton>
            <ActionButton tone="primary" onClick={onReviewDiff}>
              수정안 검토 <ArrowRight size={14} />
            </ActionButton>
            <ActionButton tone="ghost">직접 수정할게요</ActionButton>
          </div>
        ) : null}
        <p className="agent-policy">
          Agent는 승인 없이 파일을 수정하거나 명령을 실행하지 않습니다.
        </p>
      </div>
    </aside>
  );
}
