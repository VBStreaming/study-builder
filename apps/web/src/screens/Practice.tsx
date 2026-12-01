import { useMemo, useRef, useState } from "react";
import { useApi, useTextbook } from "../App";
import type { RunResult } from "../api/types";
import ChapterShell from "../components/ChapterShell";
import { Chip, ErrorState, Header, Icon, Loading } from "../components/ui";

function Editor({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const gutter = useRef<HTMLDivElement>(null);
  const lines = useMemo(() => value.split("\n").length, [value]);
  return (
    <div className="editor">
      <div className="gutter mono" ref={gutter} aria-hidden>
        {Array.from({ length: Math.max(lines, 1) }, (_, i) => <span key={i}>{i + 1}</span>)}
      </div>
      <textarea
        className="code mono"
        aria-label={label}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onScroll={(e) => { if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop; }}
        onKeyDown={(e) => {
          if (e.key !== "Tab") return;
          e.preventDefault();
          const t = e.currentTarget;
          const { selectionStart: s, selectionEnd: en } = t;
          onChange(`${value.slice(0, s)}  ${value.slice(en)}`);
          requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 2; });
        }}
      />
    </div>
  );
}

function prettyJson(s: string) {
  try { return JSON.stringify(JSON.parse(s)); } catch { return s; }
}

export default function PracticeView({ jobId, chapterId }: { jobId: string; chapterId: string }) {
  const api = useApi();
  const { tb, error } = useTextbook(jobId);
  const chapter = tb?.chapters.find((c) => c.id === chapterId);
  const p = chapter?.practice ?? null;
  const storeKey = p ? `sb.practice.${jobId}.${p.id}` : "";
  const [files, setFiles] = useState<Record<string, string> | null>(null);
  const [active, setActive] = useState(0);
  const [run, setRun] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [panel, setPanel] = useState<"tests" | "output">("tests");

  if (error) return <><Header back="#/" title="학습서" /><ErrorState message={error} /></>;
  if (!tb) return <><Header back="#/" title="학습서" /><Loading /></>;
  if (!chapter || !p) return <><Header back="#/" title="학습서" /><ErrorState message="이 챕터에는 실습이 없습니다." /></>;

  const current: Record<string, string> = files ?? (() => {
    const saved = (() => { try { return JSON.parse(localStorage.getItem(storeKey) ?? "null") as Record<string, string> | null; } catch { return null; } })();
    return saved ?? Object.fromEntries(p.starterFiles.map((f) => [f.path, f.text]));
  })();
  const file = p.starterFiles[active] ?? p.starterFiles[0];
  const dirty = p.starterFiles.some((f) => current[f.path] !== f.text);
  const setFile = (path: string, text: string) => {
    const next = { ...current, [path]: text };
    setFiles(next);
    localStorage.setItem(storeKey, JSON.stringify(next));
  };
  async function doRun() {
    setRunning(true);
    try { setRun(await api.runPractice(jobId, p!.id, Object.entries(current).map(([path, text]) => ({ path, text })))); }
    finally { setRunning(false); setPanel("output"); }
  }
  const idx = tb.chapters.indexOf(chapter);

  return (
    <ChapterShell tb={tb} chapter={chapter} view="practice" showToc={false} right={
      <button className="btn btn-run" onClick={doRun} disabled={running}><Icon name="play" size={16} />{running ? "실행 중…" : "실행"}</button>
    }>
      <div className="practice">
        <aside className="guide">
          <p className="eyebrow">실습 가이드 · 챕터 {idx + 1}</p>
          <h1 className="guide-title">{p.title || chapter.title}</h1>
          <p className="guide-problem">{p.problem}</p>
          <h3>할 일</h3>
          <p>{p.deliverable}</p>
          <h3>채점 기준</h3>
          <ul className="criteria">{p.criteria.map((c, i) => <li key={i} dangerouslySetInnerHTML={{ __html: c.replace(/[&<>]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[m]!).replace(/`([^`]+)`/g, "<code>$1</code>") }} />)}</ul>
          {p.limits ? (
            <>
              <h3>실행 제한</h3>
              <p className="muted small">{[p.limits.timeMs ? `시간 ${p.limits.timeMs / 1000}초` : "", p.limits.memoryMb ? `메모리 ${p.limits.memoryMb}MB` : "", p.limits.network ? "네트워크 허용" : "네트워크 차단"].filter(Boolean).join(" · ")}</p>
            </>
          ) : null}
          <h3>숨김 테스트</h3>
          <p className="muted small">
            {p.hiddenSet ? <>세트 <span className="mono">{p.hiddenSet.id.slice(0, 12)}…</span>{p.hiddenSet.caseCount != null ? ` · ${p.hiddenSet.caseCount}개` : " · 개수 비공개"}</> : "없음"}. 숨김 케이스는 채점기에만 있고 화면에는 보이지 않습니다.
          </p>
          <div className="chips-row">
            {p.conceptIds.map((c) => <span key={c} className="tag mono">{c}</span>)}
            <span className="tag">{p.language}</span>
          </div>
        </aside>
        <section className="workbench">
          <div className="file-tabs" role="tablist">
            {p.starterFiles.map((f, i) => (
              <button key={f.path} role="tab" aria-selected={i === active} className={`file-tab mono ${i === active ? "is-on" : ""}`} onClick={() => setActive(i)}>
                {current[f.path] !== f.text ? <i className="mod-dot" aria-label="수정됨" /> : null}{f.path}
              </button>
            ))}
            <span className="header-spacer" />
            {dirty ? <button className="btn btn-sm btn-ghost" onClick={() => { localStorage.removeItem(storeKey); setFiles(Object.fromEntries(p.starterFiles.map((f) => [f.path, f.text]))); }}><Icon name="reset" size={16} />시작 코드로</button> : null}
          </div>
          {file ? <Editor key={file.path} label={`${file.path} 편집기`} value={current[file.path] ?? ""} onChange={(v) => setFile(file.path, v)} /> : <div className="center-state">시작 파일이 없습니다.</div>}
          <div className="test-panel">
            <div className="test-tabs">
              <button className={panel === "tests" ? "is-on" : ""} onClick={() => setPanel("tests")}>공개 테스트</button>
              <button className={panel === "output" ? "is-on" : ""} onClick={() => setPanel("output")}>실행 결과</button>
              <span className="header-spacer" />
              {run ? <Chip kind="chip-warning">실행기 준비 중</Chip> : <Chip>미실행</Chip>}
            </div>
            {panel === "tests" ? (
              <ul className="tests">
                {p.examples.map((ex) => (
                  <li key={ex.id} className="test">
                    <div className="test-head"><span className="mono">{ex.id}</span><span className="muted small">{run ? "실행 안 됨 · not_implemented" : "아직 실행하지 않음"}</span></div>
                    <div className="io"><span className="io-k">입력</span><code className="mono">{prettyJson(ex.input)}</code></div>
                    <div className="io"><span className="io-k">기대값</span><code className="mono">{ex.expected}</code></div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="output">
                {run ? (
                  <div className="not-impl" role="status">
                    <Icon name="alert" size={18} />
                    <div><b>status: {run.status}</b><p>{run.message} 채점 러너는 Dokploy와 분리된 VM에 붙일 예정이라, 지금은 코드 편집과 공개 테스트 확인까지만 됩니다.</p></div>
                  </div>
                ) : <p className="muted">‘실행’을 누르면 결과가 여기에 표시됩니다.</p>}
              </div>
            )}
          </div>
        </section>
      </div>
    </ChapterShell>
  );
}
