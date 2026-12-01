/**
 * Product decisions that are still open (승민), kept in one place so they can change
 * without touching the screens.
 *
 * - quizGate: what opens the step after a quiz. "submitted" = any stored attempt
 *   (GET /quiz-attempts has one for the quiz); "perfect" = an attempt with score === total.
 * - exitReadMs: a content step left by closing/reloading/hiding the tab counts as read only after
 *   this much time with the page visible (moving to another step records it at once).
 * - viewer: the reader settings panel (Figma v3): text size stepper, text width, light/dark.
 */
export const SETTINGS = {
  quizGate: "submitted" as "submitted" | "perfect",
  exitReadMs: 10_000,
  viewer: {
    themes: ["paper", "dark"] as const,
    fontSize: { min: 15, max: 22, step: 1, ipad: 17, desktop: 18 },
    /** text column widths (px) */
    widths: { narrow: 640, normal: 680, wide: 720 },
    defaultWidth: { ipad: "narrow", desktop: "normal" } as const,
    lineHeight: (fontSize: number) => (fontSize >= 18 ? 1.78 : 1.76),
    /** below this viewport width the iPad defaults apply */
    ipadMaxWidth: 1280,
    themeColor: { paper: "#FFFEFB", dark: "#16181A" },
  },
};
