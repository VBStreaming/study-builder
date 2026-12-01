import { useCallback, useState } from "react";
import type { QuizGrade } from "../api/types";

/**
 * Per-job UI state in localStorage. Quiz attempts and mastery live on the server
 * (POST /quiz/:id/answers, GET /progress); only the last grade is kept here so a
 * reload can show it without re-submitting.
 */
export interface Progress {
  done: Record<string, boolean>;
  grades: Record<string, QuizGrade>;
  runs: Record<string, number>;
  last?: string;
}
const empty = (): Progress => ({ done: {}, grades: {}, runs: {} });
const key = (jobId: string) => `sb.progress.v4.${jobId}`;

export function loadProgress(jobId: string): Progress {
  try { return { ...empty(), ...(JSON.parse(localStorage.getItem(key(jobId)) ?? "{}") as Partial<Progress>) }; } catch { return empty(); }
}

export function useProgress(jobId: string) {
  const [p, setP] = useState<Progress>(() => loadProgress(jobId));
  const update = useCallback((fn: (p: Progress) => Progress) => {
    setP((prev) => { const next = fn(prev); localStorage.setItem(key(jobId), JSON.stringify(next)); return next; });
  }, [jobId]);
  const reset = useCallback(() => { localStorage.removeItem(key(jobId)); setP(empty()); }, [jobId]);
  return { progress: p, update, reset };
}
