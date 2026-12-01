import { useEffect, useState } from "react";
import { useTextbook } from "../App";
import type { Section } from "../api/types";
import ChapterShell from "../components/ChapterShell";
import { EvidenceList, ErrorState, Header, Icon, Loading, MasteryChip } from "../components/ui";
import { MASTERY_LABEL, pad2 } from "../lib/labels";
import { handleAnchorClick, renderMarkdown } from "../lib/markdown";
import { go, href } from "../lib/router";

function Md({ md, className = "" }: { md: string; className?: string }) {
  return <div className={`md ${className}`} onClick={handleAnchorClick} dangerouslySetInnerHTML={{ __html: renderMarkdown(md) }} />;
}

function SectionBlock({ s, index }: { s: Section; index: number }) {
  const known = s.mastery.level === "known";
  const [open, setOpen] = useState(!known);
  return (
    <article className={`section is-${s.mastery.level}`} id={s.id} aria-labelledby={`${s.id}-h`}>
      {known && !open ? (
        <div className="folded">
          <div className="folded-head">
            <MasteryChip level="known" suffix="접어 둠" />
            <h2 id={`${s.id}-h`} className="folded-title">{s.title}</h2>
            <span className="muted small">확신도 {Math.round(s.mastery.confidence * 100)}%</span>
            <button className="btn btn-sm" onClick={() => setOpen(true)} aria-expanded={false}>펼치기</button>
          </div>
          <EvidenceList evidence={s.mastery.evidence} />
        </div>
      ) : (
        <>
          <div className="section-head">
            <span className="section-num mono">{pad2(index + 1)}</span>
            <h2 id={`${s.id}-h`}>{s.title}</h2>
            <MasteryChip level={s.mastery.level} />
            {known ? <button className="btn btn-sm" onClick={() => setOpen(false)} aria-expanded>접기</button> : null}
          </div>
          {s.mastery.evidence.length ? <EvidenceList evidence={s.mastery.evidence} /> : null}
          <Md md={s.markdown} />
        </>
      )}
    </article>
  );
}

export default function Reader({ jobId, chapterId }: { jobId: string; chapterId?: string }) {
  const { tb, error, notReady } = useTextbook(jobId);
  useEffect(() => {
    if (tb && (!chapterId || !tb.chapters.some((c) => c.id === chapterId)) && tb.chapters[0]) go({ name: "read", jobId, chapterId: tb.chapters[0].id }, true);
  }, [tb, chapterId, jobId]);
  if (error) return <><Header back="#/" title="학습서" /><ErrorState message={error} /></>;
  if (notReady) return <><Header back="#/" title="학습서" /><ErrorState message="학습서가 아직 준비되지 않았습니다 (409)." action={<a className="btn" href={href({ name: "job", jobId })}>진행 상황 보기</a>} /></>;
  const chapter = tb?.chapters.find((c) => c.id === chapterId);
  if (!tb || !chapter) return <><Header back="#/" title="학습서" /><Loading /></>;
  const idx = tb.chapters.indexOf(chapter);
  const next = tb.chapters[idx + 1];
  const module = tb.modules.find((m) => m.chapterIds.includes(chapter.id));
  const counts = chapter.sections.reduce<Record<string, number>>((a, s) => ({ ...a, [s.mastery.level]: (a[s.mastery.level] ?? 0) + 1 }), {});

  return (
    <ChapterShell tb={tb} chapter={chapter} view="read">
      <main className="reader" key={chapter.id}>
        <div className="crumb">{module?.title ?? tb.title} · 챕터 {idx + 1}</div>
        <h1 className="reader-title">{chapter.title}</h1>
        <div className="reader-meta">
          <span>섹션 {chapter.sections.length}</span>
          {chapter.quiz ? <span>퀴즈 {chapter.quiz.items.length}문항</span> : null}
          {chapter.practice ? <span>실습 1</span> : null}
          {(["known", "partial", "unknown"] as const).filter((l) => counts[l]).map((l) => <span key={l} className="meta-count">{MASTERY_LABEL[l]} {counts[l]}</span>)}
        </div>
        {chapter.intro ? <div className="context-note"><Md md={chapter.intro} /></div> : null}
        {chapter.sections.map((s, i) => <SectionBlock key={s.id} s={s} index={i} />)}
        {chapter.references ? (
          <section className="refs">
            <h2>참고 자료</h2>
            <Md md={chapter.references} />
          </section>
        ) : null}
        <div className="next-bar">
          {chapter.quiz ? (
            <>
              <div><b>이 챕터 퀴즈 · {chapter.quiz.items.length}문항</b><span>읽은 내용을 확인하고 바로 채점합니다.</span></div>
              <div className="btn-row">
                {chapter.practice ? <a className="btn" href={href({ name: "practice", jobId, chapterId: chapter.id })}>실습 보기</a> : null}
                <a className="btn btn-primary" href={href({ name: "quiz", jobId, chapterId: chapter.id })}>퀴즈 풀기<Icon name="arrow" size={18} /></a>
              </div>
            </>
          ) : next ? (
            <>
              <div><b>다음 챕터</b><span>{next.title}</span></div>
              <a className="btn btn-primary" href={href({ name: "read", jobId, chapterId: next.id })}>다음 챕터<Icon name="arrow" size={18} /></a>
            </>
          ) : null}
        </div>
      </main>
    </ChapterShell>
  );
}
