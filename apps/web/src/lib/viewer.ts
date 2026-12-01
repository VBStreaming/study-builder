import { createContext, useContext, useEffect, useState } from "react";

export type Theme = "paper" | "sepia" | "dark";
export interface ViewerSettings { theme: Theme; fontSize: number; width: "narrow" | "normal" | "wide"; leading: "tight" | "normal" | "loose"; treeOpen: boolean }

export const WIDTH_PX = { narrow: 600, normal: 680, wide: 760 } as const;
export const LEADING = { tight: 1.62, normal: 1.75, loose: 1.9 } as const;
export const FONT_MIN = 15;
export const FONT_MAX = 22;
const DEFAULTS: ViewerSettings = { theme: "paper", fontSize: 18, width: "normal", leading: "normal", treeOpen: true };
const KEY = "sb.viewer";

function load(): ViewerSettings {
  const q = new URLSearchParams(location.search).get("theme");
  let v: ViewerSettings = DEFAULTS;
  try { v = { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<ViewerSettings>) }; } catch { /* defaults */ }
  return q === "dark" || q === "sepia" || q === "paper" ? { ...v, theme: q } : v;
}

export function applyViewer(v: ViewerSettings) {
  const r = document.documentElement;
  r.dataset.theme = v.theme;
  r.style.setProperty("--read-size", `${v.fontSize}px`);
  r.style.setProperty("--read-width", `${WIDTH_PX[v.width]}px`);
  r.style.setProperty("--read-lh", String(LEADING[v.leading]));
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", v.theme === "dark" ? "#16181A" : v.theme === "sepia" ? "#F7F0E3" : "#FFFEFB");
}

export function useViewerState() {
  const [v, setV] = useState<ViewerSettings>(load);
  useEffect(() => { applyViewer(v); localStorage.setItem(KEY, JSON.stringify(v)); }, [v]);
  return { viewer: v, setViewer: (patch: Partial<ViewerSettings>) => setV((p) => ({ ...p, ...patch })) };
}

export const ViewerContext = createContext<ReturnType<typeof useViewerState> | null>(null);
export function useViewer() {
  const c = useContext(ViewerContext);
  if (!c) throw new Error("viewer context missing");
  return c;
}
