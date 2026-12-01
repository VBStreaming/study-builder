import { createContext, useContext, useEffect, useState } from "react";

// Figma v3 viewer settings: text size (stepper), measure (640/680/720), theme (light/dark).
export type Theme = "paper" | "dark";
export interface ViewerSettings { theme: Theme; fontSize: number; width: "narrow" | "normal" | "wide"; treeOpen: boolean }

export const WIDTH_PX = { narrow: 640, normal: 680, wide: 720 } as const;
export const FONT_MIN = 15;
export const FONT_MAX = 22;
const KEY = "sb.viewer.v4";

// iPad: 17px / 640px / 30px leading; desktop: 18px / 680px / 32px leading.
const ipad = () => window.innerWidth < 1280;
const defaults = (): ViewerSettings => ({ theme: "paper", fontSize: ipad() ? 17 : 18, width: ipad() ? "narrow" : "normal", treeOpen: true });

function load(): ViewerSettings {
  const q = new URLSearchParams(location.search).get("theme");
  let v = defaults();
  try { v = { ...v, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<ViewerSettings>) }; } catch { /* defaults */ }
  if (v.theme !== "dark") v.theme = "paper";
  return q === "dark" || q === "paper" ? { ...v, theme: q } : v;
}

export function applyViewer(v: ViewerSettings) {
  const r = document.documentElement;
  r.dataset.theme = v.theme;
  r.style.setProperty("--read-size", `${v.fontSize}px`);
  r.style.setProperty("--read-width", `${WIDTH_PX[v.width]}px`);
  r.style.setProperty("--read-lh", v.fontSize >= 18 ? "1.78" : "1.76");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", v.theme === "dark" ? "#16181A" : "#FFFEFB");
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
