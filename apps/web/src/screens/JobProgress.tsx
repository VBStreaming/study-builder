import { useEffect, useRef, useState } from "react";
import { useApi } from "../App";
import { errorMessage } from "../api/client";
import { PIPELINE_STAGES, type Job } from "../api/types";
import { Chip, ErrorState, Header, Icon, Loading } from "../components/ui";
import { STATUS_CLASS, STATUS_LABEL } from "../lib/labels";
import { go, href } from "../lib/router";

type StageState = "done" | "current" | "failed" | "pending";
const CURRICULUM = PIPELINE_STAGES.findIndex((s) => s.id === "curriculum");

export default function JobProgress({ jobId }: { jobId: string }) {
  const api = useApi();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    let live = true;
    const tick = async () => {
      try {
        const j = await api.getJob(jobId);
        if (!live) return;
        setJob(j);
        setBusy(false);
        setError(null);
        if (j.status === "awaiting_outline_approval") {
          go({ name: "approve", jobId }, true);
          return;
        }
        if (j.status === "done") {
          const outline = await api.getOutline(jobId).catch(() => null);
          if (live) timer.current = window.setTimeout(() => go({ name: outline && !outline.approved ? "approve" : "learn", jobId }, true), 700);
          return;
        }
        if (j.status === "failed" || j.status === "awaiting_publish_approval") return;
      } catch (e) {
        if (!live) return;
        setError(e instanceof Error ? e.message : String(e));
      }
      timer.current = window.setTimeout(tick, api.mode === "mock" ? 250 : 800);
    };
    void tick();
    return () => { live = false; window.clearTimeout(timer.current); };
  }, [api, jobId, run]);

  async function resume() {
    setBusy(true);
    try {
      if (job?.status === "awaiting_publish_approval") {
        await api.approvePublish(jobId);
      } else {
        await api.retryJob(jobId);
      }
      setRun((n) => n + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  if (!job && error) return <><Header back="#/" title="Study Builder" /><ErrorState message={error} action={<a className="btn" href="#/">홈</a>} /></>;
  if (!job) return <><Header back="#/" title="Study Builder" /><Loading /></>;

  const idx = job.stage ? PIPELINE_STAGES.findIndex((s) => s.id === job.stage) : -1;
  const stateOf = (i: number): StageState => {
    if (job.status === "done") return "done";
    if (job.status === "awaiting_outline_approval" || job.status === "awaiting_publish_approval") return i <= idx ? "done" : "pending";
    if (job.status === "failed") return i < idx ? "done" : i === idx ? "failed" : "pending";
    if (job.status === "queued") return "pending";
    return i < idx ? "done" : i === idx ? "current" : "pending";
  };
  const pct = Math.round(job.progress * 100);
  const current = idx >= 0 ? PIPELINE_STAGES[idx] : undefined;
  const failed = job.status === "failed";
  const outlineReady = job.status === "awaiting_outline_approval" || idx > CURRICULUM;

  return (
    <>
      <Header back="#/" title="Study Builder" />
      <main className="job">
        <section className="job-top">
          <h1 className="page-title">{job.topic ? `${job.topic.toUpperCase()} 학습서` : "학습서"}</h1>
          <div className="chips-row">
            <Chip kind={STATUS_CLASS[job.status]}>{STATUS_LABEL[job.status]}</Chip>
            {outlineReady ? <a className="btn btn-sm" href={href({ name: "approve", jobId })}>목차</a> : null}
          </div>
          <div className={`progress ${failed ? "is-failed" : ""}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="생성 진행률">
            <span style={{ width: `${Math.max(pct, 2)}%` }} />
          </div>
          <div className="progress-meta">
            <span>{job.status === "queued" ? "대기" : current?.label ?? ""}</span>
            <span className="mono">{pct}%</span>
          </div>
        </section>

        <div className="job-grid">
          <section className="panel">
            <ol className="stages">
              {PIPELINE_STAGES.map((s, i) => {
                const st = stateOf(i);
                return (
                  <li key={s.id} className={`stage is-${st}`} data-stage={s.id}>
                    <span className="stage-icon" aria-hidden>{st === "done" ? <Icon name="check" size={16} /> : st === "failed" ? <Icon name="x" size={16} /> : i + 1}</span>
                    <span className="stage-text"><b>{s.label}</b></span>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="job-side">
            {job.status === "awaiting_publish_approval" ? <button className="btn btn-primary" onClick={resume} disabled={busy}>발행 승인</button> : null}
            {failed ? (
              <div className="fail-card" role="alert">
                <h2>{current?.label ?? "생성"} 실패</h2>
                <p>{job.error?.message || errorMessage(job.error?.code ?? "")}</p>
                <p className="mono small muted">{job.error?.code ?? "ERROR"}</p>
                <div className="btn-row">
                  <button className="btn btn-primary" onClick={resume} disabled={busy || !job.error?.retryable}><Icon name="reset" size={18} />다시 시도</button>
                  <a className="btn" href="#/">홈</a>
                </div>
              </div>
            ) : null}
            {error ? <p className="form-error">{error}</p> : null}
          </section>
        </div>
      </main>
    </>
  );
}
