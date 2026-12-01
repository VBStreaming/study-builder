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
 * The chapter lead-in (e.g. **적용 맥락**) sits before the first section and only exists in the
 * full chapter Markdown: take everything above the first section's own Markdown, minus the H1.
 * No anchor parsing; if the first section cannot be found verbatim there is no lead-in.
 */
export function chapterLead(step: ContentStep): string {
  const first = step.sections[0]?.markdown;
  if (!first) return "";
  const at = step.markdown.indexOf(first);
  if (at <= 0) return "";
  return step.markdown.slice(0, at).replace(/^#\s+[^\n]*\n/, "").replace(/<a id="[^"]*"><\/a>\s*$/, "").trim();
}

export function readingMinutes(md: string): number {
  return Math.max(1, Math.round(md.replace(/<[^>]+>|[#*`>\-\[\]()]/g, "").length / 500));
}
