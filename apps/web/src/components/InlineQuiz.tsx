import { useState } from "react";
import type { QuizItem } from "../api/types";
import type { ItemState } from "../lib/progress";
import { Icon } from "./ui";

const KEYS = ["A", "B", "C", "D", "E", "F"];

/** One check question inside a lesson step. The next step unlocks only after a correct answer. */
export default function InlineQuiz({ item, n, state, onGrade }: {
  item: QuizItem; n: number; state?: ItemState; onGrade: (selected: number) => Promise<void>;
}) {
  const [selected, setSelected] = useState<number | null>(state?.correct ? state.selected : null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const solved = state?.correct === true;
  const wrong = !solved && state !== undefined && selected === state.selected;

  async function check() {
    if (selected === null) return;
    setBusy(true); setErr(null);
    try { await onGrade(selected); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }

  return (
    <section className={`iq ${solved ? "is-solved" : wrong ? "is-wrong" : ""}`} aria-label={`확인 문제 ${n}`} data-item={item.id}>
      <div className="iq-head">
        <span className="iq-label">확인 문제{n > 1 ? ` ${n}` : ""}</span>
        {solved ? <span className="chip chip-success"><i className="dot" />정답</span> : wrong ? <span className="chip chip-danger"><i className="dot" />오답</span> : null}
      </div>
      <p className="iq-q">{item.question}</p>
      <div className="iq-options" role="radiogroup" aria-label={`확인 문제 ${n} 보기`}>
        {item.options.map((opt, i) => {
          const isSel = selected === i;
          const cls = ["iq-opt", isSel ? "is-selected" : "", solved && isSel ? "is-answer" : "", wrong && isSel ? "is-miss" : ""].join(" ");
          return (
            <button key={i} type="button" role="radio" aria-checked={isSel} className={cls} disabled={solved || busy} onClick={() => { setSelected(i); setErr(null); }}>
              <span className="iq-key">{KEYS[i]}</span>
              <span className="iq-text">{opt}</span>
              {solved && isSel ? <Icon name="check" size={18} /> : wrong && isSel ? <Icon name="x" size={18} /> : null}
            </button>
          );
        })}
      </div>
      {solved ? (
        state?.rationale ? <p className="iq-why"><b>해설</b>{state.rationale}</p> : null
      ) : (
        <div className="iq-foot">
          <span className="iq-msg" role="status">{err ?? ""}</span>
          <button className="btn btn-primary" onClick={check} disabled={selected === null || busy || wrong}>확인</button>
        </div>
      )}
    </section>
  );
}
