import { useEffect, useMemo, useState } from "react";
import { conceptLabel, useApi } from "../App";
import { errorCode, errorText } from "../api/client";
import type { Job, Lesson, Outline, Pack } from "../api/types";
import { ChapterBody, ExerciseProblem, QuizItems } from "../components/LessonView";
import { buildSteps } from "../lib/steps";
import { Chip, ErrorState, Header, Icon, JobMeta, Loading, MasteryChip } from "../components/ui";
import { STATUS_CLASS, STATUS_LABEL } from "../lib/labels";
import { go, href } from "../lib/router";
import { jobRoute } from "./Home";

/**
 * The two draft approvals.
 * - gate "outline" (목차 승인): job paused at awaiting_outline_approval → POST /outline/approve.
 * - gate "publish" (발행 전 검토): job paused at awaiting_publish_approval → POST /publish/approve.
 *   The body draft comes from GET /draft (lesson-shaped) and is shown with the lesson renderers, read-only.
 */
export default function OutlineScreen({ jobId, gate }: { jobId: string; gate: "outline" | "publish" }) {
  const api = useApi();
  const [outline, setOutline] = useState<Outline | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [error, setError] = useState<{ text: string; code: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const waitingFor = gate === "outline" ? "awaiting_outline_approval" : "awaiting_publish_approval";

  useEffect(() => {
    let live = true;
    let t: number | undefined;
    const tick = async () => {
      try {
        const [o, j] = await Promise.all([api.getOutline(jobId), api.getJob(jobId)]);
        if (!live) return;
        setJob(j);
        if (o) setOutline(o);
        if (j.status === "failed") return go({ name: "job", jobId }, true);
        // The publish review only makes sense at its gate; anything else goes where the status says.
        if (gate === "publish" && j.status !== "awaiting_publish_approval" && j.status !== "done") return go(jobRoute(j), true);
        if (!o || j.status === "queued" || j.status === "running") t = window.setTimeout(tick, 800);
      } catch (e) { if (live) setError({ text: errorText(e), code: errorCode(e) }); }
    };
    void tick();
    api.listPacks().then((p) => live && setPacks(p), () => {});
    return () => { live = false; window.clearTimeout(t); };
  }, [api, jobId, gate]);

  async function approve() {
    setBusy(true);
    setError(null);
    try {
      if (gate === "outline") setOutline(await api.approveOutline(jobId));
      else await api.approvePublish(jobId);
      go(job?.status === "done" ? { name: "learn", jobId } : { name: "job", jobId });
    } catch (e) { setError({ text: errorText(e), code: errorCode(e) }); } finally { setBusy(false); }
  }

  const title = gate === "outline" ? "목차 승인" : "발행 전 검토";
  if (error && !outline) return <><Header back="#/" title={title} /><ErrorState message={error.text} code={error.code} /></>;
  if (!outline || !job) return <><Header back="#/" title={title} /><Loading /></>;
  const c = outline.curriculum;
  const done = job.status === "done";
  const waiting = job.status === waitingFor;
  const pending = gate === "outline" ? !outline.approved : waiting;
  const n = new Map(c.chapters.map((ch, i) => [ch.id, i + 1]));
  const sections = c.chapters.reduce((k, ch) => k + ch.sections.length, 0);

  return (
    <>
      <Header back={done ? href({ name: "learn", jobId }) : "#/"} title={title} />
      <main className={`doc outline gate-${gate}`} data-gate={gate} data-status={job.status}>
        <div className="doc-col">
          <div className="doc-head">
            <h1 className="page-title">{(c.topic || job.topic).toUpperCase()} 학습서</h1>
            <div className="chips-row">
              {gate === "outline"
                ? (outline.approved ? <Chip kind="chip-success"><Icon name="check" size={14} />승인됨</Chip> : <Chip kind={STATUS_CLASS[job.status]}>{STATUS_LABEL[job.status]}</Chip>)
                : <>
                    <Chip dot={false} kind="chip-success"><Icon name="check" size={14} />목차</Chip>
                    <Chip kind={STATUS_CLASS[job.status]}>{STATUS_LABEL[job.status]}</Chip>
                  </>}
              <JobMeta job={job} date={false} />
              <span className="ol-count mono">{c.chapters.length}장 · {sections}절</span>
            </div>
          </div>
          {gate === "publish" ? <DraftReview jobId={jobId} /> : c.modules.map((m) => (
            <section key={m.id} className="ol-module">
              {c.modules.length > 1 ? <h2 className="ol-module-title">{m.title}</h2> : null}
              {m.chapterIds.map((id) => c.chapters.find((x) => x.id === id)).filter(Boolean).map((ch) => (
                <div className="ol-chapter" key={ch!.id} data-chapter={ch!.id}>
                  <div className="ol-ch-head">
                    <span className="ol-n">{n.get(ch!.id)}</span>
                    <h3>{ch!.title}</h3>
                    <MasteryChip level={ch!.mastery.level} />
                  </div>
                  <ol className="ol-sections">
                    {ch!.sections.map((s) => (
                      <li key={s.id} data-section={s.id}>
                        <div className="ol-s-row">
                          <span className="ol-s-title">{s.title}</span>
                          {conceptLabel(packs, s.conceptId) !== s.title ? <span className="tag tag-muted">{conceptLabel(packs, s.conceptId)}</span> : null}
                          <MasteryChip level={s.mastery.level} />
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </section>
          ))}
          {error ? <p className="form-error" data-code={error.code ?? undefined}>{error.text}</p> : null}
        </div>
        <div className="doc-bar">
          <div className="doc-bar-in">
            {pending
              ? <button className="btn btn-primary" onClick={approve} disabled={busy}>{busy ? <span className="spinner" /> : <Icon name="check" size={18} />}{gate === "outline" ? "승인" : "발행"}</button>
              : done ? <a className="btn btn-primary" href={href({ name: "learn", jobId })}>학습<Icon name="arrow" size={18} /></a>
              : <a className="btn" href={href({ name: "job", jobId })}>진행</a>}
          </div>
        </div>
      </main>
    </>
  );
}

/** Read-only draft: chapter/step picker plus the same renderers the lesson player uses. */
function DraftReview({ jobId }: { jobId: string }) {
  const api = useApi();
  const [draft, setDraft] = useState<Lesson | null | undefined>(undefined);
  const [error, setError] = useState<{ text: string; code: string | null } | null>(null);
  const [at, setAt] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    api.getDraft(jobId).then((d) => live && setDraft(d), (e: unknown) => live && setError({ text: errorText(e), code: errorCode(e) }));
    return () => { live = false; };
  }, [api, jobId]);
  const steps = useMemo(() => (draft ? buildSteps(draft) : []), [draft]);
  if (error) return <p className="form-error" data-code={error.code ?? undefined}>{error.text}</p>;
  if (draft === undefined) return <Loading />;
  if (!draft) return null;
  const step = steps.find((s) => s.id === at) ?? steps[0];
  const pick = (id: string) => { setAt(id); document.querySelector(".dr-stage")?.scrollIntoView({ block: "start" }); };
  return (
    <section className="draft" aria-label="초안">
      <nav className="dr-nav" aria-label="초안 목차">
        {draft.chapters.map((ch, i) => (
          <div key={ch.id} className="dr-ch" data-chapter={ch.id}>
            <span className="ol-n">{i + 1}</span>
            <span className="dr-ch-title">{ch.title}</span>
            <span className="dr-steps">
              {ch.steps.map((s) => (
                <button key={s.id} type="button" className={`dr-step ${step?.id === s.id ? "is-on" : ""}`} aria-pressed={step?.id === s.id} data-step={s.id} onClick={() => pick(s.id)}>
                  {s.type === "content" ? "본문" : s.type === "quiz" ? "퀴즈" : "실습"}
                </button>
              ))}
            </span>
          </div>
        ))}
      </nav>
      {step ? (
        <div className="dr-stage" data-step={step.id} data-type={step.type}>
          {step.type === "content" ? <ChapterBody key={step.id} step={step} onChapter={(c) => { const t = steps.find((x) => x.chapter.id === c && x.type === "content"); if (t) pick(t.id); }} />
            : step.type === "quiz" ? (
              <article className="reading">
                <p className="r-kicker">{step.chapter.title}</p>
                <h1 className="r-title">퀴즈</h1>
                <QuizItems items={step.items} marks={{}} />
              </article>
            ) : (
              <article className="dr-problem"><ExerciseProblem spec={step.spec} fallbackTitle={step.chapter.title} /></article>
            )}
        </div>
      ) : null}
    </section>
  );
}
