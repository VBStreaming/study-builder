import {
  BookOpenText,
  FileCode2,
  Play,
} from "lucide-react";
import { command } from "./practiceData.js";
import { ActionButton } from "../ui/UiPrimitives.jsx";

export function LearningGuide({
  currentStep,
  file,
  templateName,
  onOpenFile,
  onOpenGuide,
  onRunTest,
}) {
  const fileName = file?.relativePath.split("/").at(-1) ?? "PostController.java";

  return (
    <section className="learning-guide" aria-labelledby="guide-title">
      <div className="guide-scroll">
        <span className="guide-chapter">{templateName ?? "Spring Boot 실습"} · Controller</span>
        <h1 id="guide-title">Controller에서<br />요청 받기</h1>
        <span className="guide-label">학습 목표</span>
        <p className="guide-objective">
          POST /api/posts 요청을 받아 게시글 생성 결과를 반환하는 Controller를
          구현하고 실제 Spring Boot 테스트로 검증합니다.
        </p>
        <div className="guide-divider" />
        <span className="guide-current">현재 단계 · {currentStep} / 5</span>
        <h2>요청 경로를 구현하세요</h2>
        <p>
          {fileName}의 create 메서드가 테스트의 요청 경로와
          일치하도록 작성합니다.
        </p>
        <div className="task-box">
          <span>수행할 작업</span>
          <ul>
            <li>POST /api/posts 엔드포인트 확인</li>
            <li>201 Created 응답 반환</li>
            <li>PostControllerTest 통과</li>
          </ul>
        </div>
        <div className="guide-action-group">
          <span>관련 파일</span>
          <ActionButton tone="ghost" icon={FileCode2} onClick={onOpenFile}>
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
