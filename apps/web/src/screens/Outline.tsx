import { useEffect, useState } from "react";
import { conceptLabel, useApi } from "../App";
import { errorCode, errorText } from "../api/client";
import type { Job, Outline, Pack } from "../api/types";
import { Chip, EvidenceList, ErrorState, Header, Icon, JobMeta, Loading, MasteryChip } from "../components/ui";
import { STATUS_CLASS, STATUS_LABEL } from "../lib/labels";
import { go, href } from "../lib/router";
import { jobRoute } from "./Home";

/**
 * The two draft approvals.
 * - gate "outline" (목차 승인): job paused at awaiting_outline_approval → POST /outline/approve.
 * - gate "publish" (발행 전 검토): job paused at awaiting_publish_approval → POST /publish/approve.
 *   Before publication only the outline is readable (lesson/textbook answer 409 NOT_READY),
 *   so the review shows the approved curriculum with section mastery and evidence.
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
          {c.modules.map((m) => (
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
                        {gate === "publish" && s.mastery.evidence.length ? (
                          <details className="fold ol-evidence">
                            <summary><Icon name="chevR" size={16} /><b>근거</b><span className="mono">{s.mastery.evidence.length}</span></summary>
                            <EvidenceList evidence={s.mastery.evidence} />
                          </details>
                        ) : null}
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
