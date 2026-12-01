import { useState } from "react";
import { useApi, useTextbook } from "../App";
import type { QuizResult } from "../api/types";
import ChapterShell from "../components/ChapterShell";
import { Chip, ErrorState, Header, Icon, Loading } from "../components/ui";
import { href } from "../lib/router";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export default function QuizView({ jobId, chapterId }: { jobId: string; chapterId: string }) {
  const api = useApi();
  const { tb, error } = useTextbook(jobId);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (error) return <><Header back="#/" title="학습서" /><ErrorState message={error} /></>;
  const chapter = tb?.chapters.find((c) => c.id === chapterId);
  if (!tb) return <><Header back="#/" title="학습서" /><Loading /></>;
  if (!chapter?.quiz) return <><Header back="#/" title="학습서" /><ErrorState message="이 챕터에는 퀴즈가 없습니다." /></>;
  const quiz = chapter.quiz;
  const answered = quiz.items.filter((i) => answers[i.id] !== undefined).length;
  const idx = tb.chapters.indexOf(chapter);
  const next = tb.chapters[idx + 1];

  async function submit() {
    setBusy(true);
    setSubmitError(null);
    try {
      const r = await api.submitQuiz(jobId, quiz.id, quiz.items.map((i) => ({ itemId: i.id, selectedIndex: answers[i.id] ?? -1 })));
      setResult(r);
      window.scrollTo({ top: 0, behavior: "smooth" });
      document.querySelector(".shell-main")?.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  function reset() { setAnswers({}); setResult(null); }

  const sectionFor = (objectiveId: string) => chapter.sections.find((s) => s.objectiveId === objectiveId);

  return (
    <ChapterShell tb={tb} chapter={chapter} view="quiz">
      <main className="reader quiz">
        <div className="crumb">챕터 {idx + 1} 퀴즈 · {quiz.items.length}문항</div>
        <h1 className="reader-title">{chapter.title}</h1>
        {result ? (
          <div className={`score ${result.score === result.total ? "is-perfect" : ""}`} role="status" aria-live="polite">
            <div className="score-num"><b>{result.score}</b><span>/ {result.total}</span></div>
            <div className="score-text">
              <b>{result.score === result.total ? "모두 맞았어요" : `${result.total - result.score}문항을 다시 볼까요?`}</b>
              <span>{api.mode === "mock" ? "목 모드 · 브라우저에서 채점" : "로컬 API 채점"} · 틀린 문항은 관련 섹션을 다시 읽어 보세요.</span>
            </div>
            <div className="btn-row">
              <button className="btn" onClick={reset}><Icon name="reset" size={18} />다시 풀기</button>
              {chapter.practice ? <a className="btn" href={href({ name: "practice", jobId, chapterId })}>실습 보기</a> : null}
              {next ? <a className="btn btn-primary" href={href({ name: "read", jobId, chapterId: next.id })}>다음 챕터<Icon name="arrow" size={18} /></a> : null}
            </div>
          </div>
        ) : (
          <p className="lede">읽은 내용을 확인합니다. 모든 문항에 답하면 채점할 수 있어요.</p>
        )}

        <ol className="q-list">
          {quiz.items.map((item, qi) => {
            const r = result?.items.find((x) => x.itemId === item.id);
            const sec = sectionFor(item.objectiveId);
            return (
              <li key={item.id} className={`q-card ${r ? (r.correct ? "is-correct" : "is-wrong") : ""}`} data-item={item.id}>
                <div className="q-head">
                  <span className="q-num mono">문항 {qi + 1}</span>
                  {r ? <Chip kind={r.correct ? "chip-success" : "chip-danger"}>{r.correct ? "정답" : "오답"}</Chip> : null}
                </div>
                <p className="q-text">{item.question}</p>
                <div className="options" role="radiogroup" aria-label={`문항 ${qi + 1} 보기`}>
                  {item.options.map((opt, oi) => {
                    const selected = answers[item.id] === oi;
                    const isAnswer = r && r.correctIndex === oi;
                    const cls = ["option", selected ? "is-selected" : "", isAnswer ? "is-answer" : "", r && selected && !r.correct ? "is-miss" : ""].join(" ");
                    return (
                      <button key={oi} type="button" role="radio" aria-checked={selected} className={cls} disabled={Boolean(result)} onClick={() => setAnswers((a) => ({ ...a, [item.id]: oi }))}>
                        <span className="option-key mono">{LETTERS[oi]}</span>
                        <span className="option-text">{opt}</span>
                        {isAnswer ? <span className="option-mark"><Icon name="check" size={18} /></span> : r && selected ? <span className="option-mark"><Icon name="x" size={18} /></span> : null}
                      </button>
                    );
                  })}
                </div>
                {r ? (
                  <div className="rationale">
                    {r.rationale ? <p><b>해설</b> {r.rationale}</p> : null}
                    {sec ? <a href={href({ name: "read", jobId, chapterId })} className="link">관련 섹션 · {sec.title}</a> : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>

        {!result ? (
          <div className="next-bar">
            <div><b>{answered}/{quiz.items.length} 답함</b><span>{answered < quiz.items.length ? "남은 문항에 답해 주세요." : "채점할 준비가 됐어요."}</span></div>
            {submitError ? <span className="form-error">{submitError}</span> : null}
            <button className="btn btn-primary" onClick={submit} disabled={busy || answered < quiz.items.length}>{busy ? "채점 중…" : "채점하기"}</button>
          </div>
        ) : null}
      </main>
    </ChapterShell>
  );
}
