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
          const status =
            step.id < currentStep ? "complete" : step.id === currentStep ? "current" : "upcoming";
          return (
          <button
            key={step.id}
            type="button"
            className={status}
            aria-current={status === "current" ? "step" : undefined}
            onClick={() => onStepChange(step)}
          >
            <span className="step-number">
              {status === "complete" ? <Check size={12} /> : step.id}
            </span>
            <span className="step-copy">
              <strong>{step.title}</strong>
              <small>
                {status === "complete"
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
