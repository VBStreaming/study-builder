import { useCallback, useState } from "react";

export interface ItemState { first: number; selected: number; correct: boolean; correctIndex?: number; rationale?: string }
export interface Progress {
  done: Record<string, boolean>;
  items: Record<string, ItemState>;
  scores: Record<string, { score: number; total: number }>;
  runs: Record<string, number>;
  last?: string;
}
const empty = (): Progress => ({ done: {}, items: {}, scores: {}, runs: {} });
const key = (jobId: string) => `sb.progress.${jobId}`;

export function loadProgress(jobId: string): Progress {
  try { return { ...empty(), ...(JSON.parse(localStorage.getItem(key(jobId)) ?? "{}") as Partial<Progress>) }; } catch { return empty(); }
}

/** Per-job learner progress, kept in localStorage until S10c stores quiz results server-side. */
export function useProgress(jobId: string) {
  const [p, setP] = useState<Progress>(() => loadProgress(jobId));
  const update = useCallback((fn: (p: Progress) => Progress) => {
    setP((prev) => { const next = fn(prev); localStorage.setItem(key(jobId), JSON.stringify(next)); return next; });
  }, [jobId]);
  const reset = useCallback(() => { localStorage.removeItem(key(jobId)); setP(empty()); }, [jobId]);
  return { progress: p, update, reset };
}
