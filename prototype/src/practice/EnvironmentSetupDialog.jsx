import {
  BookOpenText,
  CheckCircle2,
  Clipboard,
  FolderArchive,
  FolderOpen,
  RefreshCw,
  TriangleAlert,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { ActionButton, IconAction } from "../ui/UiPrimitives.jsx";
import "./environment-setup.css";

function StatusIcon({ status }) {
  if (status === "ready") return <CheckCircle2 size={18} aria-hidden="true" />;
  if (status === "warning") return <TriangleAlert size={18} aria-hidden="true" />;
  return <XCircle size={18} aria-hidden="true" />;
}

export function EnvironmentSetupDialog({
  report,
  pending,
  error,
  onClose,
  onRefresh,
  onSelectWorkspace,
  onInitialize,
  onOpenGuide,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [copied, setCopied] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const copy = async (command) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(command);
      window.setTimeout(() => setCopied(""), 1600);
    } catch {
      setCopied("");
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="environment-setup"
      aria-labelledby={titleId}
      onCancel={onClose}
      onClose={onClose}
    >
      <header>
        <div>
          <span>실습 환경</span>
          <h2 id={titleId}>Spring Boot 실행 준비</h2>
        </div>
        <IconAction label="환경 점검 닫기" onClick={onClose}>
          <X size={18} />
        </IconAction>
      </header>

      <section className="environment-summary" aria-live="polite">
        <strong>{report?.ready ? "실습을 실행할 수 있습니다." : "필수 환경을 확인해 주세요."}</strong>
        <p>
          앱은 JDK나 Python을 몰래 설치하지 않습니다. 실행 파일의 실제 경로와
          버전을 검사하고, 시스템 변경이 필요할 때 검토 가능한 명령만 제공합니다.
        </p>
        {report?.workspacePath ? (
          <code>{report.workspacePath}</code>
        ) : (
          <span>선택된 Workspace가 없습니다. 먼저 비어 있는 실습 폴더를 선택하세요.</span>
        )}
      </section>

      <div className="environment-checks">
        {(report?.items ?? []).map((item) => (
          <article key={item.id} className={`environment-check ${item.status}`}>
            <StatusIcon status={item.status} />
            <div>
              <div className="environment-check-title">
                <strong>{item.label}</strong>
                <span>{item.required ? "필수" : "선택"}</span>
              </div>
              <p>{item.detail}</p>
              {item.version ? <small>{item.version}</small> : null}
              {item.executable ? <code>{item.executable}</code> : null}
              {item.installHint ? <small>{item.installHint}</small> : null}
            </div>
            {item.installCommand ? (
              <ActionButton
                icon={Clipboard}
                disabled={pending}
                onClick={() => void copy(item.installCommand)}
              >
                {copied === item.installCommand ? "복사됨" : "설치 명령 복사"}
              </ActionButton>
            ) : null}
          </article>
        ))}
      </div>

      {error ? <p className="environment-error" role="alert">{error}</p> : null}
      <footer>
        <ActionButton
          icon={FolderOpen}
          disabled={pending}
          onClick={() => void onSelectWorkspace()}
        >
          실습 폴더 선택
        </ActionButton>
        {report?.canInitializeTemplate ? (
          <ActionButton
            icon={FolderArchive}
            tone="primary"
            disabled={pending}
            onClick={() => window.confirm(
              "선택한 빈 폴더에 Study Builder Spring Boot 템플릿을 생성합니다. 기존 파일은 덮어쓰지 않습니다. 계속할까요?",
            ) && void onInitialize()}
          >
            Spring Boot 환경 만들기
          </ActionButton>
        ) : null}
        {report?.ready ? (
          <ActionButton icon={BookOpenText} disabled={pending} onClick={() => void onOpenGuide()}>
            실습 가이드 열기
          </ActionButton>
        ) : null}
        <ActionButton icon={RefreshCw} disabled={pending} onClick={() => void onRefresh()}>
          다시 검사
        </ActionButton>
        <ActionButton onClick={onClose}>닫기</ActionButton>
      </footer>
    </dialog>
  );
}
