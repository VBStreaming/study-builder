import { useEffect, useRef, useState } from "react";
import { useApi } from "../App";
import { ApiError, errorCode, errorMessage, errorText } from "../api/client";
import { PIPELINE_STAGES, type Job } from "../api/types";
import { Chip, ErrorState, Header, Icon, JobMeta, Loading } from "../components/ui";
import { STATUS_CLASS, STATUS_LABEL } from "../lib/labels";
import { go } from "../lib/router";
import { jobRoute } from "./Home";

type StageState = "done" | "current" | "failed" | "pending";

/** Generation progress (GET /api/jobs/:id). Approval gates hand off to 목차 승인 / 발행 전 검토, done to the lesson. */
export default function JobProgress({ jobId }: { jobId: string }) {
  const api = useApi();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<{ text: string; code: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  /** set when POST /retry answered 409 NOT_RETRYABLE although the job looked retryable */
  const [refused, setRefused] = useState(false);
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
        if (j.status === "awaiting_outline_approval" || j.status === "awaiting_publish_approval") return go(jobRoute(j), true);
        if (j.status === "done") { timer.current = window.setTimeout(() => go(jobRoute(j), true), 600); return; }
        if (j.status === "failed") return;
      } catch (e) {
        if (!live) return;
        setError({ text: errorText(e), code: errorCode(e) });
      }
      timer.current = window.setTimeout(tick, api.mode === "mock" ? 250 : 800);
    };
    void tick();
    return () => { live = false; window.clearTimeout(timer.current); };
  }, [api, jobId, run]);

  async function retry() {
    setBusy(true);
    try {
      await api.retryJob(jobId);
      setRun((n) => n + 1);
    } catch (e) {
      if (e instanceof ApiError && e.code === "NOT_RETRYABLE") setRefused(true);
      setError({ text: errorText(e), code: errorCode(e) });
      setBusy(false);
    }
  }

  if (!job && error) return <><Header back="#/" title="Study Builder" /><ErrorState message={error.text} code={error.code} action={<a className="btn" href="#/">홈</a>} /></>;
  if (!job) return <><Header back="#/" title="Study Builder" /><Loading /></>;

  const idx = job.stage ? PIPELINE_STAGES.findIndex((s) => s.id === job.stage) : -1;
  const stateOf = (i: number): StageState => {
    if (job.status === "done") return "done";
    if (job.status === "failed") return i < idx ? "done" : i === idx ? "failed" : "pending";
    if (job.status === "queued") return "pending";
    return i < idx ? "done" : i === idx ? "current" : "pending";
  };
  const pct = Math.round(job.progress * 100);
  const current = idx >= 0 ? PIPELINE_STAGES[idx] : undefined;
  const failed = job.status === "failed";
  const canRetry = failed && job.error?.retryable === true && !refused;

  return (
    <>
      <Header back="#/" title="Study Builder" />
      <main className="job" data-status={job.status}>
        <section className="job-top">
          <h1 className="page-title">{job.topic ? `${job.topic.toUpperCase()} 학습서` : "학습서"}</h1>
          <div className="chips-row">
            <Chip kind={STATUS_CLASS[job.status]}>{STATUS_LABEL[job.status]}</Chip>
            <JobMeta job={job} />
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
            {failed ? (
              <div className="fail-card" role="alert" data-retryable={canRetry}>
                <h2>{current?.label ?? "생성"} 실패</h2>
                <p>{errorMessage(job.error?.code ?? "", job.error?.message)}</p>
                <p className="mono small muted">{job.error?.code ?? "ERROR"}</p>
                <div className="btn-row">
                  {canRetry ? <button className="btn btn-primary" onClick={retry} disabled={busy}>{busy ? <span className="spinner" /> : <Icon name="reset" size={18} />}다시 시도</button> : null}
                  <a className={`btn ${canRetry ? "" : "btn-primary"}`} href="#/">홈</a>
                </div>
              </div>
            ) : null}
            {error ? <p className="form-error" data-code={error.code ?? undefined}>{error.text}</p> : null}
          </section>
        </div>
      </main>
    </>
  );
}
