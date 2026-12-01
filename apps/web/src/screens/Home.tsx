import { useEffect, useState, type FormEvent } from "react";
import { useApi } from "../App";
import { getMockFailNext, setMockFailNext } from "../api/client";
import type { LibraryEntry, Pack } from "../api/types";
import { Chip, Header, Icon } from "../components/ui";
import { LEVELS, STATUS_CLASS, STATUS_LABEL } from "../lib/labels";
import { go, href } from "../lib/router";

export default function Home() {
  const api = useApi();
  const [packs, setPacks] = useState<Pack[] | null>(null);
  const [packError, setPackError] = useState<string | null>(null);
  const [library, setLibrary] = useState<LibraryEntry[] | null>(null);
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState("beginner");
  const [useVault, setUseVault] = useState(false);
  const [vaultPath, setVaultPath] = useState("");
  const [consent, setConsent] = useState(false);
  const [simulateFail, setSimulateFail] = useState(getMockFailNext());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listPacks().then(setPacks, (e: unknown) => setPackError(String(e)));
    api.listLibrary().then(setLibrary, () => setLibrary([]));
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
      <Header title="Study Builder" subtitle="새 학습서 만들기" />
      <main className="home">
        <section className="home-main">
          <p className="eyebrow">개인 맞춤 학습서</p>
          <h1 className="page-title">무엇을 배우고 싶나요?</h1>
          <p className="lede">주제와 수준을 고르면 목차, 챕터, 인용 검증, 퀴즈와 실습까지 한 번에 만듭니다. 볼트를 연결하면 이미 아는 내용은 접어 둡니다.</p>

          <form className="panel form" onSubmit={submit} aria-label="학습서 생성">
            <label className="field">
              <span className="field-label">주제</span>
              <input className="input" name="topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="예: MSA, 마이크로서비스" autoComplete="off" />
            </label>
            <div className="pack-suggest" aria-label="사용 가능한 주제 팩">
              {packError ? <span className="muted small">팩 목록을 못 불러왔습니다.</span> : null}
              {packs?.flatMap((p) => p.topicAliases.slice(0, 3).map((a) => (
                <button type="button" key={`${p.id}-${a}`} className={`suggest ${topic === a ? "is-on" : ""}`} onClick={() => setTopic(a)}>{a}</button>
              )))}
              {packs && packs.length === 0 ? <span className="muted small">등록된 주제 팩이 없습니다.</span> : null}
            </div>

            <fieldset className="field">
              <legend className="field-label">수준</legend>
              <div className="level-grid" role="radiogroup">
                {LEVELS.map((l) => (
                  <label key={l.id} className={`level ${level === l.id ? "is-on" : ""}`}>
                    <input type="radio" name="level" value={l.id} checked={level === l.id} onChange={() => setLevel(l.id)} />
                    <span className="level-name">{l.label}</span>
                    <span className="level-hint">{l.hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="vault-box">
              <label className="check">
                <input type="checkbox" checked={useVault} onChange={(e) => setUseVault(e.target.checked)} name="useVault" />
                <span><b>Obsidian 볼트 폴더 연결</b> <span className="muted">(선택)</span></span>
              </label>
              {useVault ? (
                <div className="vault-fields">
                  <label className="field">
                    <span className="field-label"><Icon name="folder" size={16} /> 볼트 폴더 경로</span>
                    <input className="input mono" name="vaultPath" value={vaultPath} onChange={(e) => setVaultPath(e.target.value)} placeholder="fixtures/vault-backend-student" autoComplete="off" spellCheck={false} />
                  </label>
                  <label className="check consent">
                    <input type="checkbox" name="consent" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                    <span>이 폴더의 마크다운·태그·링크를 <b>읽기 전용</b>으로 읽는 데 동의합니다. 노트 원문은 학습서에 넣지 않고 경로·제목·개념만 근거로 표시합니다.</span>
                  </label>
                </div>
              ) : null}
            </div>

            {api.mode === "mock" ? (
              <label className="check sim">
                <input type="checkbox" name="simulateFail" checked={simulateFail} onChange={(e) => setSimulateFail(e.target.checked)} />
                <span>목 모드: 인용 검증 단계에서 실패시키기 (재시도 화면 확인용)</span>
              </label>
            ) : null}

            {error ? <p className="form-error" role="alert">{error}</p> : null}
            <div className="form-actions">
              <span className="muted small">{useVault && !vaultOk ? "볼트 경로와 읽기 전용 동의가 필요합니다." : useVault && api.mode === "http" ? "로컬 API는 지금 합성 볼트(fixtures/vault-backend-student)만 받습니다." : "생성은 백그라운드 작업으로 진행됩니다."}</span>
              <button className="btn btn-primary" type="submit" disabled={!canSubmit}>{busy ? "요청 중…" : "학습서 생성"}<Icon name="arrow" size={18} /></button>
            </div>
          </form>
        </section>

        <aside className="home-side">
          <div className="side-head"><h2>내 학습서</h2><span className="muted small">{library ? `${library.length}권` : ""}</span></div>
          <ul className="library" aria-label="내 학습서">
            {library === null ? <li className="muted small pad">불러오는 중…</li> : null}
            {library?.length === 0 ? <li className="muted small pad">아직 만든 학습서가 없습니다.</li> : null}
            {library?.map((b) => (
              <li key={b.jobId}>
                <a className="library-row" href={b.status === "succeeded" ? href({ name: "read", jobId: b.jobId }) : href({ name: "job", jobId: b.jobId })}>
                  <span className="book-mark" aria-hidden><Icon name="book" size={18} /></span>
                  <span className="library-text">
                    <span className="library-title">{b.title} 학습서</span>
                    <span className="library-sub">{b.subtitle}</span>
                  </span>
                  <Chip kind={STATUS_CLASS[b.status]}>{STATUS_LABEL[b.status]}</Chip>
                </a>
              </li>
            ))}
          </ul>
          {packs?.map((p) => (
            <div className="pack-card" key={p.id}>
              <div className="side-head"><h2>주제 팩 · {p.title}</h2><span className="muted small mono">v{p.version}</span></div>
              <ul className="concepts">
                {p.concepts.map((c) => <li key={c.id}><span className="mono tag">{c.id}</span>{c.title}</li>)}
              </ul>
            </div>
          ))}
        </aside>
      </main>
    </>
  );
}
