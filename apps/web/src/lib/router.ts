import { useEffect, useState } from "react";

export type Route =
  | { name: "home" }
  | { name: "job"; jobId: string }
  | { name: "approve"; jobId: string }
  | { name: "review"; jobId: string }
  | { name: "knowledge"; jobId: string }
  | { name: "learn"; jobId: string; stepId?: string };

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const [head, jobId, rest] = parts;
  if (head === "jobs" && jobId) return { name: "job", jobId };
  if (head === "learn" && jobId) return { name: "learn", jobId, stepId: rest };
  if (head === "approve" && jobId) return { name: "approve", jobId };
  if (head === "review" && jobId) return { name: "review", jobId };
  if (head === "knowledge" && jobId) return { name: "knowledge", jobId };
  // Older links (#/read|quiz|practice/:job/:chapter) open the lesson at that chapter step.
  if ((head === "read" || head === "quiz" || head === "practice") && jobId)
    return { name: "learn", jobId, stepId: rest ? `${rest}/${head === "read" ? "content" : head === "quiz" ? "quiz" : "exercise"}` : undefined };
  return { name: "home" };
}

export function href(r: Route): string {
  const e = encodeURIComponent;
  switch (r.name) {
    case "home": return "#/";
    case "job": return `#/jobs/${e(r.jobId)}`;
    case "approve": return `#/approve/${e(r.jobId)}`;
    case "review": return `#/review/${e(r.jobId)}`;
    case "knowledge": return `#/knowledge/${e(r.jobId)}`;
    case "learn": return `#/learn/${e(r.jobId)}${r.stepId ? `/${e(r.stepId)}` : ""}`;
  }
}

export function go(r: Route, replace = false) {
  const h = href(r);
  if (replace) {
    history.replaceState(null, "", `${location.pathname}${location.search}${h}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else location.hash = h;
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
