import { useState, type ReactNode } from "react";
import type { Chapter, MasteryLevel, Textbook } from "../api/types";
import { MASTERY_CLASS, MASTERY_LABEL, noteTitle, pad2 } from "../lib/labels";
import { href } from "../lib/router";
import { Header, Icon, Tabs } from "./ui";

export type ChapterView = "read" | "quiz" | "practice";

/** Chapter-level summary of section mastery: all known -> known, any new -> new, else review. */
export function chapterLevel(c: Chapter): MasteryLevel {
  const ls = c.sections.map((s) => s.mastery.level);
  if (ls.length && ls.every((l) => l === "known")) return "known";
  if (ls.every((l) => l === "unknown")) return "unknown";
  return "partial";
}

export function bookTitle(tb: Textbook) {
  return tb.topic.length <= 4 ? tb.topic.toUpperCase() : tb.topic;
}

export default function ChapterShell({ tb, chapter, view, right, children, showToc = true }: {
  tb: Textbook; chapter: Chapter; view: ChapterView; right?: ReactNode; children: ReactNode; showToc?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const idx = tb.chapters.findIndex((c) => c.id === chapter.id);
  const tabs = [
    { label: "읽기", href: href({ name: "read", jobId: tb.jobId, chapterId: chapter.id }), on: view === "read" },
    ...(chapter.quiz ? [{ label: "퀴즈", href: href({ name: "quiz", jobId: tb.jobId, chapterId: chapter.id }), on: view === "quiz" }] : []),
    ...(chapter.practice ? [{ label: "실습", href: href({ name: "practice", jobId: tb.jobId, chapterId: chapter.id }), on: view === "practice" }] : []),
  ];
  const viewLabel = view === "read" ? "" : view === "quiz" ? " · 퀴즈" : " · 실습";
  const toc = (
    <nav className="toc" aria-label="목차" onClick={() => setOpen(false)}>
      <div className="toc-label">목차</div>
      {tb.chapters.map((c, i) => {
        const lv = chapterLevel(c);
        const on = c.id === chapter.id;
        return (
          <div key={c.id} className="toc-group">
            <a className={`toc-chapter ${on ? "is-on" : ""}`} href={href({ name: view === "read" ? "read" : view, jobId: tb.jobId, chapterId: c.id })} aria-current={on ? "page" : undefined}>
              <span className="toc-num mono">{pad2(i + 1)}</span>
              <span className="toc-title">{c.title}</span>
              <span className={`chip chip-sm ${MASTERY_CLASS[lv]}`}>{lv === "known" ? "접어 둠" : MASTERY_LABEL[lv]}</span>
            </a>
            {on && view === "read" ? c.sections.map((s) => (
              <a key={s.id} className="toc-section" href={`#${s.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>
                <i className={`mdot ${s.mastery.level}`} aria-hidden />{s.title}
              </a>
            )) : null}
          </div>
        );
      })}
      {tb.referencedNotes.length ? (
        <div className="toc-notes">
          <div className="toc-label">참고한 노트 (발췌 없음)</div>
          {tb.referencedNotes.map((n) => (
            <div key={n.notePath} className="toc-note">
              <b title={n.notePath}>{noteTitle(n.notePath)}</b>
              {n.concepts.length ? <span className="muted small"> · {n.concepts.join(", ")}</span> : <span className="muted small"> · 맥락</span>}
            </div>
          ))}
        </div>
      ) : null}
    </nav>
  );
  return (
    <>
      <Header back="#/" title={bookTitle(tb)} subtitle={`학습서 · ${pad2(idx + 1)}/${pad2(tb.chapters.length)}`} center={<Tabs items={tabs} />} right={right} />
      <div className={`shell ${showToc ? "with-toc" : ""}`}>
        {showToc ? <aside className="toc-aside">{toc}</aside> : null}
        <div className="shell-main">
          {showToc ? (
            <div className="subbar">
              <button className="btn btn-sm" onClick={() => setOpen(true)} aria-expanded={open}><Icon name="menu" size={18} />목차</button>
              <span className="subbar-title">{pad2(idx + 1)} {chapter.title}{viewLabel}</span>
              <span className={`chip ${MASTERY_CLASS[chapterLevel(chapter)]}`}><i className="dot" />{MASTERY_LABEL[chapterLevel(chapter)]}</span>
            </div>
          ) : null}
          {children}
        </div>
      </div>
      {open ? (
        <div className="drawer-backdrop" onClick={() => setOpen(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head"><b>목차</b><button className="icon-btn" onClick={() => setOpen(false)} aria-label="목차 닫기"><Icon name="x" /></button></div>
            {toc}
          </aside>
        </div>
      ) : null}
    </>
  );
}
