import type { JobStatus, MasteryLevel } from "../api/types";

export const MASTERY_LABEL: Record<MasteryLevel, string> = { known: "아는 내용", partial: "복습", unknown: "새 내용" };
export const MASTERY_CLASS: Record<MasteryLevel, string> = { known: "chip-success", partial: "chip-warning", unknown: "chip-accent" };
export const STATUS_LABEL: Record<JobStatus, string> = {
  queued: "대기", running: "생성 중", awaiting_outline_approval: "목차 승인 대기",
  awaiting_publish_approval: "발행 승인 대기", done: "완료", failed: "실패",
};
export const STATUS_CLASS: Record<JobStatus, string> = {
  queued: "chip-neutral", running: "chip-accent", awaiting_outline_approval: "chip-warning",
  awaiting_publish_approval: "chip-warning", done: "chip-success", failed: "chip-danger",
};
export const LEVELS = [
  { id: "beginner", label: "입문" },
  { id: "intermediate", label: "기초" },
  { id: "advanced", label: "실무" },
] as const;
export const levelLabel = (id?: string | null) => LEVELS.find((l) => l.id === id)?.label ?? id ?? "";
export const noteTitle = (p: string) => (p.split("/").pop() ?? p).replace(/\.md$/i, "");
export const noteDir = (p: string) => p.split("/").slice(0, -1).join("/");
export const pad2 = (n: number) => String(n).padStart(2, "0");

const REASON_LABEL: Record<string, string> = {
  "applied-in-active-project": "진행 중 프로젝트에 적용",
  "explained-in-note": "노트에서 설명함",
  implementation: "구현 노트",
  "synthetic-note": "합성 노트",
};
export const reasonLabel = (r: string) => REASON_LABEL[r] ?? r;

/** Local time, e.g. 12.1 12:17 (the browser's zone). */
export function fmtDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getMonth() + 1}.${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
