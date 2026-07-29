import {
  BookOpenText,
  Check,
  X,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { savedNoteText } from "./practiceData.js";
import { ActionButton, IconAction } from "../ui/UiPrimitives.jsx";

export function SaveToWikiPreview({ onCancel, onSave, pending, error }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="wiki-preview"
      aria-labelledby="wiki-preview-title"
      onCancel={(event) => {
        if (pending) event.preventDefault();
        else onCancel();
      }}
      onClose={() => !pending && onCancel()}
    >
        <header>
          <div>
            <span>학습서에 저장</span>
            <h2 id="wiki-preview-title">실습 노트 미리보기</h2>
          </div>
          <IconAction label="미리보기 닫기" onClick={onCancel}>
            <X size={17} />
          </IconAction>
        </header>
        <div className="wiki-preview-location">
          <BookOpenText size={17} />
          <div>
            <span>삽입 위치</span>
            <strong>04-2. Controller에서 요청 받기</strong>
            <small>“요청 경로와 매핑” 설명 아래 · 사용자 노트</small>
          </div>
        </div>
        <div className="wiki-note-preview">
          <span>실습에서 확인한 내용</span>
          <p>{savedNoteText}</p>
          <small>
            실행한 테스트, 오류, 사용자 승인 변경 내용이 수정 기록에 함께
            남습니다.
          </small>
        </div>
        {error ? <p className="wiki-preview-error" role="alert">{error}</p> : null}
        <footer>
          <ActionButton disabled={pending} onClick={onCancel}>취소</ActionButton>
          <ActionButton
            tone="primary"
            icon={Check}
            disabled={pending}
            onClick={onSave}
          >
            {pending ? "저장 중…" : "위키에 적용"}
          </ActionButton>
        </footer>
    </dialog>
  );
}
