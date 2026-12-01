import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useApi, useTextbook } from "../App";
import type { Practice, RunKind, RunResult, Textbook } from "../api/types";
import CurriculumTree from "../components/CurriculumTree";
import InlineQuiz from "../components/InlineQuiz";
import { EvidenceList, ErrorState, Header, Icon, Loading, MasteryChip, ViewerButton } from "../components/ui";
import { handleAnchorClick, renderMarkdown } from "../lib/markdown";
import { useProgress, type Progress } from "../lib/progress";
import { go, href } from "../lib/router";
import { buildSteps, readingMinutes, type Step } from "../lib/steps";
import { useViewer } from "../lib/viewer";

// The editor (CodeMirror) is only loaded on practice steps.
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

const isStepDone = (s: Step, p: Progress) =>
  s.kind === "lesson" && s.quizItems.length > 0 ? s.quizItems.every((i) => p.items[i.id]?.correct) : Boolean(p.done[s.id]);
const blocks = (s: Step, p: Progress) => s.kind === "lesson" && s.quizItems.length > 0 && !isStepDone(s, p);

export default function Learn({ jobId, stepId }: { jobId: string; stepId?: string }) {
  const api = useApi();
  const { tb, error, notReady } = useTextbook(jobId);
  const { progress, update, reset } = useProgress(jobId);
  const { viewer, setViewer } = useViewer();
  const narrow = useMedia("(max-width: 1000px)");
  const [drawer, setDrawer] = useState(false);
  const steps = useMemo(() => (tb ? buildSteps(tb) : []), [tb]);

  const lockedFrom = useMemo(() => {
    const b = steps.findIndex((s) => blocks(s, progress));
    return b < 0 ? steps.length : b + 1;
  }, [steps, progress]);
  const idx = steps.findIndex((s) => s.id === stepId);
  const step = idx >= 0 ? steps[idx] : undefined;

  // Resolve missing / locked step ids to the furthest open step.
  useEffect(() => {
    if (!steps.length) return;
    if (idx < 0 || idx >= lockedFrom) {
      const fallback = steps.find((s) => s.id === progress.last && steps.indexOf(s) < lockedFrom) ?? steps[Math.min(lockedFrom, steps.length) - 1] ?? steps[0]!;
      go({ name: "learn", jobId, stepId: fallback.id }, true);
    }
  }, [steps, idx, lockedFrom, progress.last, jobId]);

  useEffect(() => {
    if (step && progress.last !== step.id) update((p) => ({ ...p, last: step.id }));
    window.scrollTo(0, 0);
    document.querySelectorAll(".p-problem, .stage").forEach((el) => el.scrollTo(0, 0));
    setDrawer(false);
  }, [step?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const doneCount = steps.filter((s) => isStepDone(s, progress)).length;
  const percent = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;

  const goTo = useCallback((i: number) => {
    const s = steps[i];
    if (!s) return;
    const cur = steps[idx];
    // A lesson without check questions counts as done once the learner moves on.
    if (cur && i > idx && cur.kind === "lesson" && cur.quizItems.length === 0 && !progress.done[cur.id]) update((p) => ({ ...p, done: { ...p.done, [cur.id]: true } }));
    go({ name: "learn", jobId, stepId: s.id });
  }, [steps, idx, progress.done, update, jobId]);

  if (error) return <><Header back="#/" title="학습서" /><ErrorState message={error} /></>;
  if (notReady) return <><Header back="#/" title="학습서" /><ErrorState message="준비 중 (409)" action={<a className="btn" href={href({ name: "job", jobId })}>진행</a>} /></>;
  if (!tb || !step) return <><Header back="#/" title="학습서" /><Loading /></>;

  const canNext = idx + 1 < steps.length && idx + 1 < lockedFrom;
  const isPractice = step.kind === "practice";
  // Tree: a column in landscape reading (collapsible); an overlay in portrait and on practice steps.
  const treeAsColumn = !narrow && !isPractice && viewer.treeOpen;
  const toggleTree = () => (narrow || isPractice ? setDrawer((d) => !d) : setViewer({ treeOpen: !viewer.treeOpen }));

  const tree = (
    <CurriculumTree tb={tb} steps={steps} currentId={step.id} isDone={(s) => isStepDone(s, progress)} isOpen={(i) => i < lockedFrom}
      onNavigate={() => setDrawer(false)} onReset={() => { reset(); go({ name: "learn", jobId, stepId: steps[0]!.id }, true); }} />
  );

  return (
    <div className={`learn ${isPractice ? "is-practice" : "is-lesson"}`} data-step={step.id}>
      <header className="lhead">
        <button className="icon-btn" onClick={toggleTree} aria-label={treeAsColumn || drawer ? "커리큘럼 접기" : "커리큘럼 펼치기"} aria-expanded={treeAsColumn || drawer}><Icon name="sidebar" /></button>
        <a className="brand" href="#/" aria-label="홈으로">
          <span className="mark" aria-hidden />
          <span className="brand-text">
            <span className="brand-name">{tb.topic.toUpperCase()} 학습서</span>
          </span>
        </a>
        <div className="lhead-progress" aria-label={`진도율 ${percent}%`}>
          <div className="lp-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{ width: `${Math.max(percent, 1)}%` }} /></div>
          <span className="lp-text">{percent}%</span>
        </div>
        <span className="header-spacer" />
        <div className="lhead-nav">
          <button className="btn btn-sm" onClick={() => goTo(idx - 1)} disabled={idx === 0} aria-label="이전 스텝"><Icon name="chevL" size={18} /><span className="hide-narrow">이전</span></button>
          <button className="btn btn-sm btn-primary" onClick={() => goTo(idx + 1)} disabled={!canNext} aria-label="다음 스텝">
            <span className="hide-narrow">다음</span>{!canNext && idx + 1 < steps.length ? <Icon name="lock" size={16} /> : <Icon name="chevR" size={18} />}
          </button>
        </div>
        <ViewerButton />
        <span className={`mode-badge ${api.mode}`}>{api.mode === "mock" ? "목 데이터" : "로컬 API"}</span>
        <span className="avatar" aria-label="승민">승</span>
      </header>

      <div className={`learn-body ${treeAsColumn ? "with-tree" : ""}`}>
        {treeAsColumn ? <aside className="tree-col">{tree}</aside> : null}
        {step.kind === "lesson"
          ? <LessonStep key={step.id} tb={tb} step={step} steps={steps} idx={idx} progress={progress} update={update} canNext={canNext} goTo={goTo} />
          : <PracticeStep key={step.id} jobId={jobId} step={step} practice={step.practice} idx={idx} total={steps.length} canNext={canNext} goTo={goTo} update={update} />}
      </div>

      {drawer && !treeAsColumn ? (
        <div className="drawer-backdrop" onClick={() => setDrawer(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="커리큘럼">
            <div className="drawer-head"><b>커리큘럼</b><button className="icon-btn" onClick={() => setDrawer(false)} aria-label="커리큘럼 닫기"><Icon name="x" /></button></div>
            {tree}
          </aside>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------ lesson step ------------------------------ */

function LessonStep({ tb, step, steps, idx, progress, update, canNext, goTo }: {
  tb: Textbook; step: Extract<Step, { kind: "lesson" }>; steps: Step[]; idx: number; progress: Progress;
  update: (fn: (p: Progress) => Progress) => void; canNext: boolean; goTo: (i: number) => void;
}) {
  const api = useApi();
  const { section, chapter } = step;
  const known = section.mastery.level === "known";
  const [unfolded, setUnfolded] = useState(false);
  const inChapter = steps.filter((s) => s.chapter.id === chapter.id);
  const posInChapter = inChapter.indexOf(step) + 1;
  const next = steps[idx + 1];
  const prev = steps[idx - 1];
  const evidence = section.mastery.evidence;
  const submitted = useRef(false);

  async function grade(itemId: string, selected: number) {
    const quiz = chapter.quiz!;
    const selections = Object.fromEntries(Object.entries(progress.items).map(([k, v]) => [k, v.selected]));
    const g = await api.gradeItem(tb.jobId, quiz, itemId, selected, selections);
    const st = { first: progress.items[itemId]?.first ?? selected, selected, correct: g.correct, correctIndex: g.correctIndex, rationale: g.rationale };
    update((p) => ({ ...p, items: { ...p.items, [itemId]: { ...st, first: p.items[itemId]?.first ?? selected } } }));
    // Once every item of this chapter quiz has a first attempt, submit the first attempts as the quiz result.
    const items = { ...progress.items, [itemId]: st };
    if (!submitted.current && !progress.scores[quiz.id] && quiz.items.every((i) => items[i.id])) {
      submitted.current = true;
      const r = await api.submitQuiz(tb.jobId, quiz.id, quiz.items.map((i) => ({ itemId: i.id, selectedIndex: items[i.id]!.first })));
      update((p) => ({ ...p, scores: { ...p.scores, [quiz.id]: { score: r.score, total: r.total } } }));
    }
  }

  return (
    <main className="stage">
      <article className="reading" lang="ko">
        <p className="r-kicker">{step.chapterIndex + 1}장 · {chapter.title}</p>
        <h1 className="r-title">{section.title}</h1>
        <div className="r-meta">
          <MasteryChip level={section.mastery.level} />
          <span>{readingMinutes(section.markdown)}분</span>
          <span className="r-meta-pos">{posInChapter}/{inChapter.length}</span>
        </div>

        {step.firstInChapter && chapter.intro ? <aside className="r-context"><Md md={chapter.intro} /></aside> : null}

        {evidence.length ? (
          <details className="r-fold r-evidence">
            <summary><span>근거 {evidence.length}</span><Icon name="chevD" size={18} /></summary>
            <EvidenceList evidence={evidence} />
          </details>
        ) : null}

        {known && !unfolded ? (
          <div className="r-folded">
            <b>아는 내용 <span className="r-conf">{Math.round(section.mastery.confidence * 100)}%</span></b>
            <button className="btn btn-sm" onClick={() => setUnfolded(true)} aria-expanded={false}>펼치기</button>
          </div>
        ) : (
          <>
            {known ? <button className="r-refold" onClick={() => setUnfolded(false)}>접기</button> : null}
            <Md className="r-body" md={section.markdown} />
          </>
        )}

        {step.quizItems.map((item, i) => (
          <InlineQuiz key={item.id} item={item} n={i + 1} state={progress.items[item.id]} onGrade={(sel) => grade(item.id, sel)} />
        ))}

        {step.lastLessonInChapter && chapter.references ? (
          <details className="r-fold r-refs">
            <summary><span>참고 자료</span><Icon name="chevD" size={18} /></summary>
            <Md md={chapter.references} />
          </details>
        ) : null}

        <nav className="r-nav" aria-label="스텝 이동">
          {prev ? (
            <button className="r-nav-btn" onClick={() => goTo(idx - 1)}><Icon name="chevL" /><span><small>이전</small>{prev.kind === "lesson" ? prev.section.title : "실습"}</span></button>
          ) : <span />}
          {next ? (
            <button className="r-nav-btn is-next" onClick={() => goTo(idx + 1)} disabled={!canNext}>
              <span><small>다음</small>{next.kind === "lesson" ? next.section.title : next.practice.title || "실습"}</span>
              <Icon name={canNext ? "chevR" : "lock"} />
            </button>
          ) : <span />}
        </nav>
      </article>
    </main>
  );
}

/* ------------------------------ practice step ------------------------------ */

const RUN_LABEL: Record<RunKind, string> = { run: "실행", test: "테스트", submit: "제출" };
interface LogEntry { at: string; result: RunResult }

function PracticeStep({ jobId, step, practice: p, idx, total, canNext, goTo, update }: {
  jobId: string; step: Extract<Step, { kind: "practice" }>; practice: Practice; idx: number; total: number; canNext: boolean;
  goTo: (i: number) => void; update: (fn: (pr: Progress) => Progress) => void;
}) {
  const api = useApi();
  const storeKey = `sb.practice.${jobId}.${p.id}`;
  const starter = useMemo(() => Object.fromEntries(p.starterFiles.map((f) => [f.path, f.text])), [p]);
  const [files, setFiles] = useState<Record<string, string>>(() => {
    try { return { ...starter, ...(JSON.parse(localStorage.getItem(storeKey) ?? "{}") as Record<string, string>) }; } catch { return starter; }
  });
  const [active, setActive] = useState(p.starterFiles[0]?.path ?? "");
  const [tab, setTab] = useState<RunKind>("run");
  const [log, setLog] = useState<LogEntry[]>([]);
  const [busy, setBusy] = useState<RunKind | null>(null);

  useEffect(() => {
    const t = setTimeout(() => { localStorage.setItem(storeKey, JSON.stringify(files)); }, 400);
    return () => clearTimeout(t);
  }, [files, storeKey]);

  async function exec(kind: RunKind) {
    setBusy(kind); setTab(kind);
    try {
      const result = await api.runPractice(jobId, p.id, Object.entries(files).map(([path, text]) => ({ path, text })), kind);
      setLog((l) => [...l, { at: new Date().toLocaleTimeString("en-GB"), result }]);
      // goorm-style "실행 모드" completion: the first run/test/submit completes the practice step until a grader exists.
      update((pr) => ({ ...pr, done: { ...pr.done, [step.id]: true }, runs: { ...pr.runs, [p.id]: (pr.runs[p.id] ?? 0) + 1 } }));
    } catch (e) {
      setLog((l) => [...l, { at: new Date().toLocaleTimeString("en-GB"), result: { status: "internal_error", message: e instanceof Error ? e.message : String(e), source: "client", kind } }]);
    } finally { setBusy(null); }
  }
  const last = (k: RunKind) => [...log].reverse().find((e) => e.result.kind === k);
  const lastTest = last("test");
  const lastSubmit = last("submit");
  const dirty = p.starterFiles.some((f) => files[f.path] !== f.text);

  return (
    <div className="ide-split">
      <section className="p-problem" aria-label="문제">
        <p className="r-kicker">{step.chapterIndex + 1}장 실습</p>
        <h1 className="p-title">{p.title || step.chapter.title}</h1>
        <p className="p-text">{p.problem}</p>
        <h2 className="p-h">요구사항</h2>
        <p className="p-text">{p.deliverable}</p>
        {p.criteria.length ? (<><h2 className="p-h">채점 기준</h2><ul className="p-list">{p.criteria.map((c, i) => <li key={i} dangerouslySetInnerHTML={{ __html: c.replace(/[&<>]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[m]!).replace(/`([^`]+)`/g, "<code>$1</code>") }} />)}</ul></>) : null}
        <h2 className="p-h">예시</h2>
        {p.examples.map((ex, i) => (
          <div className="p-example" key={ex.id}>
            <div className="p-ex-label">{i + 1}</div>
            <div className="p-io"><span>입력</span><pre>{prettyJson(ex.input)}</pre></div>
            <div className="p-io"><span>출력</span><pre>{ex.expected}</pre></div>
          </div>
        ))}
        <h2 className="p-h">제한</h2>
        <p className="p-text small">
          {[p.limits?.timeMs ? `시간 ${p.limits.timeMs / 1000}초` : "", p.limits?.memoryMb ? `메모리 ${p.limits.memoryMb}MB` : "", p.limits ? (p.limits.network ? "네트워크 허용" : "네트워크 차단") : "", p.language].filter(Boolean).join(" · ")}
          {p.hiddenSet?.caseCount != null ? ` · 숨김 테스트 ${p.hiddenSet.caseCount}` : ""}
        </p>
        <nav className="p-nav">
          <button className="btn" onClick={() => goTo(idx - 1)} disabled={idx === 0}><Icon name="chevL" size={18} />이전</button>
          {idx + 1 < total ? <button className="btn btn-primary" onClick={() => goTo(idx + 1)} disabled={!canNext}>다음<Icon name="chevR" size={18} /></button> : null}
        </nav>
      </section>

      <section className="p-ide" aria-label="코드 작성">
        <div className="ide-bar">
          <div className="ide-files" role="tablist">
            {p.starterFiles.map((f) => (
              <button key={f.path} role="tab" aria-selected={f.path === active} className={`ide-file ${f.path === active ? "is-on" : ""}`} onClick={() => setActive(f.path)}>
                {files[f.path] !== f.text ? <i className="mod-dot" aria-label="수정됨" /> : null}{f.path}
              </button>
            ))}
            <span className="ide-lang">{p.language}</span>
          </div>
          <div className="ide-actions">
            <button className="btn btn-sm btn-ghost" onClick={() => { if (!dirty || confirm("시작 코드로 되돌릴까요?")) { setFiles(starter); } }} disabled={!dirty}><Icon name="reset" size={16} /><span className="hide-narrow">초기화</span></button>
            <button className="btn btn-sm" onClick={() => exec("run")} disabled={busy !== null}><Icon name="play" size={16} />실행</button>
            <button className="btn btn-sm" onClick={() => exec("test")} disabled={busy !== null}><Icon name="flask" size={16} />테스트</button>
            <button className="btn btn-sm btn-primary" onClick={() => exec("submit")} disabled={busy !== null}><Icon name="send" size={16} />제출</button>
          </div>
        </div>
        <div className="ide-editor">
          {active ? <Suspense fallback={<Loading />}><CodeEditor key={active} label={`${active} 편집기`} language={p.language} value={files[active] ?? ""} onChange={(v) => { setFiles((f) => ({ ...f, [active]: v })); }} /></Suspense> : <div className="center-state">시작 파일이 없습니다.</div>}
        </div>
        <div className="console" aria-label="결과 콘솔">
          <div className="console-tabs" role="tablist">
            {(["run", "test", "submit"] as RunKind[]).map((k) => (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "is-on" : ""} onClick={() => setTab(k)}>{k === "run" ? "실행" : k === "test" ? "테스트" : "제출"}</button>
            ))}
            <span className="header-spacer" />
            {busy ? <span className="console-busy"><span className="spinner" />{RUN_LABEL[busy]} 중</span> : null}
          </div>
          <div className="console-body">
            {tab === "run" ? (
              log.filter((e) => e.result.kind === "run").length ? (
                <pre className="term">{log.filter((e) => e.result.kind === "run").map((e, i) => <RunLines key={i} e={e} file={active} />)}</pre>
              ) : null
            ) : tab === "test" ? (
              <table className="cases">
                <thead><tr><th>케이스</th><th>입력</th><th>기대 출력</th><th>결과</th></tr></thead>
                <tbody>
                  {p.examples.map((ex) => {
                    const c = lastTest?.result.cases?.find((x) => x.caseId === ex.id);
                    return (
                      <tr key={ex.id}>
                        <td className="mono">{ex.id}</td>
                        <td><code>{prettyJson(ex.input)}</code></td>
                        <td><code>{ex.expected}</code></td>
                        <td>{c ? <span className={`chip ${c.passed ? "chip-success" : "chip-danger"}`}><i className="dot" />{c.passed ? "일치" : "불일치"}</span> : lastTest ? <span className="chip chip-warning"><i className="dot" />{lastTest.result.status}</span> : <span className="muted">—</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : lastSubmit ? (
              <div className={`submit-card st-${lastSubmit.result.status}`} role="status">
                <Icon name="alert" size={18} />
                <div>
                  <b className="mono">{lastSubmit.result.status}</b>
                  {lastSubmit.result.message ? <p>{lastSubmit.result.message}</p> : null}
                  <small className="mono muted">{lastSubmit.result.source} · {lastSubmit.at}</small>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}

function RunLines({ e, file }: { e: LogEntry; file: string }) {
  return (
    <>
      <span className="t-prompt">$ run {file}</span>{"  "}<span className="t-dim">{e.at}</span>{"\n"}
      <span className={`t-status st-${e.result.status}`}>[{e.result.status}]</span> {e.result.message ?? ""}{"\n"}
      <span className="t-dim">source: {e.result.source}</span>{"\n\n"}
    </>
  );
}

function prettyJson(s: string) {
  try { return JSON.stringify(JSON.parse(s), null, 1).replace(/\n\s*/g, " "); } catch { return s; }
}
