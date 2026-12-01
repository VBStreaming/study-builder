import { useEffect, useState } from "react";

export type Route =
  | { name: "home" }
  | { name: "job"; jobId: string }
  | { name: "learn"; jobId: string; stepId?: string }
  /** Placeholders for screens Corvis attaches after S10c (outline approval, knowledge level). */
  | { name: "slot"; slot: "approve" | "knowledge"; jobId: string };

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const [head, jobId, rest] = parts;
  if (head === "jobs" && jobId) return { name: "job", jobId };
  if (head === "learn" && jobId) return { name: "learn", jobId, stepId: rest };
  if ((head === "approve" || head === "knowledge") && jobId) return { name: "slot", slot: head, jobId };
  // v2 links (#/read|quiz|practice/:job/:chapter) open the lesson player at that chapter.
  if ((head === "read" || head === "quiz" || head === "practice") && jobId) return { name: "learn", jobId, stepId: rest ? (head === "practice" ? `${rest}-practice` : `${rest}-section-1`) : undefined };
  return { name: "home" };
}

export function href(r: Route): string {
  const e = encodeURIComponent;
  switch (r.name) {
    case "home": return "#/";
    case "job": return `#/jobs/${e(r.jobId)}`;
    case "learn": return `#/learn/${e(r.jobId)}${r.stepId ? `/${e(r.stepId)}` : ""}`;
    case "slot": return `#/${r.slot}/${e(r.jobId)}`;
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
