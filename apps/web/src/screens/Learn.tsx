import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { conceptLabel, useApi, useBook, type Book } from "../App";
import { errorCode, errorText } from "../api/client";
import type { ConceptProgress, ExerciseAction, QuizAttempt, QuizGrade, Reference, RunResponse } from "../api/types";
import CurriculumTree from "../components/CurriculumTree";
import { Chip, EvidenceList, ErrorState, Header, Icon, Loading, MasteryChip, ViewerButton } from "../components/ui";
import { fmtDate, MASTERY_CLASS, MASTERY_LABEL } from "../lib/labels";
import { handleAnchorClick, renderMarkdown } from "../lib/markdown";
import { useProgress, type Progress } from "../lib/progress";
import { go, href } from "../lib/router";
import { SETTINGS } from "../lib/settings";
import { buildSteps, chapterLead, type ContentStep as ContentStepT, type Step } from "../lib/steps";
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
/** Server attempt history (GET /quiz-attempts) decides whether a quiz is passed; SETTINGS.quizGate decides what counts. */
const passed = (quizId: string, attempts: QuizAttempt[]) =>
  attempts.some((a) => a.quizId === quizId && (SETTINGS.quizGate === "submitted" || a.score === a.total));
const isStepDone = (s: Step, p: Progress, attempts: QuizAttempt[]) => (s.type === "quiz" ? passed(s.quizId, attempts) : Boolean(p.done[s.id]));

export default function Learn({ jobId, stepId }: { jobId: string; stepId?: string }) {
  const api = useApi();
  const { book, error, notReady } = useBook(jobId);
  const { progress, update } = useProgress(jobId);
  const [attempts, setAttempts] = useState<QuizAttempt[] | null>(null);
  const [attemptsError, setAttemptsError] = useState<string | null>(null);
  const { viewer, setViewer } = useViewer();
  const narrow = useMedia("(max-width: 1000px)");
  const [drawer, setDrawer] = useState(false);
  const steps = useMemo(() => (book ? buildSteps(book.lesson) : []), [book]);

  const refreshAttempts = useCallback(async () => {
    try { setAttempts(await api.listQuizAttempts(jobId)); setAttemptsError(null); } catch (e) { setAttemptsError(errorText(e)); setAttempts((a) => a ?? []); }
  }, [api, jobId]);
  useEffect(() => { if (book) void refreshAttempts(); }, [book, refreshAttempts]);

  const lockedFrom = useMemo(() => {
    if (!attempts) return 1;
    const b = steps.findIndex((s) => s.type === "quiz" && !passed(s.quizId, attempts));
    return b < 0 ? steps.length : b + 1;
  }, [steps, attempts]);
  const idx = steps.findIndex((s) => s.id === stepId);
  const step = idx >= 0 ? steps[idx] : undefined;

  // Missing or locked step ids resolve to the furthest open step (once the server history is in).
  useEffect(() => {
    if (!steps.length || !attempts) return;
    if (idx < 0 || idx >= lockedFrom) {
      const open = steps.slice(0, lockedFrom);
      const fallback = open.find((s) => s.id === progress.last) ?? open.find((s) => !isStepDone(s, progress, attempts)) ?? open[open.length - 1] ?? steps[0]!;
      go({ name: "learn", jobId, stepId: fallback.id }, true);
    }
  }, [steps, idx, lockedFrom, progress, attempts, jobId]);

  useEffect(() => {
    if (step && progress.last !== step.id) update((p) => ({ ...p, last: step.id }));
    window.scrollTo(0, 0);
    document.querySelectorAll(".p-problem").forEach((el) => el.scrollTo(0, 0));
    setDrawer(false);
  }, [step?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const done = attempts ? steps.filter((s) => isStepDone(s, progress, attempts)).length : 0;
  const percent = steps.length ? Math.round((done / steps.length) * 100) : 0;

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
  if (!book || !step || !attempts) return <><Header back="#/" title="학습서" /><Loading /></>;

  const canNext = idx + 1 < steps.length && idx + 1 < lockedFrom;
  const isExercise = step.type === "exercise";
  const treeAsColumn = !narrow && !isExercise && viewer.treeOpen;
  const toggleTree = () => (narrow || isExercise ? setDrawer((d) => !d) : setViewer({ treeOpen: !viewer.treeOpen }));
  const title = `${book.job.topic.toUpperCase()} 학습서`;

  const tree = (
    <CurriculumTree jobId={jobId} steps={steps} currentId={step.id} isDone={(s) => isStepDone(s, progress, attempts)} isOpen={(i) => i < lockedFrom}
      onNavigate={() => setDrawer(false)} />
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
          {attemptsError ? <p className="form-error">{attemptsError}</p> : null}
          {step.type === "content" ? <ContentStep key={step.id} step={step} canNext={canNext} next={() => goTo(idx + 1)} />
            : step.type === "quiz" ? <QuizStep key={step.id} jobId={jobId} step={step} book={book} attempts={attempts.filter((a) => a.quizId === step.quizId)} onSubmitted={refreshAttempts} canNext={canNext} next={() => goTo(idx + 1)} />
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

/* ---------- content: /lesson sections[] — Markdown, mastery chip, evidence, references; known sections folded ---------- */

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

function SectionMeta({ section, anchored }: { section: ContentStepT["sections"][number]; anchored: Set<string> }) {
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

function ContentStep({ step, canNext, next }: { step: ContentStepT; canNext: boolean; next: () => void }) {
  const lead = useMemo(() => chapterLead(step), [step]);
  const anchored = new Set<string>();
  return (
    <article className="reading">
      <h1 className="r-title">{step.chapter.title}</h1>
      {lead ? <Md className="r-intro" md={lead} /> : null}
      {step.sections.map((sec) => {
        if (sec.mastery.level === "known") return (
          <details key={sec.id} className="fold fold-known" data-section={sec.id} data-mastery="known" id={sec.id}>
            <summary><Icon name="chevR" size={16} /><b>{MASTERY_LABEL.known}</b><span>{sec.title}</span></summary>
            <Md md={sec.markdown.replace(/^##\s+.+\n/, "")} />
            <SectionMeta section={sec} anchored={anchored} />
          </details>
        );
        return (
          <section key={sec.id} className="r-section" data-section={sec.id} data-mastery={sec.mastery.level} id={sec.id}>
            <div className="r-sec-chip"><MasteryChip level={sec.mastery.level} /></div>
            <Md md={sec.markdown} />
            <SectionMeta section={sec} anchored={anchored} />
          </section>
        );
      })}
      {!step.sections.length ? <Md md={step.markdown} /> : null}
      <div className="r-end">
        {canNext ? <button className="btn btn-primary" onClick={next}>다음 스텝<Icon name="chevR" size={18} /></button> : null}
      </div>
    </article>
  );
}

/* ---------- quiz: whole quiz in one submission (one stored attempt); history from GET /quiz-attempts ---------- */

const KEYS = ["A", "B", "C", "D", "E", "F"];

function QuizStep({ jobId, step, book, attempts, onSubmitted, canNext, next }: {
  jobId: string; step: Extract<Step, { type: "quiz" }>; book: Book; attempts: QuizAttempt[]; onSubmitted: () => Promise<void>; canNext: boolean; next: () => void;
}) {
  const api = useApi();
  const last = attempts[attempts.length - 1];
  /** this session's grade (results + rationale + mastery); the history itself has scores and answers only */
  const [grade, setGrade] = useState<QuizGrade | null>(null);
  const [retaking, setRetaking] = useState(!last);
  const [sel, setSel] = useState<Record<string, number>>(() => Object.fromEntries((last?.answers ?? []).map((a) => [a.itemId, a.selectedIndex])));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ text: string; code: string | null } | null>(null);
  const all = step.items.every((it) => sel[it.id] !== undefined);
  const locked = busy || Boolean(grade) || !retaking;

  async function submit() {
    setBusy(true); setErr(null);
    try {
      const g = await api.submitQuiz(jobId, step.quizId, step.items.map((it) => ({ itemId: it.id, selectedIndex: sel[it.id]! })));
      setGrade(g);
      setRetaking(false);
      await onSubmitted();
    } catch (e) { setErr({ text: errorText(e), code: errorCode(e) }); } finally { setBusy(false); }
  }
  const concepts = new Set(step.items.flatMap((i) => i.conceptIds));
  const mastery: ConceptProgress[] = (grade?.mastery ?? []).filter((m) => concepts.has(m.conceptId));
  const shown = grade ?? (!retaking && last ? { score: last.score, total: last.total } : null);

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
                  <button key={i} type="button" role="radio" aria-checked={on} className={`qz-opt ${cls}`} disabled={locked} onClick={() => setSel((s) => ({ ...s, [it.id]: i }))}>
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
        {shown ? (
          <>
            <span className={`qz-score ${shown.score === shown.total ? "ok" : "bad"}`}>{shown.score === shown.total ? "정답" : "오답"} <b className="mono">{shown.score}/{shown.total}</b></span>
            <span className="header-spacer" />
            <button className="btn" onClick={() => { setGrade(null); setSel({}); setRetaking(true); }}>다시 풀기</button>
            {canNext ? <button className="btn btn-primary" onClick={next}>다음 스텝<Icon name="chevR" size={18} /></button> : null}
          </>
        ) : (
          <>
            <span className="qz-err" role="status">{err ? <>{err.text}{err.code ? <span className="mono muted"> {err.code}</span> : null}</> : ""}</span>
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

      {attempts.length ? (
        <section className="qz-history" aria-label="시도 이력">
          <h2 className="qz-history-head">시도 이력</h2>
          <ol>
            {[...attempts].reverse().map((a, i) => (
              <li key={a.id} data-attempt={a.id} className={a.score === a.total ? "ok" : ""}>
                <span className="mono qh-n">{attempts.length - i}</span>
                <time className="qh-time" dateTime={a.submittedAt}>{fmtDate(a.submittedAt)}</time>
                <span className="header-spacer" />
                <b className="mono qh-score">{a.score}/{a.total}</b>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </article>
  );
}

/* ---------- exercise: problem | editor + console (Figma 6:71 / 6:161); run and submit send {files, stdin?} ---------- */

interface LogEntry { at: string; action: ExerciseAction; file: string; status: number; body: unknown }
const fmtJson = (b: unknown) => JSON.stringify(b, null, 1).replace(/\n\s*/g, " ");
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
  const [stdin, setStdin] = useState("");
  const [stdinOpen, setStdinOpen] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [busy, setBusy] = useState<ExerciseAction | null>(null);

  useEffect(() => {
    const t = setTimeout(() => localStorage.setItem(storeKey, JSON.stringify(files)), 400);
    return () => clearTimeout(t);
  }, [files, storeKey]);

  async function send(action: ExerciseAction) {
    setBusy(action);
    const at = new Date().toLocaleTimeString("en-GB");
    const file = p.deliverable?.entry || active;
    const body = { files: p.starterFiles.map(({ path }) => ({ path, content: files[path] ?? "" })), ...(stdin ? { stdin } : {}) };
    try {
      const res: RunResponse = await api.exercise(jobId, step.exerciseId, action, body);
      setLog((l) => [...l, { at, action, file, status: res.httpStatus, body: res.body }]);
      update((pr) => ({ ...pr, done: { ...pr.done, [step.id]: true }, runs: { ...pr.runs, [step.id]: (pr.runs[step.id] ?? 0) + 1 } }));
    } catch (e) {
      const status = e && typeof e === "object" && "status" in e ? Number((e as { status: number }).status) : 0;
      const errBody = e && typeof e === "object" && "body" in e ? (e as { body: unknown }).body : { error: { message: errorText(e) } };
      setLog((l) => [...l, { at, action, file, status, body: errBody }]);
    } finally { setBusy(null); }
  }
  const last = log[log.length - 1];
  const lastStatus = last ? (last.status >= 400 || last.status === 0 ? "error" : String((last.body as { status?: unknown })?.status ?? last.status)) : null;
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
          <button className="btn btn-sm" onClick={() => send("run")} disabled={busy !== null}>{busy === "run" ? <span className="spinner" /> : null}실행</button>
          <button className="btn btn-sm btn-primary" onClick={() => send("submit")} disabled={busy !== null}>{busy === "submit" ? <span className="spinner" /> : null}제출</button>
        </div>
        <div className="ide-editor">
          {active ? <Suspense fallback={<Loading />}><CodeEditor key={active} label={active} language={p.language} value={files[active] ?? ""} onChange={(v) => setFiles((f) => ({ ...f, [active]: v }))} /></Suspense> : null}
        </div>
        <div className="console" aria-label="콘솔">
          <div className="console-head">
            <b>콘솔</b>
            <button className={`console-tab ${stdinOpen ? "is-on" : ""}`} aria-pressed={stdinOpen} onClick={() => setStdinOpen((o) => !o)}>입력{stdin ? <i className="mod-dot" aria-hidden /> : null}</button>
            <span className="header-spacer" />
            {lastStatus ? <Chip kind={lastStatus === "not_implemented" ? "chip-warning" : lastStatus === "error" ? "chip-danger" : "chip-neutral"}><span className="mono">{lastStatus}</span></Chip> : null}
          </div>
          {stdinOpen ? <textarea className="stdin mono" aria-label="stdin" value={stdin} onChange={(e) => setStdin(e.target.value)} spellCheck={false} rows={3} /> : null}
          <pre className="term" aria-live="polite">
            {log.map((e, i) => (
              <span key={i} className="term-entry" data-action={e.action}>
                <span className="t-dim">&gt; {e.action} {e.file}</span><span className="t-time">{e.at} · {e.status || "—"}</span>{"\n"}
                <span className={`t-body st-${e.status >= 400 || e.status === 0 ? "error" : String((e.body as { status?: unknown })?.status ?? "")}`}>{fmtJson(e.body)}</span>{"\n"}
              </span>
            ))}
          </pre>
        </div>
      </section>
    </div>
  );
}
