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
        if (j.status === "succeeded") { timer.current = window.setTimeout(() => go({ name: "read", jobId }, true), 900); return; }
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

  if (!job && error) return <><Header back="#/" title="Study Builder" subtitle="생성 작업" /><ErrorState message={error} action={<a className="btn" href="#/">처음으로</a>} /></>;
  if (!job) return <><Header back="#/" title="Study Builder" subtitle="생성 작업" /><Loading label="작업 상태 확인 중" /></>;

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
  const stageChip: Record<StageState, [string, string]> = {
    done: ["chip-success", "완료"], current: ["chip-accent", "생성 중"], failed: ["chip-danger", "실패"], pending: ["chip-neutral", "대기"],
  };

  return (
    <>
      <Header back="#/" title="Study Builder" subtitle="생성 작업" />
      <main className="job">
        <section className="job-top">
          <p className="eyebrow">GenerationJob · <span className="mono">{job.id}</span></p>
          <h1 className="page-title">{job.topic.toUpperCase()}</h1>
          <div className="chips-row">
            <Chip kind={STATUS_CLASS[job.status]}>{STATUS_LABEL[job.status]}</Chip>
            {job.level ? <Chip dot={false}>{levelLabel(job.level)}</Chip> : null}
            <Chip dot={false}>{job.vaultPath ? "볼트 연결 · 읽기 전용" : "볼트 없음"}</Chip>
          </div>
          <div className={`progress ${failed ? "is-failed" : ""}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="생성 진행률">
            <span style={{ width: `${Math.max(pct, 2)}%` }} />
          </div>
          <div className="progress-meta">
            <span>{failed ? `${current?.label ?? "알 수 없는 단계"}에서 멈춤` : job.status === "succeeded" ? "발행 완료 · 학습서를 엽니다" : job.status === "queued" ? "대기열에서 순서를 기다리는 중" : `${current?.label ?? "준비"} 중`}</span>
            <span className="mono">{pct}%</span>
          </div>
        </section>

        <div className="job-grid">
          <section className="panel">
            <div className="panel-head"><h2>이 작업의 단계</h2><span className="muted small">{Math.max(0, idx + (job.status === "succeeded" ? 1 : 0))}/{PIPELINE_STAGES.length}</span></div>
            <ol className="stages">
              {PIPELINE_STAGES.map((s, i) => {
                const st = stateOf(i);
                return (
                  <li key={s.id} className={`stage is-${st}`} data-stage={s.id}>
                    <span className="stage-icon" aria-hidden>{st === "done" ? <Icon name="check" size={16} /> : st === "failed" ? <Icon name="x" size={16} /> : i + 1}</span>
                    <span className="stage-text"><b>{s.label}</b><span>{s.detail}</span></span>
                    <Chip kind={stageChip[st][0]}>{stageChip[st][1]}</Chip>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="job-side">
            {failed ? (
              <div className="fail-card" role="alert">
                <h2>{current?.label ?? "생성"} 중 문제가 생겼습니다</h2>
                <p>{job.error?.message ?? "알 수 없는 오류"}</p>
                <p className="muted small">오류 코드 <span className="mono">{job.error?.code ?? "ERROR"}</span>{job.error?.retryable === false ? " · 서버가 재시도 불가로 표시함" : ""}. 같은 주제·수준·볼트 설정으로 새 작업을 만들어 다시 시도합니다. 볼트 원문은 이 화면에도, 재시도에도 쓰이지 않습니다.</p>
                <div className="btn-row">
                  <button className="btn btn-primary" onClick={retry} disabled={retrying}><Icon name="reset" size={18} />{retrying ? "다시 요청 중…" : "다시 시도"}</button>
                  <a className="btn" href="#/">주제 바꾸기</a>
                </div>
              </div>
            ) : (
              <div className="panel now">
                <div className="panel-head"><h2>지금 하는 일</h2></div>
                <div className="now-body">
                  {job.status === "succeeded" ? (
                    <>
                      <p>학습서가 발행됐습니다.</p>
                      <a className="btn btn-primary" href={href({ name: "read", jobId })}>학습서 열기<Icon name="arrow" size={18} /></a>
                    </>
                  ) : (
                    <>
                      <p className="now-stage"><span className="spinner" aria-hidden />{current?.label ?? "대기열"}</p>
                      <p className="muted">{current?.detail ?? "작업이 곧 시작됩니다."}</p>
                      <p className="muted small">이 화면을 닫아도 작업은 계속됩니다. 홈의 ‘내 학습서’에서 다시 열 수 있습니다.</p>
                    </>
                  )}
                </div>
              </div>
            )}
            {error ? <p className="form-error">상태 조회 실패: {error} (다시 시도 중)</p> : null}
          </section>
        </div>
      </main>
    </>
  );
}
