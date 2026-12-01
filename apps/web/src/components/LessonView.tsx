import type { MouseEvent, ReactNode } from "react";
import type { ExerciseSpec, LessonSection, QuizItem, Reference } from "../api/types";
import { MASTERY_LABEL } from "../lib/labels";
import { handleAnchorClick, renderMarkdown } from "../lib/markdown";
import type { ContentStep } from "../lib/steps";
import { EvidenceList, Icon, MasteryChip } from "./ui";

/** Shared lesson renderers: the lesson player (/lesson) and the read-only publish review (/draft). */

/** Step links from the API (`#step/<stepId>`, e.g. `#step/chapter-1/content`) open that step. */
const STEP_LINK = "#step/";
/** A published-file link the API left unresolved (`[label](./x.md)`) reads as its label, the same rule the API applies. */
const plainFileLinks = (md: string) => md.replace(/(?<!!)\[([^[\]\n]*)\]\(\.\/[^\s()]+\.md\)/g, "$1");
export function Md({ md, className = "", onStep }: { md: string; className?: string; onStep?: (stepId: string) => void }) {
  const click = (e: MouseEvent<HTMLElement>) => {
    const h = (e.target as HTMLElement).closest("a")?.getAttribute("href");
    if (h?.startsWith(STEP_LINK)) { e.preventDefault(); onStep?.(decodeURIComponent(h.slice(STEP_LINK.length))); return; }
    handleAnchorClick(e);
  };
  return <div className={`prose ${className}`} onClick={click} dangerouslySetInnerHTML={{ __html: renderMarkdown(plainFileLinks(md)) }} />;
}

function References({ refs, anchored }: { refs: Reference[]; anchored: Set<string> }) {
  return (
    <ol className="r-ref-list">
      {refs.map((ref) => {
        // In-text links point at #source-<id>; the first section citing a source owns the anchor.
        const id = anchored.has(ref.sourceId) ? undefined : `source-${ref.sourceId}`;
        anchored.add(ref.sourceId);
        return (
          <li key={ref.sourceId} id={id} data-source={ref.sourceId}>
            <span className="r-ref-n mono">{ref.n}</span>
            <span>
              {/^https?:\/\//i.test(ref.url) ? <a href={ref.url} target="_blank" rel="noopener noreferrer">{ref.title}</a> : ref.title}
              {ref.locator ? <span className="r-ref-loc"> — {ref.locator}</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function SectionMeta({ section, anchored }: { section: LessonSection; anchored: Set<string> }) {
  const ev = section.mastery.evidence;
  return (
    <div className="r-meta">
      {ev.length ? (
        <details className="fold r-evidence"><summary><Icon name="chevR" size={16} /><b>근거</b><span className="mono">{ev.length}</span></summary><EvidenceList evidence={ev} /></details>
      ) : null}
      {section.references.length ? (
        <details className="fold r-refs"><summary><Icon name="chevR" size={16} /><b>출처</b><span className="mono">{section.references.map((r) => r.n).join(" · ")}</span></summary><References refs={section.references} anchored={anchored} /></details>
      ) : null}
    </div>
  );
}

/** Chapter `intro` (drawn only when non-empty), optional `objectives`, then `sections[]` (the step's full `markdown` is never rendered: it keeps the published file's relative links): mastery chip, Markdown, evidence, references; known sections folded. */
export function ChapterBody({ step, footer, onStep }: { step: ContentStep; footer?: ReactNode; onStep?: (stepId: string) => void }) {
  const { intro, objectives } = step.chapter;
  const anchored = new Set<string>();
  return (
    <article className="reading">
      <h1 className="r-title">{step.chapter.title}</h1>
      {intro ? <Md className="r-intro" md={intro} onStep={onStep} /> : null}
      {objectives?.length ? (
        <section className="r-objectives" aria-label="학습 목표">
          <h2>학습 목표</h2>
          <ul>{objectives.map((o) => <li key={o.id} data-objective={o.id}>{o.outcome}</li>)}</ul>
        </section>
      ) : null}
      {step.sections.map((sec) => {
        if (sec.mastery.level === "known") return (
          <details key={sec.id} className="fold fold-known" data-section={sec.id} data-mastery="known" id={sec.id}>
            <summary><Icon name="chevR" size={16} /><b>{MASTERY_LABEL.known}</b><span>{sec.title}</span></summary>
            <Md md={sec.markdown.replace(/^##\s+.+\n/, "")} onStep={onStep} />
            <SectionMeta section={sec} anchored={anchored} />
          </details>
        );
        return (
          <section key={sec.id} className="r-section" data-section={sec.id} data-mastery={sec.mastery.level} id={sec.id}>
            <div className="r-sec-chip"><MasteryChip level={sec.mastery.level} /></div>
            <Md md={sec.markdown} onStep={onStep} />
            <SectionMeta section={sec} anchored={anchored} />
          </section>
        );
      })}
      {footer}
    </article>
  );
}

const KEYS = ["A", "B", "C", "D", "E", "F"];
/** Per item: what the learner chose and, when known, whether it was right and which option was right. */
export interface ItemMark { selectedIndex?: number; correct?: boolean; correctIndex?: number; rationale?: string }

/** Quiz items. Without `onSelect` the options are read-only (publish review, graded attempts). */
export function QuizItems({ items, marks, onSelect }: { items: QuizItem[]; marks: Record<string, ItemMark>; onSelect?: (itemId: string, i: number) => void }) {
  return (
    <>
      {items.map((it, n) => {
        const m = marks[it.id] ?? {};
        return (
          <section key={it.id} className={`qz ${m.correct === true ? "is-correct" : m.correct === false ? "is-wrong" : ""}`} data-item={it.id} data-correct={m.correct === undefined ? undefined : String(m.correct)}>
            <div className="qz-label">
              퀴즈 {items.length > 1 ? n + 1 : ""}
              {m.correct !== undefined ? <span className={`qz-mark ${m.correct ? "ok" : "bad"}`}><Icon name={m.correct ? "check" : "x"} size={13} />{m.correct ? "정답" : "오답"}</span> : null}
            </div>
            <p className="qz-q">{it.question}</p>
            <div className="qz-opts" role="radiogroup" aria-label={`퀴즈 ${n + 1}`}>
              {it.options.map((opt, i) => {
                const on = m.selectedIndex === i;
                const graded = m.correct !== undefined;
                const right = m.correctIndex === i || (graded && on && m.correct);
                const cls = graded ? (right ? "is-correct" : on ? "is-wrong" : "") : on ? "is-sel" : "";
                return (
                  <button key={i} type="button" role="radio" aria-checked={on} className={`qz-opt ${cls}`} disabled={!onSelect} onClick={() => onSelect?.(it.id, i)}>
                    <span className="qz-radio" aria-hidden>{graded && right ? <Icon name="check" size={14} /> : graded && on ? <Icon name="x" size={14} /> : <i />}</span>
                    <span className="sr-only">{KEYS[i]}</span>
                    <span className="qz-text">{opt}</span>
                  </button>
                );
              })}
            </div>
            {m.rationale ? <p className="qz-why"><b>해설</b>{m.rationale}</p> : null}
          </section>
        );
      })}
    </>
  );
}

const fmtJson = (b: unknown) => JSON.stringify(b, null, 1).replace(/\n\s*/g, " ");
export const prettyJson = (s: string) => { try { return fmtJson(JSON.parse(s)); } catch { return s; } };
export { fmtJson };

/** Problem panel of an exercise (doc fields only; hiddenSetId is never shown). */
export function ExerciseProblem({ spec, fallbackTitle }: { spec: ExerciseSpec; fallbackTitle: string }) {
  const meta = [
    spec.deliverable ? `${spec.deliverable.entry}${spec.deliverable.functionName ? ` · ${spec.deliverable.functionName}()` : ""}` : "",
    spec.runtime?.image ?? "",
    spec.limits ? `${spec.limits.timeMs / 1000}s · ${spec.limits.memoryMb}MB` : "",
  ].filter(Boolean);
  return (
    <>
      <p className="p-kicker">실습</p>
      <h1 className="p-title">{spec.title || fallbackTitle}</h1>
      <Md className="p-text" md={spec.problem} />
      {meta.length ? <p className="p-deliv mono">{meta.join(" · ")}</p> : null}
      {spec.criteria.length ? (<><h2 className="p-h">조건</h2><ul className="p-list">{spec.criteria.map((c) => <li key={c.id}><Md md={c.description} /></li>)}</ul></>) : null}
      {spec.publicExamples.length ? <h2 className="p-h">예시</h2> : null}
      {spec.publicExamples.map((ex) => (
        <div className="p-ex mono" key={ex.id} data-example={ex.id}>
          <div>{prettyJson(ex.input)}</div>
          <div className="p-ex-out">→ {ex.expected}</div>
          {ex.explanation ? <div className="p-ex-note">{ex.explanation}</div> : null}
        </div>
      ))}
    </>
  );
}
