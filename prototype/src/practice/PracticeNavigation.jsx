import {
  BookOpen,
  Check,
  FolderGit2,
} from "lucide-react";
import { practiceSteps } from "./practiceData.js";
import { StatusLabel } from "../ui/UiPrimitives.jsx";

export function PracticeNavigation({
  workspace,
  environmentReport,
  currentStep,
  completedSteps = [],
  onStepChange,
  onChangeWorkspace,
}) {
  const javaVersion = environmentReport?.items.find((item) => item.id === "java")?.version;
  const toolchain = [
    environmentReport?.template?.displayName,
    javaVersion,
  ].filter(Boolean).join(" · ");

  return (
    <aside className="practice-navigation" aria-label="학습 내비게이션">
      <div className="practice-nav-heading">
        <span>학습 내비게이션</span>
        <strong>실습 단계</strong>
      </div>
      <div className="practice-current-page">
        <BookOpen size={17} aria-hidden="true" />
        <strong>{practiceSteps[currentStep - 1]?.title ?? practiceSteps[0].title}</strong>
        <span>현재 실습 · {currentStep} / {practiceSteps.length}</span>
      </div>
      <nav className="practice-step-list" aria-label="실습 단계">
        {practiceSteps.map((step) => {
          const completed = completedSteps.includes(step.id);
          const status =
            step.id === currentStep
              ? "current"
              : completed
                ? "complete"
                : "upcoming";
          const stepNumber = String(step.id).padStart(2, "0");
          return (
            <button
              key={step.id}
              type="button"
              className={`${status}${completed ? " complete" : ""}`}
              data-tooltip={`${step.chapter} · ${step.title} — ${step.objective}`}
              aria-current={status === "current" ? "step" : undefined}
              aria-label={`${stepNumber}번 실습 단계 · ${
                completed
                  ? "완료"
                  : status === "current"
                    ? "현재"
                    : "대기"
              }`}
              title="Cmd/Ctrl을 누른 채 클릭하면 새 탭에서 엽니다."
              onClick={(event) => onStepChange(step, event)}
            >
              <span className="step-number" data-step-number={stepNumber}>
                {completed ? <Check size={12} /> : stepNumber}
              </span>
              <span className="step-copy">
                <strong>{step.title}</strong>
                <small>
                  {status === "current" && completed
                    ? "현재 · 완료"
                    : completed
                      ? "완료"
                      : status === "current"
                        ? "현재"
                        : "대기"}
                </small>
              </span>
            </button>
          );
        })}
      </nav>
      <div className="folder-summary">
        <span>연결된 폴더</span>
        <div className="folder-summary-card">
          <FolderGit2 size={17} aria-hidden="true" />
          <strong>{workspace?.rootName ?? "연결된 폴더 없음"}</strong>
          <small>{toolchain || "폴더를 선택해 환경을 점검하세요."}</small>
        </div>
        <div className="folder-summary-actions">
          <StatusLabel tone={environmentReport?.ready ? "success" : "neutral"} compact>
            {environmentReport?.ready ? "환경 준비됨" : "환경 점검 필요"}
          </StatusLabel>
          <button type="button" onClick={onChangeWorkspace}>
            {workspace ? "폴더 변경" : "폴더 선택"}
          </button>
        </div>
      </div>
    </aside>
  );
}
