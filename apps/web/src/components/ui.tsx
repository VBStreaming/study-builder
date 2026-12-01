import type { ReactNode } from "react";
import { useApi } from "../App";
import type { Evidence, MasteryLevel } from "../api/types";
import { MASTERY_CLASS, MASTERY_LABEL, noteDir, noteTitle, reasonLabel } from "../lib/labels";

export function Chip({ kind = "chip-neutral", children, dot = true }: { kind?: string; children: ReactNode; dot?: boolean }) {
  return <span className={`chip ${kind}`}>{dot && <i className="dot" aria-hidden />}{children}</span>;
}

export function MasteryChip({ level, suffix }: { level: MasteryLevel; suffix?: string }) {
  return <Chip kind={MASTERY_CLASS[level]}>{MASTERY_LABEL[level]}{suffix ? ` · ${suffix}` : ""}</Chip>;
}

export function Icon({ name, size = 20 }: { name: "back" | "check" | "x" | "menu" | "play" | "arrow" | "folder" | "book" | "reset" | "alert"; size?: number }) {
  const p: Record<string, ReactNode> = {
    back: <path d="M15 5l-7 7 7 7" />,
    check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
    x: <path d="M6 6l12 12M18 6L6 18" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    play: <path d="M8 5.5v13l10-6.5z" />,
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    folder: <path d="M3.5 7.5a2 2 0 012-2h4l2 2h7a2 2 0 012 2v7.5a2 2 0 01-2 2h-13a2 2 0 01-2-2z" />,
    book: <path d="M6 4h11a1 1 0 011 1v15H7a2 2 0 01-2-2V5a1 1 0 011-1zM5 18a2 2 0 012-2h11" />,
    reset: <path d="M4 12a8 8 0 108-8 8 8 0 00-6 2.7M4 4v4h4" />,
    alert: <path d="M12 8v5M12 16.5v.5M10.3 3.9L2.6 17.5A2 2 0 004.3 20.5h15.4a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" />,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {p[name]}
    </svg>
  );
}

export function Header({ back, title, subtitle, center, right }: { back?: string; title: string; subtitle?: string; center?: ReactNode; right?: ReactNode }) {
  const api = useApi();
  return (
    <header className="header">
      {back ? <a className="icon-btn" href={back} aria-label="뒤로"><Icon name="back" /></a> : null}
      <a className="brand" href="#/">
        <span className="mark" aria-hidden />
        <span className="brand-text">
          <span className="brand-name">{title}</span>
          {subtitle ? <span className="brand-sub">{subtitle}</span> : null}
        </span>
      </a>
      {center}
      <span className="header-spacer" />
      {right}
      <span className={`mode-badge ${api.mode}`} title={api.mode === "mock" ? "합성 픽스처로 동작 중" : "127.0.0.1:4317 로컬 API에 연결됨"}>
        {api.mode === "mock" ? "목 데이터" : "로컬 API"}
      </span>
      <span className="avatar" aria-label="승민">승</span>
    </header>
  );
}

export function Tabs({ items }: { items: { label: string; href: string; on: boolean }[] }) {
  return (
    <nav className="seg" aria-label="보기 전환">
      {items.map((t) => <a key={t.label} href={t.href} className={t.on ? "is-on" : ""} aria-current={t.on ? "page" : undefined}>{t.label}</a>)}
    </nav>
  );
}

export function EvidenceList({ evidence }: { evidence: Evidence[] }) {
  if (!evidence.length) return null;
  return (
    <div className="evidence">
      <div className="evidence-head">근거 보기 · 경로 · 제목 · 개념만</div>
      {evidence.map((e, i) => (
        <div className="evidence-card" key={`${e.notePath}-${i}`}>
          <div className="evidence-path mono">{noteDir(e.notePath) ? `${noteDir(e.notePath)}/` : ""}{noteTitle(e.notePath)}.md</div>
          <div className="evidence-title">{noteTitle(e.notePath)}</div>
          <div className="evidence-tags">
            {e.concept ? <span className="tag mono">{e.concept}</span> : null}
            {e.reason ? <span className="tag tag-muted" title={e.reason}>{reasonLabel(e.reason)}</span> : null}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Loading({ label = "불러오는 중" }: { label?: string }) {
  return <div className="center-state"><span className="spinner" aria-hidden />{label}</div>;
}

export function ErrorState({ message, action }: { message: string; action?: ReactNode }) {
  return <div className="center-state error"><Icon name="alert" /><p>{message}</p>{action}</div>;
}
