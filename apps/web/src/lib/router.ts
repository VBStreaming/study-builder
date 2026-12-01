import { useEffect, useState } from "react";

export type Route =
  | { name: "home" }
  | { name: "job"; jobId: string }
  | { name: "read"; jobId: string; chapterId?: string }
  | { name: "quiz"; jobId: string; chapterId: string }
  | { name: "practice"; jobId: string; chapterId: string };

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const [head, jobId, chapterId] = parts;
  if (head === "jobs" && jobId) return { name: "job", jobId };
  if (head === "read" && jobId) return { name: "read", jobId, chapterId };
  if (head === "quiz" && jobId && chapterId) return { name: "quiz", jobId, chapterId };
  if (head === "practice" && jobId && chapterId) return { name: "practice", jobId, chapterId };
  return { name: "home" };
}

export function href(r: Route): string {
  const e = encodeURIComponent;
  switch (r.name) {
    case "home": return "#/";
    case "job": return `#/jobs/${e(r.jobId)}`;
    case "read": return `#/read/${e(r.jobId)}${r.chapterId ? `/${e(r.chapterId)}` : ""}`;
    case "quiz": return `#/quiz/${e(r.jobId)}/${e(r.chapterId)}`;
    case "practice": return `#/practice/${e(r.jobId)}/${e(r.chapterId)}`;
  }
}

export function go(r: Route, replace = false) {
  const h = href(r);
  if (replace) history.replaceState(null, "", `${location.pathname}${location.search}${h}`);
  else location.hash = h;
  if (replace) window.dispatchEvent(new HashChangeEvent("hashchange"));
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  useEffect(() => {
    const on = () => setRoute(parseRoute(location.hash));
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}
