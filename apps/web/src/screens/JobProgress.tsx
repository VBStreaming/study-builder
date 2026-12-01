import { useEffect, useRef, useState } from "react";
import { useApi } from "../App";
import { PIPELINE_STAGES, type Job } from "../api/types";
import { Chip, ErrorState, Header, Icon, Loading } from "../components/ui";
import { levelLabel, STATUS_CLASS, STATUS_LABEL } from "../lib/labels";
import { go, href } from "../lib/router";

type StageState = "done" | "current" | "failed" | "pending";

export default function JobProgress({ jobId }: { jobId: string }) {
  const api = useApi();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    let live = true;
    const tick = async () => {
      try {
        const j = await api.getJob(jobId);
        if (!live) return;
        setJob(j);
        setError(null);
        if (j.status === "succeeded") { timer.current = window.setTimeout(() => go({ name: "learn", jobId }, true), 900); return; }
        if (j.status === "failed") return;
      } catch (e) {
        if (!live) return;
        setError(e instanceof Error ? e.message : String(e));
      }
      timer.current = window.setTimeout(tick, api.mode === "mock" ? 300 : 1000);
    };
    void tick();
    return () => { live = false; window.clearTimeout(timer.current); };
  }, [api, jobId]);

  async function retry() {
    if (!job) return;
    setRetrying(true);
    try {
      // The API has no retry endpoint: re-submit the same request as a new job.
      const { id } = await api.createJob({ topic: job.topic, level: job.level ?? undefined, ...(job.vaultPath ? { vaultPath: job.vaultPath, consent: true } : {}) });
      go({ name: "job", jobId: id });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setRetrying(false);
    }
  }

  if (!job && error) return <><Header back="#/" title="Study Builder" /><ErrorState message={error} action={<a className="btn" href="#/">홈</a>} /></>;
  if (!job) return <><Header back="#/" title="Study Builder" /><Loading /></>;

  const idx = job.stage ? PIPELINE_STAGES.findIndex((s) => s.id === job.stage) : -1;
  const stateOf = (i: number): StageState => {
    if (job.status === "succeeded") return "done";
    if (job.status === "failed") return i < idx ? "done" : i === idx ? "failed" : "pending";
    if (job.status === "queued") return "pending";
    return i < idx ? "done" : i === idx ? "current" : "pending";
  };
  const pct = Math.round(job.progress * 100);
  const current = idx >= 0 ? PIPELINE_STAGES[idx] : undefined;
  const failed = job.status === "failed";

  return (
    <>
      <Header back="#/" title="Study Builder" />
      <main className="job">
        <section className="job-top">
          <h1 className="page-title">{job.topic.toUpperCase()}</h1>
          <div className="chips-row">
            <Chip kind={STATUS_CLASS[job.status]}>{STATUS_LABEL[job.status]}</Chip>
            {job.level ? <Chip dot={false}>{levelLabel(job.level)}</Chip> : null}
            {job.vaultPath ? <Chip dot={false}>볼트</Chip> : null}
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
              <div className="fail-card" role="alert">
                <h2>{current?.label ?? "생성"} 실패</h2>
                <p>{job.error?.message ?? ""}</p>
                <p className="mono small muted">{job.error?.code ?? "ERROR"}</p>
                <div className="btn-row">
                  <button className="btn btn-primary" onClick={retry} disabled={retrying}><Icon name="reset" size={18} />다시 시도</button>
                  <a className="btn" href="#/">홈</a>
                </div>
              </div>
            ) : job.status === "succeeded" ? (
              <a className="btn btn-primary" href={href({ name: "learn", jobId })}>열기<Icon name="arrow" size={18} /></a>
            ) : null}
            {error ? <p className="form-error">{error}</p> : null}
          </section>
        </div>
      </main>
    </>
  );
}
