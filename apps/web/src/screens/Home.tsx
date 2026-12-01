import { useEffect, useState, type FormEvent } from "react";
import { useApi } from "../App";
import { getMockFailNext, setMockFailNext } from "../api/client";
import type { JobLevel, JobSummary, Pack } from "../api/types";
import { Chip, Header, Icon } from "../components/ui";
import { LEVELS, STATUS_CLASS, STATUS_LABEL } from "../lib/labels";
import { go, href } from "../lib/router";

export default function Home() {
  const api = useApi();
  const [packs, setPacks] = useState<Pack[] | null>(null);
  const [packError, setPackError] = useState<string | null>(null);
  const [library, setLibrary] = useState<JobSummary[] | null>(null);
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<JobLevel>("beginner");
  const [useVault, setUseVault] = useState(false);
  const [vaultPath, setVaultPath] = useState("");
  const [consent, setConsent] = useState(false);
  const [simulateFail, setSimulateFail] = useState(getMockFailNext());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listPacks().then(setPacks, (e: unknown) => setPackError(String(e)));
    api.listJobs().then(setLibrary, () => setLibrary([]));
  }, [api]);

  const vaultOk = !useVault || (vaultPath.trim() !== "" && consent);
  const canSubmit = topic.trim() !== "" && vaultOk && !busy;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      if (api.mode === "mock") setMockFailNext(simulateFail);
      const { id } = await api.createJob({
        topic: topic.trim(),
        level,
        ...(useVault ? { vaultPath: vaultPath.trim(), consent } : {}),
      });
      go({ name: "job", jobId: id });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <>
      <Header title="Study Builder" />
      <main className="home">
        <section className="home-main">
          <h1 className="page-title">새 학습서</h1>

          <form className="panel form" onSubmit={submit} aria-label="학습서 생성">
            <label className="field">
              <span className="field-label">주제</span>
              <input className="input" name="topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="MSA" autoComplete="off" />
            </label>
            <div className="pack-suggest" aria-label="사용 가능한 주제 팩">
              {packError ? <span className="form-error">{packError}</span> : null}
              {packs?.flatMap((p) => p.topics.slice(0, 3).map((a) => (
                <button type="button" key={`${p.id}-${a}`} className={`suggest ${topic === a ? "is-on" : ""}`} onClick={() => setTopic(a)}>{a}</button>
              )))}
            </div>

            <fieldset className="field">
              <legend className="field-label">수준</legend>
              <div className="level-grid" role="radiogroup">
                {LEVELS.map((l) => (
                  <label key={l.id} className={`level ${level === l.id ? "is-on" : ""}`}>
                    <input type="radio" name="level" value={l.id} checked={level === l.id} onChange={() => setLevel(l.id)} />
                    <span className="level-name">{l.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="vault-box">
              <label className="check">
                <input type="checkbox" checked={useVault} onChange={(e) => setUseVault(e.target.checked)} name="useVault" />
                <span><b>Obsidian 볼트</b></span>
              </label>
              {useVault ? (
                <div className="vault-fields">
                  <label className="field">
                    <span className="field-label"><Icon name="folder" size={16} /> 폴더</span>
                    <input className="input mono" name="vaultPath" value={vaultPath} onChange={(e) => setVaultPath(e.target.value)} placeholder="fixtures/vault-backend-student" autoComplete="off" spellCheck={false} />
                  </label>
                  <label className="check consent">
                    <input type="checkbox" name="consent" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                    <span>읽기 전용 동의</span>
                  </label>
                </div>
              ) : null}
            </div>

            {api.mode === "mock" ? (
              <label className="check sim">
                <input type="checkbox" name="simulateFail" checked={simulateFail} onChange={(e) => setSimulateFail(e.target.checked)} />
                <span>실패 시뮬레이션</span>
              </label>
            ) : null}

            {error ? <p className="form-error" role="alert">{error}</p> : null}
            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={!canSubmit}>{busy ? <span className="spinner" /> : null}생성<Icon name="arrow" size={18} /></button>
            </div>
          </form>
        </section>

        <aside className="home-side">
          <div className="side-head"><h2>내 학습서</h2></div>
          <ul className="library" aria-label="내 학습서">
            {library === null ? <li className="pad"><span className="spinner" /></li> : null}
            {library?.map((b) => (
              <li key={b.id}>
                <a className="library-row" data-job={b.id} href={b.status === "done" ? href({ name: "learn", jobId: b.id }) : href({ name: "job", jobId: b.id })}>
                  <span className="book-mark" aria-hidden><Icon name="book" size={18} /></span>
                  <span className="library-text">
                    <span className="library-title">{b.topic.toUpperCase()} 학습서</span>
                    <span className="library-sub">{fmtDate(b.createdAt)}</span>
                  </span>
                  {b.status !== "done" ? <Chip kind={STATUS_CLASS[b.status]}>{STATUS_LABEL[b.status]}</Chip> : null}
                </a>
              </li>
            ))}
          </ul>
        </aside>
      </main>
    </>
  );
}

function fmtDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}.${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
