import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { createApi } from "./api/client";
import type { StudyApi, Textbook } from "./api/types";
import { ErrorState, Loading } from "./components/ui";
import { useRoute } from "./lib/router";
import Home from "./screens/Home";
import JobProgress from "./screens/JobProgress";
import Learn from "./screens/Learn";
import SlotScreen from "./screens/Slot";
import { ViewerContext, useViewerState } from "./lib/viewer";

const ApiContext = createContext<StudyApi | null>(null);
export function useApi(): StudyApi {
  const api = useContext(ApiContext);
  if (!api) throw new Error("API not ready");
  return api;
}

/** Loads (and caches per job) the textbook for the chapter screens. */
const cache = new Map<string, Textbook>();
export function useTextbook(jobId: string) {
  const api = useApi();
  const [state, setState] = useState<{ tb: Textbook | null; error: string | null; notReady: boolean }>(() => ({ tb: cache.get(jobId) ?? null, error: null, notReady: false }));
  const load = useCallback(() => {
    let live = true;
    api.getTextbook(jobId).then(
      (tb) => { if (!live) return; if (tb) cache.set(jobId, tb); setState({ tb, error: null, notReady: !tb }); },
      (e: unknown) => live && setState({ tb: null, error: e instanceof Error ? e.message : String(e), notReady: false }),
    );
    return () => { live = false; };
  }, [api, jobId]);
  useEffect(() => (cache.has(jobId) ? undefined : load()), [jobId, load]);
  return state;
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
          {route.name === "learn" && <Learn key={route.jobId} jobId={route.jobId} stepId={route.stepId} />}
          {route.name === "slot" && <SlotScreen slot={route.slot} jobId={route.jobId} />}
          {!["home", "job", "learn", "slot"].includes(route.name) && <ErrorState message="페이지를 찾을 수 없습니다." />}
        </div>
      </ApiContext.Provider>
    </ViewerContext.Provider>
  );
}
