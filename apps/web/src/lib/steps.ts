import type { Lesson, LessonChapter, LessonStep } from "../api/types";

interface Base { id: string; chapter: LessonChapter; chapterIndex: number }
export type Step = Base & LessonStep;
export type ContentStep = Extract<Step, { type: "content" }>;

/** Flattens GET /lesson (content → quiz → exercise per chapter). Sections, mastery and references come from the step itself. */
export function buildSteps(lesson: Lesson): Step[] {
  return lesson.chapters.flatMap((chapter, chapterIndex) => {
    // LessonView opens prerequisite chapters by file href. Adapt only its intro
    // until it consumes the API's content-step fragments directly.
    const viewChapter = chapter.links?.length
      ? { ...chapter, intro: chapter.intro.replace(/\]\(#step\/([a-z0-9-]+)\/content\)/g, "](./$1.md)") }
      : chapter;
    return chapter.steps.map((s): Step => ({ ...s, chapter: viewChapter, chapterIndex }));
  });
}

export const stepLabel = (s: Step) => (s.type === "content" ? "본문" : s.type === "quiz" ? "퀴즈" : `실습 · ${s.spec.title || "코드"}`);

export function readingMinutes(md: string): number {
  return Math.max(1, Math.round(md.replace(/<[^>]+>|[#*`>\-\[\]()]/g, "").length / 500));
}
