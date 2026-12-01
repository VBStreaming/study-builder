import { createContext, useContext, useEffect, useState } from "react";
import { SETTINGS } from "./settings";

// Figma v3 viewer settings: text size (stepper), measure, theme (light/dark). Values live in SETTINGS.viewer.
const V = SETTINGS.viewer;
export type Theme = (typeof V.themes)[number];
export type Width = keyof typeof V.widths;
export interface ViewerSettings { theme: Theme; fontSize: number; width: Width; treeOpen: boolean }

export const WIDTH_PX = V.widths;
export const FONT_MIN = V.fontSize.min;
export const FONT_MAX = V.fontSize.max;
const KEY = "sb.viewer.v4";

const ipad = () => window.innerWidth < V.ipadMaxWidth;
const defaults = (): ViewerSettings => ({
  theme: "paper", fontSize: ipad() ? V.fontSize.ipad : V.fontSize.desktop, width: ipad() ? V.defaultWidth.ipad : V.defaultWidth.desktop, treeOpen: true,
});

function load(): ViewerSettings {
  const q = new URLSearchParams(location.search).get("theme");
  let v = defaults();
  try { v = { ...v, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<ViewerSettings>) }; } catch { /* defaults */ }
  if (!V.themes.includes(v.theme)) v.theme = "paper";
  if (!(v.width in V.widths)) v.width = defaults().width;
  v.fontSize = Math.min(FONT_MAX, Math.max(FONT_MIN, Number(v.fontSize) || defaults().fontSize));
  return q === "dark" || q === "paper" ? { ...v, theme: q } : v;
}

export function applyViewer(v: ViewerSettings) {
  const r = document.documentElement;
  r.dataset.theme = v.theme;
  r.style.setProperty("--read-size", `${v.fontSize}px`);
  r.style.setProperty("--read-width", `${WIDTH_PX[v.width]}px`);
  r.style.setProperty("--read-lh", String(V.lineHeight(v.fontSize)));
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", V.themeColor[v.theme]);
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
