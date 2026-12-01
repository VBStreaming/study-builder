import { useEffect, useState } from "react";
import { conceptLabel, useApi } from "../App";
import type { ConceptProgress, MasteryLevel, Pack } from "../api/types";
import { Chip, ErrorState, Header, Icon, Loading, MasteryChip } from "../components/ui";
import { MASTERY_CLASS, MASTERY_LABEL } from "../lib/labels";
import { href } from "../lib/router";

const ORDER: MasteryLevel[] = ["known", "partial", "unknown"];

/** 지식 수준: GET /progress (book baseline + every stored quiz attempt). */
export default function Knowledge({ jobId }: { jobId: string }) {
  const api = useApi();
  const [rows, setRows] = useState<ConceptProgress[] | null>(null);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api.getProgress(jobId).then(({ mastery }) => setRows(mastery), (e: unknown) => setError(e instanceof Error ? e.message : String(e)));
    api.listPacks().then(setPacks, () => {});
  }, [api, jobId]);

  const back = href({ name: "learn", jobId });
  if (error) return <><Header back={back} title="지식 수준" /><ErrorState message={error} /></>;
  if (!rows) return <><Header back={back} title="지식 수준" /><Loading /></>;
  const count = (l: MasteryLevel) => rows.filter((r) => r.level === l).length;

  return (
    <>
      <Header back={back} title="지식 수준" />
      <main className="doc knowledge">
        <div className="doc-col">
          <h1 className="page-title">지식 수준</h1>
          <div className="kn-stats">
            {ORDER.map((l) => (
              <div key={l} className={`kn-stat lv-${l}`} data-level={l}>
                <span>{MASTERY_LABEL[l]}</span>
                <b className="mono">{count(l)}</b>
              </div>
            ))}
          </div>
          <table className="kn-table">
            <thead><tr><th>개념</th><th>기준</th><th>현재</th><th className="num">정답</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.conceptId} data-concept={r.conceptId}>
                  <td><b>{conceptLabel(packs, r.conceptId)}</b><span className="mono muted kn-id">{r.conceptId}</span></td>
                  <td><MasteryChip level={r.baseline.level} /></td>
                  <td><Chip dot={false} kind={MASTERY_CLASS[r.level]}>{MASTERY_LABEL[r.level]}</Chip></td>
                  <td className="num mono">{r.answered ? `${r.correct}/${r.answered}` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="btn-row kn-actions"><a className="btn" href={back}><Icon name="chevL" size={18} />학습</a></div>
        </div>
      </main>
    </>
  );
}
