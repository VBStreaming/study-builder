import { useEffect, useRef, useState } from "react";
import { ActionButton } from "../ui/UiPrimitives.jsx";

const labels = {
  "create-file": {
    title: "새 파일",
    description: "작업공간 안에 만들 파일의 상대 경로를 입력하세요.",
    confirm: "파일 만들기",
  },
  "create-directory": {
    title: "새 폴더",
    description: "이미 존재하는 폴더 아래의 상대 경로를 입력하세요.",
    confirm: "폴더 만들기",
  },
  rename: {
    title: "이름 변경",
    description: "기존 항목을 덮어쓰지 않는 새 상대 경로를 입력하세요.",
    confirm: "이름 변경",
  },
  trash: {
    title: "휴지통으로 이동",
    description: "이 항목은 영구 삭제되지 않고 운영체제 휴지통으로 이동합니다.",
    confirm: "휴지통으로 이동",
  },
};

export function WorkspaceActionDialog({
  action,
  pending,
  onCancel,
  onConfirm,
}) {
  const [value, setValue] = useState(action.initialValue ?? "");
  const inputRef = useRef(null);
  const copy = labels[action.type];

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const submit = () => {
    const relativePath = value.trim();
    if (pending || (action.type !== "trash" && relativePath === "")) return;
    onConfirm(relativePath);
  };

  return (
    <div className="workspace-dialog-backdrop">
      <section
        className="workspace-action-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="workspace-dialog-title"
      >
        <h2 id="workspace-dialog-title">{copy.title}</h2>
        <p>{copy.description}</p>
        {action.type !== "trash" ? (
          <label>
            상대 경로
            <input
              ref={inputRef}
              value={value}
              disabled={pending}
              onChange={(event) => setValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") onCancel();
                if (event.key === "Enter") submit();
              }}
            />
          </label>
        ) : (
          <strong>{action.entry.relativePath}</strong>
        )}
        <div>
          <ActionButton disabled={pending} onClick={onCancel}>취소</ActionButton>
          <ActionButton
            tone="primary"
            disabled={pending || (action.type !== "trash" && value.trim() === "")}
            onClick={submit}
          >
            {pending ? "처리 중…" : copy.confirm}
          </ActionButton>
        </div>
      </section>
    </div>
  );
}
