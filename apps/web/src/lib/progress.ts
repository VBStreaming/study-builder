import { useCallback, useState } from "react";

/**
 * Per-job reading state in localStorage: which content/exercise steps were visited or run,
 * and the last step. Quiz attempts, scores and mastery are NOT stored here; they come from
 * the server (GET /quiz-attempts, GET /progress).
 */
export interface Progress {
  done: Record<string, boolean>;
  runs: Record<string, number>;
  last?: string;
}
const empty = (): Progress => ({ done: {}, runs: {} });
const key = (jobId: string) => `sb.progress.v5.${jobId}`;

export function loadProgress(jobId: string): Progress {
  try {
    const v = JSON.parse(localStorage.getItem(key(jobId)) ?? "{}") as Partial<Progress>;
    return { done: v.done ?? {}, runs: v.runs ?? {}, ...(v.last ? { last: v.last } : {}) };
  } catch { return empty(); }
}

export function useProgress(jobId: string) {
  const [p, setP] = useState<Progress>(() => loadProgress(jobId));
  const update = useCallback((fn: (p: Progress) => Progress) => {
    setP((prev) => { const next = fn(prev); localStorage.setItem(key(jobId), JSON.stringify(next)); return next; });
  }, [jobId]);
  return { progress: p, update };
}
