import {
  BookOpenText,
  FileCode2,
  Play,
} from "lucide-react";
import { command, practiceStep, practiceSteps } from "./practiceData.js";
import { ActionButton } from "../ui/UiPrimitives.jsx";

export function LearningGuide({
  currentStep,
  file,
  templateName,
  onOpenFile,
  onOpenGuide,
  onRunTest,
}) {
  const current = practiceStep(currentStep);
  const fileName = file?.relativePath.split("/").at(-1) ?? current.file.split("/").at(-1);

  return (
    <section className="learning-guide" aria-labelledby="guide-title">
      <div className="guide-scroll">
        <span className="guide-chapter">{templateName ?? "Studymate Spring Boot"} · {current.chapter}</span>
        <h1 id="guide-title">{current.title}</h1>
        <span className="guide-label">학습 목표</span>
        <p className="guide-objective">
          {current.objective}
        </p>
        <div className="guide-divider" />
        <span className="guide-current">현재 단계 · {currentStep} / {practiceSteps.length}</span>
        <h2>{current.heading}</h2>
        <p>{fileName}에서 이번 챕터의 요청 흐름을 확인합니다.</p>
        <div className="task-box">
          <span>수행할 작업</span>
          <ul>{current.task.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
        <div className="guide-action-group">
          <span>관련 파일</span>
          <ActionButton tone="ghost" icon={FileCode2} onClick={() => onOpenFile(current.file)}>
            {fileName} 열기
          </ActionButton>
        </div>
        <div className="guide-command">
          <span>실행 명령</span>
          <code>{command.display}</code>
        </div>
      </div>
      <footer className="guide-footer">
        <ActionButton tone="ghost" icon={BookOpenText} onClick={onOpenGuide}>
          전체 설명 보기
        </ActionButton>
        <ActionButton tone="primary" icon={Play} onClick={onRunTest}>
          테스트 실행
        </ActionButton>
      </footer>
    </section>
  );
}
