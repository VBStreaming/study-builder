import {
  BookOpenText,
  CheckCircle2,
  FileCode2,
  Play,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  practiceOutline,
  practiceStep,
  practiceSteps,
} from "./practiceData.js";
import { ActionButton } from "../ui/UiPrimitives.jsx";

export function LearningGuide({
  currentStep,
  file,
  relatedFileExists,
  templateName,
  savedNote = false,
  onOpenFile,
  onOpenGuide,
  onRunTest,
}) {
  const current = practiceStep(currentStep);
  const outline = practiceOutline(current);
  const targetFileName = current.file.split("/").at(-1);
  const openFileName = file?.relativePath.split("/").at(-1) ?? targetFileName;
  const observation = current.verification.kind === "observation";
  const [checkedTasks, setCheckedTasks] = useState([]);
  useEffect(() => setCheckedTasks([]), [currentStep]);
  const observationReady =
    !observation || checkedTasks.length === current.task.length;

  return (
    <section className="learning-guide" aria-labelledby="guide-title">
      <div className="guide-scroll">
        <span className="guide-chapter">{templateName ?? "Studymate Spring Boot"} · {current.chapter}</span>
        <h1 id="guide-title">{current.title}</h1>
        <span className="guide-label">학습 목표</span>
        <p className="guide-objective">
          {current.objective}
        </p>

        <div className="guide-quick-start" aria-label="바로 실습">
          <ActionButton
            tone="primary"
            icon={FileCode2}
            onClick={() => onOpenFile(current.file)}
          >
            {relatedFileExists
              ? `${targetFileName}에서 바로 실습하기`
              : `${targetFileName} 만들고 바로 실습하기`}
          </ActionButton>
          <ActionButton tone="ghost" icon={BookOpenText} onClick={onOpenGuide}>
            전체 설명 보기
          </ActionButton>
        </div>

        <section className="guide-outline" aria-labelledby="practice-outline-title">
          <div>
            <span id="practice-outline-title">이번 챕터 목차</span>
            <small>각 항목의 전체 강의 내용은 위키에서 이어집니다.</small>
          </div>
          <ol>
            {outline.map((item, index) => (
              <li key={item.label}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <strong>{item.label}</strong>
                  <small>{item.title}</small>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <div className="guide-divider" />
        <span className="guide-current">현재 단계 · {currentStep} / {practiceSteps.length}</span>
        <h2>{current.heading}</h2>
        <p>{openFileName}을 시작점으로 이번 챕터의 요청 흐름을 직접 구현하고 확인합니다.</p>
        <div className="guide-concepts">
          <span>먼저 이해할 개념</span>
          <ul>{current.concepts.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
        <div className="task-box">
          <span>직접 구현하고 확인할 작업</span>
          {observation ? (
            <div className="guide-observation-checklist">
              {current.task.map((item, index) => (
                <label key={item}>
                  <input
                    type="checkbox"
                    checked={checkedTasks.includes(index)}
                    onChange={(event) =>
                      setCheckedTasks((value) =>
                        event.target.checked
                          ? [...value, index]
                          : value.filter((candidate) => candidate !== index),
                      )
                    }
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>
          ) : (
            <ul>{current.task.map((item) => <li key={item}>{item}</li>)}</ul>
          )}
        </div>
        <div className="guide-check">
          <span>학습 확인</span>
          <ul>{current.check.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
        <div className="guide-action-group">
          <span>관련 파일</span>
          <ActionButton tone="ghost" icon={FileCode2} onClick={() => onOpenFile(current.file)}>
            {targetFileName} {relatedFileExists ? "열기" : "직접 만들기"}
          </ActionButton>
        </div>
        <div className="guide-command">
          <span>실행 명령</span>
          <code>{current.command.display}</code>
        </div>
      </div>
      <footer className="guide-footer">
        <span className={`guide-note-state ${savedNote ? "saved" : ""}`}>
          {savedNote ? <CheckCircle2 size={14} /> : null}
          {savedNote ? "이 단계의 실습 노트가 저장되어 있습니다." : "실습 결과를 위키 노트로 저장할 수 있습니다."}
        </span>
        <ActionButton
          tone="primary"
          icon={Play}
          disabled={!observationReady}
          onClick={onRunTest}
        >
          {observation
            ? observationReady
              ? "확인 명령 실행"
              : "체크리스트를 먼저 완료하세요"
            : "테스트 실행"}
        </ActionButton>
      </footer>
    </section>
  );
}
