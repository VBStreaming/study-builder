import { createContext, useContext, useEffect, useState } from "react";
import { createApi } from "./api/client";
import { errorText } from "./api/client";
import type { Job, Lesson, Pack, StudyApi } from "./api/types";
import { ErrorState, Loading } from "./components/ui";
import { useRoute } from "./lib/router";
import { ViewerContext, useViewerState } from "./lib/viewer";
import Home from "./screens/Home";
import JobProgress from "./screens/JobProgress";
import Knowledge from "./screens/Knowledge";
import Learn from "./screens/Learn";
import OutlineScreen from "./screens/Outline";

const ApiContext = createContext<StudyApi | null>(null);
export function useApi(): StudyApi {
  const api = useContext(ApiContext);
  if (!api) throw new Error("API not ready");
  return api;
}

/** Lesson (GET /lesson: steps, sections with mastery/evidence/references) + job meta + pack concept labels, cached per job. */
export interface Book { lesson: Lesson; job: Job; packs: Pack[] }
const cache = new Map<string, Book>();
export function useBook(jobId: string) {
  const api = useApi();
  const [state, setState] = useState<{ book: Book | null; error: string | null; notReady: boolean }>(() => ({ book: cache.get(jobId) ?? null, error: null, notReady: false }));
  useEffect(() => {
    if (cache.has(jobId)) return;
    let live = true;
    Promise.all([api.getLesson(jobId), api.getJob(jobId), api.listPacks().catch(() => [])]).then(
      ([lesson, job, packs]) => {
        if (!live) return;
        if (!lesson) return setState({ book: null, error: null, notReady: true });
        const book = { lesson, job, packs };
        cache.set(jobId, book);
        setState({ book, error: null, notReady: false });
      },
      (e: unknown) => live && setState({ book: null, error: errorText(e), notReady: false }),
    );
    return () => { live = false; };
  }, [api, jobId]);
  return state;
}
export const forgetBook = (jobId: string) => cache.delete(jobId);

export function conceptLabel(packs: Pack[], id: string): string {
  for (const p of packs) { const c = p.concepts.find((x) => x.id === id); if (c) return c.label; }
  return id;
}

export default function App() {
  const [api, setApi] = useState<StudyApi | null>(null);
  const viewer = useViewerState();
  const route = useRoute();
  useEffect(() => { void createApi().then(setApi); }, []);
  if (!api) return <div className="app"><Loading /></div>;
  return (
    <ViewerContext.Provider value={viewer}>
      <ApiContext.Provider value={api}>
        <div className="app" data-mode={api.mode}>
          {route.name === "home" && <Home />}
          {route.name === "job" && <JobProgress key={route.jobId} jobId={route.jobId} />}
          {route.name === "approve" && <OutlineScreen key={`a-${route.jobId}`} jobId={route.jobId} gate="outline" />}
          {route.name === "review" && <OutlineScreen key={`r-${route.jobId}`} jobId={route.jobId} gate="publish" />}
          {route.name === "knowledge" && <Knowledge key={route.jobId} jobId={route.jobId} />}
          {route.name === "learn" && <Learn key={route.jobId} jobId={route.jobId} stepId={route.stepId} />}
          {!["home", "job", "approve", "review", "knowledge", "learn"].includes(route.name) && <ErrorState message="404" />}
        </div>
      </ApiContext.Provider>
    </ViewerContext.Provider>
  );
}
