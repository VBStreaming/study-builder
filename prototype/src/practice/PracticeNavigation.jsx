import {
  BookOpen,
  Check,
  FolderGit2,
} from "lucide-react";
import { practiceSteps } from "./practiceData.js";
import { SegmentedControl, StatusLabel } from "../ui/UiPrimitives.jsx";

export function PracticeNavigation() {
  return (
    <aside className="practice-navigation" aria-label="학습 내비게이션">
      <div className="practice-nav-heading">
        <span>학습 내비게이션</span>
        <SegmentedControl
          value="steps"
          onChange={() => {}}
          label="내비게이션 보기"
          options={[
            { value: "toc", label: "목차" },
            { value: "steps", label: "실습 단계" },
          ]}
        />
      </div>
      <div className="practice-current-page">
        <BookOpen size={17} aria-hidden="true" />
        <strong>04-2. Controller에서 요청 받기</strong>
        <span>현재 실습 · 3 / 5</span>
      </div>
      <nav className="practice-step-list" aria-label="실습 단계">
        {practiceSteps.map((step) => (
          <button
            key={step.id}
            type="button"
            className={step.status}
            aria-current={step.status === "current" ? "step" : undefined}
          >
            <span className="step-number">
              {step.status === "complete" ? <Check size={12} /> : step.id}
            </span>
            <span className="step-copy">
              <strong>{step.title}</strong>
              <small>
                {step.status === "complete"
                  ? "완료"
                  : step.status === "current"
                    ? "현재"
                    : "대기"}
              </small>
            </span>
          </button>
        ))}
      </nav>
      <div className="folder-summary">
        <span>연결된 폴더</span>
        <div>
          <FolderGit2 size={17} aria-hidden="true" />
          <strong>spring-study-board</strong>
          <small>Spring Boot 3 · Java 21 · Gradle</small>
        </div>
        <StatusLabel tone="success" compact>읽기 허용 · 수정 승인</StatusLabel>
        <button type="button">폴더 변경</button>
      </div>
    </aside>
  );
}
