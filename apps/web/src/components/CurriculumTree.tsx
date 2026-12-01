import { useState } from "react";
import type { Textbook } from "../api/types";
import { pad2 } from "../lib/labels";
import { href } from "../lib/router";
import type { Step } from "../lib/steps";
import { Icon } from "./ui";

export default function CurriculumTree({ tb, steps, currentId, isDone, isOpen, onNavigate, onReset }: {
  tb: Textbook; steps: Step[]; currentId: string; isDone: (s: Step) => boolean; isOpen: (i: number) => boolean;
  onNavigate?: () => void; onReset: () => void;
}) {
  const current = steps.find((s) => s.id === currentId);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  return (
    <nav className="tree" aria-label="커리큘럼">
      {tb.chapters.map((c, ci) => {
        const chSteps = steps.map((s, i) => ({ s, i })).filter(({ s }) => s.chapter.id === c.id);
        const chDone = chSteps.every(({ s }) => isDone(s));
        const isCollapsed = collapsed[c.id] ?? (current ? current.chapter.id !== c.id && chDone : false);
        return (
          <div className="tree-ch" key={c.id}>
            <button className="tree-ch-head" aria-expanded={!isCollapsed} onClick={() => setCollapsed((m) => ({ ...m, [c.id]: !isCollapsed }))}>
              <span className={`tree-ch-chev ${isCollapsed ? "" : "is-open"}`}><Icon name="chevR" size={16} /></span>
              <span className="tree-ch-num">{pad2(ci + 1)}</span>
              <span className="tree-ch-title">{c.title}</span>
              {chDone ? <span className="tree-ok" aria-label="챕터 완료"><Icon name="check" size={16} /></span> : null}
            </button>
            {!isCollapsed ? (
              <ol className="tree-steps">
                {chSteps.map(({ s, i }) => {
                  const open = isOpen(i);
                  const done = isDone(s);
                  const on = s.id === currentId;
                  const label = s.kind === "lesson" ? s.section.title : s.practice.title || "실습";
                  const inner = (
                    <>
                      <span className="tree-ic" aria-hidden><Icon name={s.kind === "lesson" ? "doc" : "code"} size={16} /></span>
                      <span className="tree-label">{label}</span>
                      <span className="tree-state">{done ? <span className="tree-check" aria-label="완료"><Icon name="check" size={14} /></span> : !open ? <Icon name="lock" size={14} /> : null}</span>
                    </>
                  );
                  return (
                    <li key={s.id}>
                      {open ? (
                        <a className={`tree-step ${on ? "is-on" : ""} ${done ? "is-done" : ""}`} href={href({ name: "learn", jobId: tb.jobId, stepId: s.id })} aria-current={on ? "step" : undefined} onClick={onNavigate} data-step={s.id}>{inner}</a>
                      ) : (
                        <span className="tree-step is-locked" aria-disabled data-step={s.id}>{inner}</span>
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
        <a className="tree-tool" href={href({ name: "slot", slot: "approve", jobId: tb.jobId })}>목차 승인</a>
        <a className="tree-tool" href={href({ name: "slot", slot: "knowledge", jobId: tb.jobId })}>지식 수준</a>
        <button className="tree-tool" onClick={() => { if (confirm("진도 초기화?")) onReset(); }}>진도 초기화</button>
      </div>
    </nav>
  );
}
