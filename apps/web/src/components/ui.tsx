import { useEffect, useRef, useState, type ReactNode } from "react";
import { FONT_MAX, FONT_MIN, useViewer, type Theme, type ViewerSettings } from "../lib/viewer";
import { useApi } from "../App";
import type { Evidence, Job, MasteryLevel } from "../api/types";
import { fmtDate, levelLabel, MASTERY_CLASS, MASTERY_LABEL, reasonLabel } from "../lib/labels";
import { SETTINGS } from "../lib/settings";

export function Chip({ kind = "chip-neutral", children, dot = true }: { kind?: string; children: ReactNode; dot?: boolean }) {
  return <span className={`chip ${kind}`}>{dot && <i className="dot" aria-hidden />}{children}</span>;
}

export function MasteryChip({ level, suffix }: { level: MasteryLevel; suffix?: string }) {
  return <Chip dot={false} kind={MASTERY_CLASS[level]}>{MASTERY_LABEL[level]}{suffix ? ` · ${suffix}` : ""}</Chip>;
}

export type IconName = "back" | "check" | "x" | "menu" | "play" | "arrow" | "folder" | "book" | "reset" | "alert" | "lock" | "code" | "doc" | "chevL" | "chevR" | "chevD" | "type" | "flask" | "send" | "sidebar" | "sun" | "moon" | "file" | "chart" | "list";
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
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
    lock: <path d="M7 11V8a5 5 0 0110 0v3M5.5 11h13v9h-13z" />,
    code: <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" />,
    doc: <path d="M7 3.5h7l4 4V20.5H7zM14 3.5v4h4M9.5 12h6M9.5 15.5h6" />,
    chevL: <path d="M14.5 6l-6 6 6 6" />,
    chevR: <path d="M9.5 6l6 6-6 6" />,
    chevD: <path d="M6 9.5l6 6 6-6" />,
    type: <path d="M4 18L8.5 6h1L14 18M5.6 14h6.8M15 18l3-8 3 8M15.8 16h4.4" />,
    flask: <path d="M9.5 3.5h5M10 3.5v6L4.8 18.2A1.5 1.5 0 006.1 20.5h11.8a1.5 1.5 0 001.3-2.3L14 9.5v-6" />,
    send: <path d="M4 12l16-8-6 16-2.5-6.5z" />,
    sidebar: <path d="M4 5h16v14H4zM9.5 5v14" />,
    sun: <path d="M12 8.5a3.5 3.5 0 110 7 3.5 3.5 0 010-7zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />,
    moon: <path d="M19 14.5A7.5 7.5 0 019.5 5a7.5 7.5 0 109.5 9.5z" />,
    file: <path d="M7 3.5h7l4 4V20.5H7zM14 3.5v4h4" />,
    chart: <path d="M5 19V11M10 19V5M15 19v-6M20 19v-9" />,
    list: <path d="M9 7h11M9 12h11M9 17h11M4.5 7h.5M4.5 12h.5M4.5 17h.5" />,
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
      <ViewerButton />
      <span className={`mode-badge ${api.mode}`}>
        {api.mode === "mock" ? "목 데이터" : "로컬 API"}
      </span>
    </header>
  );
}

export function EvidenceList({ evidence }: { evidence: Evidence[] }) {
  if (!evidence.length) return null;
  return (
    <ul className="evidence">
      {evidence.map((e, i) => (
        <li className="ev-row" key={`${e.notePath}-${i}`}>
          <Icon name="file" size={16} />
          <span className="ev-path mono">{e.notePath}</span>
          {e.concept ? <span className="tag mono">{e.concept}</span> : null}
          {e.reason ? <span className="ev-reason">{reasonLabel(e.reason)}</span> : null}
        </li>
      ))}
    </ul>
  );
}

export function Loading({ label }: { label?: string }) {
  return <div className="center-state" aria-busy><span className="spinner" aria-hidden />{label}</div>;
}

export function ErrorState({ message, code, action }: { message: string; code?: string | null; action?: ReactNode }) {
  return <div className="center-state error"><Icon name="alert" /><p>{message}</p>{code ? <p className="mono small muted">{code}</p> : null}{action}</div>;
}

/** level · 볼트 chips and the creation time, so books on the same topic can be told apart. */
export function JobMeta({ job, date = true }: { job: Pick<Job, "level" | "usesVault" | "createdAt">; date?: boolean }) {
  return (
    <span className="job-meta">
      {job.level ? <span className="tag" data-level={job.level}>{levelLabel(job.level)}</span> : null}
      {job.usesVault ? <span className="tag tag-vault" data-vault><Icon name="folder" size={13} />볼트</span> : null}
      {date && job.createdAt ? <time className="job-date" dateTime={job.createdAt}>{fmtDate(job.createdAt)}</time> : null}
    </span>
  );
}

const THEMES: { id: Theme; label: string; icon: IconName }[] = [{ id: "paper", label: "라이트", icon: "sun" }, { id: "dark", label: "다크", icon: "moon" }];
const WIDTHS: { id: ViewerSettings["width"]; label: string }[] = [{ id: "narrow", label: "좁게" }, { id: "normal", label: "보통" }, { id: "wide", label: "넓게" }];

/** Reader settings (text size, measure, theme), like an e-book viewer's 보기 설정. */
export function ViewerButton() {
  const { viewer, setViewer } = useViewer();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const on = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", on);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", on); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="viewer-wrap" ref={ref}>
      <button className={`icon-btn ${open ? "is-on" : ""}`} aria-label="보기 설정" aria-expanded={open} onClick={() => setOpen((o) => !o)}><Icon name="type" /></button>
      {open ? (
        <div className="viewer-panel" role="dialog" aria-label="보기 설정">
          <div className="vp-row"><span className="vp-label">글자 크기</span>
            <div className="vp-stepper">
              <button aria-label="글자 작게" disabled={viewer.fontSize <= FONT_MIN} onClick={() => setViewer({ fontSize: viewer.fontSize - SETTINGS.viewer.fontSize.step })}><small>가</small></button>
              <output aria-live="polite">{viewer.fontSize}</output>
              <button aria-label="글자 크게" disabled={viewer.fontSize >= FONT_MAX} onClick={() => setViewer({ fontSize: viewer.fontSize + SETTINGS.viewer.fontSize.step })}><b>가</b></button>
            </div>
          </div>
          <div className="vp-row"><span className="vp-label">글 폭</span>
            <div className="vp-seg">{WIDTHS.map((w) => <button key={w.id} className={viewer.width === w.id ? "is-on" : ""} aria-pressed={viewer.width === w.id} onClick={() => setViewer({ width: w.id })}>{w.label}</button>)}</div>
          </div>
          <div className="vp-row"><span className="vp-label">테마</span>
            <div className="vp-seg two">{THEMES.map((t) => <button key={t.id} className={`sw-${t.id} ${viewer.theme === t.id ? "is-on" : ""}`} aria-pressed={viewer.theme === t.id} onClick={() => setViewer({ theme: t.id })}><Icon name={t.icon} size={15} />{t.label}</button>)}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
