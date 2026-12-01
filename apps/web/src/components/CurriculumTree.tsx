import { useState } from "react";
import { href } from "../lib/router";
import { stepLabel, type Step } from "../lib/steps";
import { Icon } from "./ui";

/** goorm EDU-style curriculum: chapters with done/total, steps marked done · current · open · locked (Figma TreeStep). */
export default function CurriculumTree({ jobId, steps, currentId, isDone, isOpen, onNavigate, onReset }: {
  jobId: string; steps: Step[]; currentId: string; isDone: (s: Step) => boolean; isOpen: (i: number) => boolean;
  onNavigate?: () => void; onReset: () => void;
}) {
  const current = steps.find((s) => s.id === currentId);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const chapters = [...new Map(steps.map((s) => [s.chapter.id, s.chapter])).values()];
  return (
    <nav className="tree" aria-label="커리큘럼">
      {chapters.map((c, ci) => {
        const chSteps = steps.map((s, i) => ({ s, i })).filter(({ s }) => s.chapter.id === c.id);
        const open = collapsed[c.id] === undefined ? current?.chapter.id === c.id || ci === 0 || chSteps.some(({ i }) => isOpen(i)) : !collapsed[c.id];
        const done = chSteps.filter(({ s }) => isDone(s)).length;
        return (
          <div className={`tree-ch ${open ? "is-open" : ""}`} key={c.id}>
            <button className="tree-ch-head" onClick={() => setCollapsed((m) => ({ ...m, [c.id]: open }))} aria-expanded={open}>
              <Icon name={open ? "chevD" : "chevR"} size={16} />
              <span className="tree-ch-n">{ci + 1}</span>
              <span className="tree-ch-title">{c.title}</span>
              <span className="tree-ch-count">{done}/{chSteps.length}</span>
            </button>
            {open ? (
              <ol className="tree-steps">
                {chSteps.map(({ s, i }) => {
                  const on = s.id === currentId;
                  const fin = isDone(s);
                  const reachable = isOpen(i);
                  const state = on ? "current" : fin ? "done" : reachable ? "todo" : "locked";
                  const icon = <span className={`ts-icon ts-${state}`} aria-hidden>{state === "done" ? <Icon name="check" size={16} /> : state === "locked" ? <Icon name="lock" size={15} /> : <i />}</span>;
                  return (
                    <li key={s.id}>
                      {reachable ? (
                        <a className={`tree-step is-${state}`} href={href({ name: "learn", jobId, stepId: s.id })} aria-current={on ? "step" : undefined} onClick={onNavigate} data-step={s.id}>{icon}<span>{stepLabel(s)}</span></a>
                      ) : (
                        <span className="tree-step is-locked" aria-disabled data-step={s.id}>{icon}<span>{stepLabel(s)}</span></span>
                      )}
                    </li>
                  );
                })}
              </ol>
            ) : null}
          </div>
        );
      })}
      <div className="tree-tools">
        <a className="tree-tool" href={href({ name: "approve", jobId })}><Icon name="list" size={16} />목차</a>
        <a className="tree-tool" href={href({ name: "knowledge", jobId })}><Icon name="chart" size={16} />지식 수준</a>
        <button className="tree-tool" onClick={() => { if (confirm("진도 초기화?")) onReset(); }}><Icon name="reset" size={16} />초기화</button>
      </div>
    </nav>
  );
}
