import type { Lesson, LessonChapter, LessonStep } from "../api/types";

interface Base { id: string; chapter: LessonChapter; chapterIndex: number }
export type Step = Base & LessonStep;
export type ContentStep = Extract<Step, { type: "content" }>;

/** Flattens GET /lesson (content → quiz → exercise per chapter). Sections, mastery and references come from the step itself. */
export function buildSteps(lesson: Lesson): Step[] {
  return lesson.chapters.flatMap((chapter, chapterIndex) => chapter.steps.map((s): Step => ({ ...s, chapter, chapterIndex })));
}

export const stepLabel = (s: Step) => (s.type === "content" ? "본문" : s.type === "quiz" ? "퀴즈" : `실습 · ${s.spec.title || "코드"}`);

/**
 * The chapter lead-in (e.g. **적용 맥락**) is not part of any section; it only exists in the full
 * chapter Markdown, above the first section heading (sections run "from its heading", docs
 * "Follow a lesson"). Take that part without the H1. The full Markdown keeps the published
 * file's backslash escaping, which the Markdown renderer resolves as usual.
 */
export function chapterLead(step: ContentStep): string {
  if (!step.sections.length) return "";
  const at = step.markdown.search(/^##\s/m);
  if (at <= 0) return "";
  return step.markdown.slice(0, at).replace(/^#\s+[^\n]*\n/, "").trim();
}

export function readingMinutes(md: string): number {
  return Math.max(1, Math.round(md.replace(/<[^>]+>|[#*`>\-\[\]()]/g, "").length / 500));
}
