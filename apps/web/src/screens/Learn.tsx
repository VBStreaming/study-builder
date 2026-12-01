import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { conceptLabel, useApi, useBook, type Book } from "../App";
import type { ConceptProgress, QuizGrade, RunResponse } from "../api/types";
import CurriculumTree from "../components/CurriculumTree";
import { Chip, EvidenceList, ErrorState, Header, Icon, Loading, MasteryChip, ViewerButton } from "../components/ui";
import { MASTERY_CLASS, MASTERY_LABEL } from "../lib/labels";
import { handleAnchorClick, renderMarkdown } from "../lib/markdown";
import { useProgress, type Progress } from "../lib/progress";
import { go, href } from "../lib/router";
import { buildSteps, chapterContent, type Step } from "../lib/steps";
import { useViewer } from "../lib/viewer";

// The editor (CodeMirror) only loads on exercise steps.
const CodeEditor = lazy(() => import("../components/CodeEditor"));

function useMedia(q: string) {
  const [m, setM] = useState(() => matchMedia(q).matches);
  useEffect(() => {
    const mq = matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
}

function Md({ md, className = "" }: { md: string; className?: string }) {
  return <div className={`prose ${className}`} onClick={handleAnchorClick} dangerouslySetInnerHTML={{ __html: renderMarkdown(md) }} />;
}

type Update = (fn: (p: Progress) => Progress) => void;
const isStepDone = (s: Step, p: Progress) => (s.type === "quiz" ? Boolean(p.grades[s.quizId]) : Boolean(p.done[s.id]));
/** goorm-style gate: a quiz must be submitted (one stored attempt) before later steps open. */
const blocks = (s: Step, p: Progress) => s.type === "quiz" && !p.grades[s.quizId];

export default function Learn({ jobId, stepId }: { jobId: string; stepId?: string }) {
  const { book, error, notReady } = useBook(jobId);
  const { progress, update, reset } = useProgress(jobId);
  const { viewer, setViewer } = useViewer();
  const narrow = useMedia("(max-width: 1000px)");
  const [drawer, setDrawer] = useState(false);
  const steps = useMemo(() => (book ? buildSteps(book.lesson, book.outline) : []), [book]);

  const lockedFrom = useMemo(() => {
    const b = steps.findIndex((s) => blocks(s, progress));
    return b < 0 ? steps.length : b + 1;
  }, [steps, progress]);
  const idx = steps.findIndex((s) => s.id === stepId);
  const step = idx >= 0 ? steps[idx] : undefined;

  // Missing or locked step ids resolve to the furthest open step.
  useEffect(() => {
    if (!steps.length) return;
    if (idx < 0 || idx >= lockedFrom) {
      const open = steps.slice(0, lockedFrom);
      const fallback = open.find((s) => s.id === progress.last) ?? open.find((s) => !isStepDone(s, progress)) ?? open[open.length - 1] ?? steps[0]!;
      go({ name: "learn", jobId, stepId: fallback.id }, true);
    }
  }, [steps, idx, lockedFrom, progress, jobId]);

  useEffect(() => {
    if (step && progress.last !== step.id) update((p) => ({ ...p, last: step.id }));
    window.scrollTo(0, 0);
    document.querySelectorAll(".p-problem").forEach((el) => el.scrollTo(0, 0));
    setDrawer(false);
  }, [step?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const doneCount = steps.filter((s) => isStepDone(s, progress)).length;
  const percent = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;

  const goTo = useCallback((i: number) => {
    const s = steps[i];
    if (!s) return;
    const cur = steps[idx];
    // Reading counts as done once the learner moves on.
    if (cur && i > idx && cur.type === "content" && !progress.done[cur.id]) update((p) => ({ ...p, done: { ...p.done, [cur.id]: true } }));
    go({ name: "learn", jobId, stepId: s.id });
  }, [steps, idx, progress.done, update, jobId]);

  if (error) return <><Header back="#/" title="학습서" /><ErrorState message={error} /></>;
  if (notReady) return <><Header back="#/" title="학습서" /><ErrorState message="NOT_READY" action={<a className="btn" href={href({ name: "job", jobId })}>진행</a>} /></>;
  if (!book || !step) return <><Header back="#/" title="학습서" /><Loading /></>;

  const canNext = idx + 1 < steps.length && idx + 1 < lockedFrom;
  const isExercise = step.type === "exercise";
  const treeAsColumn = !narrow && !isExercise && viewer.treeOpen;
  const toggleTree = () => (narrow || isExercise ? setDrawer((d) => !d) : setViewer({ treeOpen: !viewer.treeOpen }));
  const title = `${(book.outline?.curriculum.topic ?? "").toUpperCase()} 학습서`;

  const tree = (
    <CurriculumTree jobId={jobId} steps={steps} currentId={step.id} isDone={(s) => isStepDone(s, progress)} isOpen={(i) => i < lockedFrom}
      onNavigate={() => setDrawer(false)} onReset={() => { reset(); go({ name: "learn", jobId, stepId: steps[0]!.id }, true); }} />
  );

  return (
    <div className={`learn is-${step.type}`} data-step={step.id}>
      <header className="lhead">
        <button className="icon-btn" onClick={toggleTree} aria-label={treeAsColumn || drawer ? "커리큘럼 접기" : "커리큘럼 펼치기"} aria-expanded={treeAsColumn || drawer}><Icon name="sidebar" /></button>
        <a className="lhead-title" href="#/">{title}</a>
        <div className="lhead-progress" aria-label={`진도율 ${percent}%`}>
          <div className="lp-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{ width: `${Math.max(percent, 1)}%` }} /></div>
          <span className="lp-text">{percent}%</span>
        </div>
        <ViewerButton />
        <button className="btn btn-sm" onClick={() => goTo(idx - 1)} disabled={idx === 0}>이전</button>
        <button className="btn btn-sm btn-primary" onClick={() => goTo(idx + 1)} disabled={!canNext}>다음</button>
      </header>

      <div className={`learn-body ${treeAsColumn ? "with-tree" : ""}`}>
        {treeAsColumn ? <aside className="tree-col">{tree}</aside> : null}
        <main className="stage">
          {step.type === "content" ? <ContentStep key={step.id} step={step} canNext={canNext} next={() => goTo(idx + 1)} />
            : step.type === "quiz" ? <QuizStep key={step.id} jobId={jobId} step={step} book={book} progress={progress} update={update} canNext={canNext} next={() => goTo(idx + 1)} />
            : <ExerciseStep key={step.id} jobId={jobId} step={step} update={update} />}
        </main>
      </div>

      {drawer && !treeAsColumn ? (
        <div className="drawer-backdrop" onClick={() => setDrawer(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="커리큘럼">
            <div className="drawer-head"><b>{title}</b><button className="icon-btn" onClick={() => setDrawer(false)} aria-label="커리큘럼 닫기"><Icon name="x" /></button></div>
            {tree}
          </aside>
        </div>
      ) : null}
    </div>
  );
}

/* ---------- content: chapter Markdown, known sections folded, evidence per section ---------- */

function ContentStep({ step, canNext, next }: { step: Extract<Step, { type: "content" }>; canNext: boolean; next: () => void }) {
  const sections = step.sections.length ? step.sections : step.outline?.sections ?? [];
  const { title, parts } = useMemo(() => chapterContent(step), [step]);
  return (
    <article className="reading">
      {step.outline ? <MasteryChip level={step.outline.mastery.level} /> : null}
      <h1 className="r-title">{title || step.chapter.title}</h1>
      {parts.map((p, i) => {
        if (p.kind === "intro") return <Md key={i} className="r-intro" md={p.markdown} />;
        if (p.kind === "refs" || p.kind === "references") return (
          <details key={i} className="fold r-refs">
            <summary><Icon name="chevR" size={16} /><b>참고 자료</b></summary>
            {p.kind === "refs" ? <Md md={p.markdown} /> : (
              <div className="prose"><ol>{p.references.map((ref) => (
                <li key={ref.sourceId} id={`source-${ref.sourceId}`} value={ref.n}>
                  {/^https?:\/\//i.test(ref.url)
                    ? <a href={ref.url} target="_blank" rel="noopener noreferrer">{ref.title}</a>
                    : ref.title} — {ref.locator}
                </li>
              ))}</ol></div>
            )}
          </details>
        );
        const sec = sections.find((s) => s.id === p.id);
        const ev = sec?.mastery.evidence ?? [];
        if (sec?.mastery.level === "known") return (
          <details key={i} className="fold fold-known" data-section={sec.id} id={sec.id}>
            <summary><Icon name="chevR" size={16} /><b>아는 내용</b><span>{sec.title}</span></summary>
            <Md md={p.markdown.replace(/^##\s+.+\n/, "")} />
            <EvidenceList evidence={ev} />
          </details>
        );
        return (
          <section key={i} className="r-section" data-section={p.id} id={p.id}>
            <Md md={p.markdown} />
            {ev.length ? (
              <details className="fold r-evidence"><summary><Icon name="chevR" size={16} /><b>근거</b><span className="mono">{ev.length}</span></summary><EvidenceList evidence={ev} /></details>
            ) : null}
          </section>
        );
      })}
      <div className="r-end">
        {canNext ? <button className="btn btn-primary" onClick={next}>다음 스텝<Icon name="chevR" size={18} /></button> : null}
      </div>
    </article>
  );
}

/* ---------- quiz: whole quiz in one submission (one stored attempt), mastery from the response ---------- */

const KEYS = ["A", "B", "C", "D", "E", "F"];

function QuizStep({ jobId, step, book, progress, update, canNext, next }: {
  jobId: string; step: Extract<Step, { type: "quiz" }>; book: Book; progress: Progress; update: Update; canNext: boolean; next: () => void;
}) {
  const api = useApi();
  const saved = progress.grades[step.quizId];
  const [grade, setGrade] = useState<QuizGrade | null>(saved ?? null);
  const [sel, setSel] = useState<Record<string, number>>(() => Object.fromEntries((saved?.results ?? []).map((r) => [r.itemId, r.selectedIndex])));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const all = step.items.every((it) => sel[it.id] !== undefined);

  async function submit() {
    setBusy(true); setErr(null);
    try {
      const g = await api.submitQuiz(jobId, step.quizId, step.items.map((it) => ({ itemId: it.id, selectedIndex: sel[it.id]! })));
      setGrade(g);
      update((p) => ({ ...p, grades: { ...p.grades, [step.quizId]: g } }));
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }
  const concepts = new Set(step.items.flatMap((i) => i.conceptIds));
  const mastery: ConceptProgress[] = (grade?.mastery ?? []).filter((m) => concepts.has(m.conceptId));

  return (
    <article className="reading">
      <p className="r-kicker">{step.chapter.title}</p>
      <h1 className="r-title">퀴즈</h1>
      {step.items.map((it, n) => {
        const r = grade?.results.find((x) => x.itemId === it.id);
        return (
          <section key={it.id} className={`qz ${r ? (r.correct ? "is-correct" : "is-wrong") : ""}`} data-item={it.id}>
            <div className="qz-label">퀴즈 {step.items.length > 1 ? n + 1 : ""}</div>
            <p className="qz-q">{it.question}</p>
            <div className="qz-opts" role="radiogroup" aria-label={`퀴즈 ${n + 1}`}>
              {it.options.map((opt, i) => {
                const on = sel[it.id] === i;
                const cls = r ? (i === r.correctIndex ? "is-correct" : on ? "is-wrong" : "") : on ? "is-sel" : "";
                return (
                  <button key={i} type="button" role="radio" aria-checked={on} className={`qz-opt ${cls}`} disabled={Boolean(grade) || busy} onClick={() => setSel((s) => ({ ...s, [it.id]: i }))}>
                    <span className="qz-radio" aria-hidden>{r && i === r.correctIndex ? <Icon name="check" size={14} /> : r && on ? <Icon name="x" size={14} /> : <i />}</span>
                    <span className="sr-only">{KEYS[i]}</span>
                    <span className="qz-text">{opt}</span>
                  </button>
                );
              })}
            </div>
            {r?.rationale ? <p className="qz-why"><b>해설</b>{r.rationale}</p> : null}
          </section>
        );
      })}

      <div className="qz-foot">
        {grade ? (
          <>
            <span className={`qz-score ${grade.score === grade.total ? "ok" : "bad"}`}>{grade.score === grade.total ? "정답" : "오답"} <b className="mono">{grade.score}/{grade.total}</b></span>
            <span className="header-spacer" />
            <button className="btn" onClick={() => { setGrade(null); setSel({}); }}>다시 풀기</button>
            {canNext ? <button className="btn btn-primary" onClick={next}>다음 스텝<Icon name="chevR" size={18} /></button> : null}
          </>
        ) : (
          <>
            <span className="qz-err" role="status">{err ?? ""}</span>
            <span className="header-spacer" />
            <button className="btn btn-primary" onClick={submit} disabled={!all || busy}>{busy ? <span className="spinner" /> : null}제출</button>
          </>
        )}
      </div>

      {grade && mastery.length ? (
        <section className="qz-mastery" aria-label="지식 수준">
          <a className="qz-mastery-head" href={href({ name: "knowledge", jobId })}>지식 수준<Icon name="chevR" size={16} /></a>
          <ul>
            {mastery.map((m) => (
              <li key={m.conceptId} data-concept={m.conceptId}>
                <span>{conceptLabel(book.packs, m.conceptId)}</span>
                <span className="mono muted">{m.correct}/{m.answered}</span>
                <Chip dot={false} kind={MASTERY_CLASS[m.level]}>{MASTERY_LABEL[m.level]}</Chip>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}

/* ---------- exercise: problem | editor + console (Figma 6:71 / 6:161) ---------- */

interface LogEntry { at: string; file: string; res: RunResponse | null; error?: string }
const fmtJson = (b: unknown) => JSON.stringify(b).replace(/":/g, '": ').replace(/,"/g, ', "').replace(/^\{/, "{ ").replace(/\}$/, " }");
const pretty = (s: string) => { try { return fmtJson(JSON.parse(s)); } catch { return s; } };

function ExerciseStep({ jobId, step, update }: { jobId: string; step: Extract<Step, { type: "exercise" }>; update: Update }) {
  const api = useApi();
  const p = step.spec;
  const storeKey = `sb.code.${jobId}.${step.exerciseId}`;
  const starter = useMemo(() => Object.fromEntries(p.starterFiles.map((f) => [f.path, f.content])), [p]);
  const [files, setFiles] = useState<Record<string, string>>(() => {
    try { return { ...starter, ...(JSON.parse(localStorage.getItem(storeKey) ?? "{}") as Record<string, string>) }; } catch { return starter; }
  });
  const [active, setActive] = useState(p.starterFiles[0]?.path ?? "");
  const [log, setLog] = useState<LogEntry[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => localStorage.setItem(storeKey, JSON.stringify(files)), 400);
    return () => clearTimeout(t);
  }, [files, storeKey]);

  async function run() {
    setBusy(true);
    const at = new Date().toLocaleTimeString("en-GB");
    const file = p.deliverable?.entry || active;
    try {
      const editorFiles = p.starterFiles.map(({ path }) => ({ path, content: files[path] ?? "" }));
      const res = await api.runExercise(jobId, step.exerciseId, editorFiles.length ? { files: editorFiles } : undefined);
      setLog((l) => [...l, { at, file, res }]);
      update((pr) => ({ ...pr, done: { ...pr.done, [step.id]: true }, runs: { ...pr.runs, [step.id]: (pr.runs[step.id] ?? 0) + 1 } }));
    } catch (e) {
      setLog((l) => [...l, { at, file, res: null, error: e instanceof Error ? e.message : String(e) }]);
    } finally { setBusy(false); }
  }
  const last = log[log.length - 1];
  const lastStatus = last?.res ? String(last.res.body.status ?? last.res.httpStatus) : last ? "error" : null;
  const dirty = p.starterFiles.some((f) => files[f.path] !== f.content);

  return (
    <div className="ide-split">
      <section className="p-problem" aria-label="문제">
        <p className="p-kicker">실습</p>
        <h1 className="p-title">{p.title || step.chapter.title}</h1>
        <Md className="p-text" md={p.problem} />
        {p.deliverable ? <p className="p-deliv mono">{p.deliverable.entry}{p.deliverable.functionName ? ` · ${p.deliverable.functionName}()` : ""}</p> : null}
        {p.criteria.length ? (<><h2 className="p-h">조건</h2><ul className="p-list">{p.criteria.map((c) => <li key={c.id}><Md md={c.description} /></li>)}</ul></>) : null}
        {p.publicExamples.length ? <h2 className="p-h">예시</h2> : null}
        {p.publicExamples.map((ex) => (
          <div className="p-ex mono" key={ex.id} data-example={ex.id}>
            <div>{pretty(ex.input)}</div>
            <div className="p-ex-out">→ {ex.expected}</div>
          </div>
        ))}
      </section>

      <section className="p-ide" aria-label="코드">
        <div className="ide-bar">
          <div className="ide-files" role="tablist">
            {p.starterFiles.map((f) => (
              <button key={f.path} role="tab" aria-selected={f.path === active} className={`ide-file ${f.path === active ? "is-on" : ""}`} onClick={() => setActive(f.path)}>
                <Icon name="file" size={15} />{f.path}{files[f.path] !== f.content ? <i className="mod-dot" aria-label="수정됨" /> : null}
              </button>
            ))}
          </div>
          <span className="header-spacer" />
          <button className="icon-btn" aria-label="초기화" onClick={() => { if (!dirty || confirm("초기화?")) setFiles(starter); }} disabled={!dirty}><Icon name="reset" size={18} /></button>
          <button className="btn btn-sm btn-primary" onClick={run} disabled={busy}>{busy ? <span className="spinner" /> : null}실행</button>
        </div>
        <div className="ide-editor">
          {active ? <Suspense fallback={<Loading />}><CodeEditor key={active} label={active} language={p.language} value={files[active] ?? ""} onChange={(v) => setFiles((f) => ({ ...f, [active]: v }))} /></Suspense> : null}
        </div>
        <div className="console" aria-label="콘솔">
          <div className="console-head">
            <b>콘솔</b>
            {lastStatus ? <Chip kind={lastStatus === "not_implemented" ? "chip-warning" : lastStatus === "error" ? "chip-danger" : "chip-neutral"}><span className="mono">{lastStatus}</span></Chip> : null}
          </div>
          <pre className="term" aria-live="polite">
            {log.map((e, i) => (
              <span key={i} className="term-entry">
                <span className="t-dim">&gt; run {e.file}</span><span className="t-time">{e.at}{e.res ? ` · ${e.res.httpStatus}` : ""}</span>{"\n"}
                {e.res ? <span className={`t-body st-${String(e.res.body.status ?? "")}`}>{fmtJson(e.res.body)}</span> : <span className="t-body st-error">{e.error}</span>}{"\n"}
              </span>
            ))}
          </pre>
        </div>
      </section>
    </div>
  );
}
