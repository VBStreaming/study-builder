import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { conceptLabel, useApi, useBook, type Book } from "../App";
import { errorCode, errorText } from "../api/client";
import type { ConceptProgress, ExerciseAction, ExerciseRun, LearningProgress, QuizAttempt, QuizGrade, RunResponse } from "../api/types";
import CurriculumTree from "../components/CurriculumTree";
import { ChapterBody, ExerciseProblem, fmtJson, QuizItems, type ItemMark } from "../components/LessonView";
import { Chip, ErrorState, Header, Icon, Loading, ViewerButton } from "../components/ui";
import { fmtDate, MASTERY_CLASS, MASTERY_LABEL } from "../lib/labels";
import { go, href } from "../lib/router";
import { SETTINGS } from "../lib/settings";
import { buildSteps, type Step } from "../lib/steps";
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

/**
 * Everything that marks progress comes from the server: GET /progress (readSteps, runs) and
 * GET /quiz-attempts. Nothing about reading, runs or grades is kept in the browser.
 */
interface Server { progress: LearningProgress; attempts: QuizAttempt[] }
/** SETTINGS.quizGate decides what counts as passing (currently: any stored attempt). */
const passed = (quizId: string, attempts: QuizAttempt[]) =>
  attempts.some((a) => a.quizId === quizId && (SETTINGS.quizGate === "submitted" || a.score === a.total));
function isStepDone(s: Step, srv: Server) {
  if (s.type === "quiz") return passed(s.quizId, srv.attempts);
  if (s.type === "exercise") return srv.progress.readSteps.includes(s.id) || srv.progress.runs.some((r) => r.exerciseId === s.exerciseId);
  return srv.progress.readSteps.includes(s.id);
}

export default function Learn({ jobId, stepId }: { jobId: string; stepId?: string }) {
  const api = useApi();
  const { book, error, notReady } = useBook(jobId);
  const [srv, setSrv] = useState<Server | null>(null);
  const [srvError, setSrvError] = useState<string | null>(null);
  const { viewer, setViewer } = useViewer();
  const narrow = useMedia("(max-width: 1000px)");
  const [drawer, setDrawer] = useState(false);
  const steps = useMemo(() => (book ? buildSteps(book.lesson) : []), [book]);

  const refresh = useCallback(async () => {
    try {
      const [progress, attempts] = await Promise.all([api.getProgress(jobId), api.listQuizAttempts(jobId)]);
      setSrv({ progress, attempts });
      setSrvError(null);
    } catch (e) {
      setSrvError(errorText(e));
      setSrv((s) => s ?? { progress: { mastery: [], readSteps: [], runs: [] }, attempts: [] });
    }
  }, [api, jobId]);
  useEffect(() => { if (book) void refresh(); }, [book, refresh]);

  const lockedFrom = useMemo(() => {
    if (!srv) return 1;
    const b = steps.findIndex((s) => s.type === "quiz" && !passed(s.quizId, srv.attempts));
    return b < 0 ? steps.length : b + 1;
  }, [steps, srv]);
  const idx = steps.findIndex((s) => s.id === stepId);
  const step = idx >= 0 ? steps[idx] : undefined;

  // Missing or locked step ids resolve to the first open step not done yet (server state).
  useEffect(() => {
    if (!steps.length || !srv) return;
    if (idx < 0 || idx >= lockedFrom) {
      const open = steps.slice(0, lockedFrom);
      const fallback = open.find((s) => !isStepDone(s, srv)) ?? open[open.length - 1] ?? steps[0]!;
      go({ name: "learn", jobId, stepId: fallback.id }, true);
    }
  }, [steps, idx, lockedFrom, srv, jobId]);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelectorAll(".p-problem").forEach((el) => el.scrollTo(0, 0));
    setDrawer(false);
  }, [step?.id]);

  const done = srv ? steps.filter((s) => isStepDone(s, srv)).length : 0;
  const percent = steps.length ? Math.round((done / steps.length) * 100) : 0;

  /**
   * Leaving a content step by any route (다음/이전, tree, links, keyboard, another screen) records it read:
   * POST /steps/:stepId/read, once per step (skipped when /progress already lists it).
   */
  const sent = useRef(new Set<string>());
  const markRead = useRef<(s: Step) => void>(() => {});
  markRead.current = (s) => {
    if (s.type !== "content" || sent.current.has(s.id) || srv?.progress.readSteps.includes(s.id)) return;
    sent.current.add(s.id);
    api.markStepRead(jobId, s.id).then(refresh, (e: unknown) => { sent.current.delete(s.id); setSrvError(errorText(e)); });
  };
  /*
   * Closing or reloading the tab (pagehide) or hiding it: one keepalive read for the content step on
   * screen, only once it has been visible for SETTINGS.exitReadMs in total (time stops while hidden).
   * Failures are ignored.
   */
  const seen = useRef<{ stepId: string | null; ms: number; since: number | null }>({ stepId: null, ms: 0, since: null });
  const settle = () => { const v = seen.current; if (v.since !== null) { v.ms += Date.now() - v.since; v.since = null; } };
  useEffect(() => {
    seen.current = { stepId: step?.id ?? null, ms: 0, since: document.visibilityState === "visible" ? Date.now() : null };
  }, [step?.id]);
  const exitRead = useRef<() => void>(() => {});
  exitRead.current = () => {
    settle();
    if (!step || step.type !== "content" || seen.current.stepId !== step.id || seen.current.ms < SETTINGS.exitReadMs) return;
    if (sent.current.has(step.id) || srv?.progress.readSteps.includes(step.id)) return;
    sent.current.add(step.id);
    api.markStepReadOnExit(jobId, step.id);
  };
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") exitRead.current();
      else if (seen.current.since === null) seen.current.since = Date.now();
    };
    const onPageHide = () => exitRead.current();
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => { window.removeEventListener("pagehide", onPageHide); document.removeEventListener("visibilitychange", onVisibility); };
  }, []);
  const shown = useRef<string | null>(null);
  useEffect(() => {
    if (!step) return;
    const s = step;
    shown.current = s.id;
    return () => {
      shown.current = null;
      // Deferred so a StrictMode re-mount of the same step is not taken for leaving it.
      window.setTimeout(() => { if (shown.current !== s.id) markRead.current(s); }, 0);
    };
  }, [step]);

  const goTo = useCallback((i: number) => {
    const s = steps[i];
    if (s) go({ name: "learn", jobId, stepId: s.id });
  }, [steps, jobId]);
  const openStep = useCallback((stepId: string) => {
    if (steps.some((x) => x.id === stepId)) go({ name: "learn", jobId, stepId });
  }, [steps, jobId]);

  if (error) return <><Header back="#/" title="학습서" /><ErrorState message={error} /></>;
  if (notReady) return <><Header back="#/" title="학습서" /><ErrorState message="NOT_READY" action={<a className="btn" href={href({ name: "job", jobId })}>진행</a>} /></>;
  if (!book || !step || !srv) return <><Header back="#/" title="학습서" /><Loading /></>;

  const canNext = idx + 1 < steps.length && idx + 1 < lockedFrom;
  const isExercise = step.type === "exercise";
  const treeAsColumn = !narrow && !isExercise && viewer.treeOpen;
  const toggleTree = () => (narrow || isExercise ? setDrawer((d) => !d) : setViewer({ treeOpen: !viewer.treeOpen }));
  const title = `${book.job.topic.toUpperCase()} 학습서`;

  const tree = (
    <CurriculumTree jobId={jobId} steps={steps} currentId={step.id} isDone={(s) => isStepDone(s, srv)} isOpen={(i) => i < lockedFrom}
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
          {srvError ? <p className="form-error">{srvError}</p> : null}
          {step.type === "content"
            ? <ChapterBody key={step.id} step={step} onStep={openStep} footer={<div className="r-end">{canNext ? <button className="btn btn-primary" onClick={() => goTo(idx + 1)}>다음 스텝<Icon name="chevR" size={18} /></button> : null}</div>} />
            : step.type === "quiz"
            ? <QuizStep key={step.id} jobId={jobId} step={step} book={book} attempts={srv.attempts.filter((a) => a.quizId === step.quizId)} onSubmitted={refresh} canNext={canNext} next={() => goTo(idx + 1)} />
            : <ExerciseStep key={step.id} jobId={jobId} step={step} runs={srv.progress.runs.filter((r) => r.exerciseId === step.exerciseId)} onAction={refresh} />}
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

/* ---------- quiz: whole quiz in one submission (one stored attempt); history and per-item marks from GET /quiz-attempts ---------- */

function QuizStep({ jobId, step, book, attempts, onSubmitted, canNext, next }: {
  jobId: string; step: Extract<Step, { type: "quiz" }>; book: Book; attempts: QuizAttempt[]; onSubmitted: () => Promise<void>; canNext: boolean; next: () => void;
}) {
  const api = useApi();
  const last = attempts[attempts.length - 1];
  /** this session's grade (adds the right option, rationale and mastery); after a reload the last stored attempt shows per-item correctness */
  const [grade, setGrade] = useState<QuizGrade | null>(null);
  const [retaking, setRetaking] = useState(!last);
  const [sel, setSel] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ text: string; code: string | null } | null>(null);
  const all = step.items.every((it) => sel[it.id] !== undefined);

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
  const shown = grade ?? (!retaking && last ? last : null);
  const marks: Record<string, ItemMark> = grade
    ? Object.fromEntries(grade.results.map((r) => [r.itemId, { selectedIndex: r.selectedIndex, correct: r.correct, correctIndex: r.correctIndex, rationale: r.rationale }]))
    : !retaking && last
    ? Object.fromEntries(last.answers.map((a) => [a.itemId, { selectedIndex: a.selectedIndex, correct: a.correct }]))
    : Object.fromEntries(Object.entries(sel).map(([k, v]) => [k, { selectedIndex: v }]));
  const order = new Map(step.items.map((it, i) => [it.id, i]));

  return (
    <article className="reading">
      <p className="r-kicker">{step.chapter.title}</p>
      <h1 className="r-title">퀴즈</h1>
      <QuizItems items={step.items} marks={marks} onSelect={retaking && !busy ? (id, i) => setSel((s) => ({ ...s, [id]: i })) : undefined} />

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
                <span className="qh-marks" aria-label="문항별 정오">
                  {[...a.answers].sort((x, y) => (order.get(x.itemId) ?? 0) - (order.get(y.itemId) ?? 0)).map((x) => (
                    <i key={x.itemId} className={x.correct ? "ok" : "bad"} data-correct={String(x.correct)}>{x.correct ? <Icon name="check" size={12} /> : <Icon name="x" size={12} />}</i>
                  ))}
                </span>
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

/* ---------- exercise: problem | editor + console (Figma 6:71 / 6:161); run and submit send {files, stdin?}; history from /progress runs ---------- */

interface LogEntry { at: string; action: ExerciseAction; file: string; status: number; body: unknown }
const clock = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("en-GB"); };

function ExerciseStep({ jobId, step, runs, onAction }: { jobId: string; step: Extract<Step, { type: "exercise" }>; runs: ExerciseRun[]; onAction: () => Promise<void> }) {
  const api = useApi();
  const p = step.spec;
  // The editor draft (not a learning record) is kept per exercise so a reload does not lose code.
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
  const activeFile = p.starterFiles.find((f) => f.path === active);
  const readOnly = activeFile?.editable === false;

  useEffect(() => {
    const t = setTimeout(() => localStorage.setItem(storeKey, JSON.stringify(files)), 400);
    return () => clearTimeout(t);
  }, [files, storeKey]);

  async function send(action: ExerciseAction) {
    setBusy(action);
    const at = new Date().toISOString();
    const file = p.deliverable?.entry || active;
    const body = { files: p.starterFiles.map(({ path }) => ({ path, content: files[path] ?? "" })), ...(stdin ? { stdin } : {}) };
    try {
      const res: RunResponse = await api.exercise(jobId, step.exerciseId, action, body);
      setLog((l) => [...l, { at, action, file, status: res.httpStatus, body: res.body }]);
      await onAction();
    } catch (e) {
      const status = e && typeof e === "object" && "status" in e ? Number((e as { status: number }).status) : 0;
      const errBody = e && typeof e === "object" && "body" in e ? (e as { body: unknown }).body : { error: { message: errorText(e) } };
      setLog((l) => [...l, { at, action, file, status, body: errBody }]);
    } finally { setBusy(null); }
  }
  // Runs recorded by the server before this visit; this visit's accepted actions are shown with their responses.
  const accepted = log.filter((e) => e.status === 200).length;
  const earlier = runs.slice(0, Math.max(0, runs.length - accepted));
  const last = log[log.length - 1];
  const failed = (e: LogEntry) => e.status >= 400 || e.status === 0;
  const lastStatus = last ? (failed(last) ? "error" : String((last.body as { status?: unknown })?.status ?? last.status)) : null;
  const dirty = p.starterFiles.some((f) => files[f.path] !== f.content);

  return (
    <div className="ide-split">
      <section className="p-problem" aria-label="문제">
        <ExerciseProblem spec={p} fallbackTitle={step.chapter.title} />
      </section>

      <section className="p-ide" aria-label="코드">
        <div className="ide-bar">
          <div className="ide-files" role="tablist">
            {p.starterFiles.map((f) => (
              <button key={f.path} role="tab" aria-selected={f.path === active} className={`ide-file ${f.path === active ? "is-on" : ""}`} onClick={() => setActive(f.path)}>
                <Icon name={f.editable === false ? "lock" : "file"} size={15} />{f.path}{files[f.path] !== f.content ? <i className="mod-dot" aria-label="수정됨" /> : null}
              </button>
            ))}
          </div>
          <span className="header-spacer" />
          <button className="icon-btn" aria-label="초기화" onClick={() => { if (!dirty || confirm("초기화?")) setFiles(starter); }} disabled={!dirty}><Icon name="reset" size={18} /></button>
          <button className="btn btn-sm" onClick={() => send("run")} disabled={busy !== null}>{busy === "run" ? <span className="spinner" /> : null}실행</button>
          <button className="btn btn-sm btn-primary" onClick={() => send("submit")} disabled={busy !== null}>{busy === "submit" ? <span className="spinner" /> : null}제출</button>
        </div>
        <div className="ide-editor">
          {active ? <Suspense fallback={<Loading />}><CodeEditor key={active} label={active} language={p.language} value={files[active] ?? ""} readOnly={readOnly} onChange={(v) => { if (!readOnly) setFiles((f) => ({ ...f, [active]: v })); }} /></Suspense> : null}
        </div>
        <div className="console" aria-label="콘솔">
          <div className="console-head">
            <b>콘솔</b>
            <button className={`console-tab ${stdinOpen ? "is-on" : ""}`} aria-pressed={stdinOpen} onClick={() => setStdinOpen((o) => !o)}>입력{stdin ? <i className="mod-dot" aria-hidden /> : null}</button>
            <span className="header-spacer" />
            {runs.length ? <span className="console-count mono" data-runs={runs.length}>{runs.filter((r) => r.action === "run").length} run · {runs.filter((r) => r.action === "submit").length} submit</span> : null}
            {lastStatus ? <Chip kind={lastStatus === "not_implemented" ? "chip-warning" : lastStatus === "error" ? "chip-danger" : "chip-neutral"}><span className="mono">{lastStatus}</span></Chip> : null}
          </div>
          {stdinOpen ? <textarea className="stdin mono" aria-label="stdin" value={stdin} onChange={(e) => setStdin(e.target.value)} spellCheck={false} rows={3} /> : null}
          <pre className="term" aria-live="polite">
            {earlier.map((r, i) => (
              <span key={`h${i}`} className="term-entry is-history" data-action={r.action} data-history>
                <span className="t-dim">&gt; {r.action}</span><span className="t-time">{fmtDate(r.at)}</span>{"\n"}
              </span>
            ))}
            {log.map((e, i) => (
              <span key={i} className="term-entry" data-action={e.action}>
                <span className="t-dim">&gt; {e.action} {e.file}</span><span className="t-time">{clock(e.at)} · {e.status || "—"}</span>{"\n"}
                <span className={`t-body st-${failed(e) ? "error" : String((e.body as { status?: unknown })?.status ?? "")}`}>{fmtJson(e.body)}</span>{"\n"}
              </span>
            ))}
          </pre>
        </div>
      </section>
    </div>
  );
}
