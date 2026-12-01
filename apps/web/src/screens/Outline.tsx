import { useEffect, useState } from "react";
import { conceptLabel, useApi } from "../App";
import type { Job, Outline, Pack } from "../api/types";
import { Chip, ErrorState, Header, Icon, Loading, MasteryChip } from "../components/ui";
import { go, href } from "../lib/router";

/** 목차 승인: GET /outline, POST /outline/approve. Reached from the generation flow and the tree. */
export default function OutlineScreen({ jobId }: { jobId: string }) {
  const api = useApi();
  const [outline, setOutline] = useState<Outline | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    let t: number | undefined;
    const tick = async () => {
      try {
        const [o, j] = await Promise.all([api.getOutline(jobId), api.getJob(jobId)]);
        if (!live) return;
        setJob(j);
        if (o) setOutline(o);
        if (!o && j.status === "failed") {
          go({ name: "job", jobId }, true);
        } else if (!o || j.status === "queued" || j.status === "running") {
          t = window.setTimeout(tick, o ? 1000 : 800);
        }
      } catch (e) { if (live) setError(e instanceof Error ? e.message : String(e)); }
    };
    void tick();
    api.listPacks().then((p) => live && setPacks(p), () => {});
    return () => { live = false; window.clearTimeout(t); };
  }, [api, jobId]);

  async function approve() {
    setBusy(true);
    try {
      const o = await api.approveOutline(jobId);
      setOutline(o);
      go(job?.status === "done" ? { name: "learn", jobId } : { name: "job", jobId });
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }

  if (error && !outline) return <><Header back="#/" title="목차" /><ErrorState message={error} /></>;
  if (!outline) return <><Header back="#/" title="목차" /><Loading /></>;
  const c = outline.curriculum;
  const done = job?.status === "done";
  const n = new Map(c.chapters.map((ch, i) => [ch.id, i + 1]));

  return (
    <>
      <Header back={done ? href({ name: "learn", jobId }) : href({ name: "job", jobId })} title="목차" />
      <main className="doc outline">
        <div className="doc-col">
          <div className="doc-head">
            <h1 className="page-title">{c.topic.toUpperCase()} 학습서</h1>
            {outline.approved ? <Chip kind="chip-success"><Icon name="check" size={14} />승인됨</Chip> : null}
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
                        <span className="ol-s-title">{s.title}</span>
                        {conceptLabel(packs, s.conceptId) !== s.title ? <span className="tag tag-muted">{conceptLabel(packs, s.conceptId)}</span> : null}
                        <MasteryChip level={s.mastery.level} />
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </section>
          ))}
          {error ? <p className="form-error">{error}</p> : null}
        </div>
        <div className="doc-bar">
          <div className="doc-bar-in">
            {outline.approved
              ? (done ? <a className="btn btn-primary" href={href({ name: "learn", jobId })}>학습<Icon name="arrow" size={18} /></a> : <a className="btn" href={href({ name: "job", jobId })}>진행</a>)
              : <button className="btn btn-primary" onClick={approve} disabled={busy}>{busy ? <span className="spinner" /> : <Icon name="check" size={18} />}승인</button>}
          </div>
        </div>
      </main>
    </>
  );
}
