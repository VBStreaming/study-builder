import type { Chapter, Practice, QuizItem, Section, Textbook } from "../api/types";

/** A lesson is a flat sequence of steps: one per section (with its inline quiz items) and one practice per chapter. */
export type Step =
  | { kind: "lesson"; id: string; chapter: Chapter; chapterIndex: number; section: Section; sectionIndex: number; quizItems: QuizItem[]; firstInChapter: boolean; lastLessonInChapter: boolean }
  | { kind: "practice"; id: string; chapter: Chapter; chapterIndex: number; practice: Practice };

export function buildSteps(tb: Textbook): Step[] {
  const steps: Step[] = [];
  tb.chapters.forEach((chapter, chapterIndex) => {
    const items = chapter.quiz?.items ?? [];
    const used = new Set<string>();
    const lessons = chapter.sections.map((section, sectionIndex) => {
      const quizItems = items.filter((i) => i.objectiveId === section.objectiveId && !used.has(i.id));
      quizItems.forEach((i) => used.add(i.id));
      return { kind: "lesson" as const, id: section.id, chapter, chapterIndex, section, sectionIndex, quizItems, firstInChapter: sectionIndex === 0, lastLessonInChapter: sectionIndex === chapter.sections.length - 1 };
    });
    // Items whose objective matches no section go to the chapter's last lesson step.
    const rest = items.filter((i) => !used.has(i.id));
    if (rest.length && lessons.length) lessons[lessons.length - 1]!.quizItems.push(...rest);
    steps.push(...lessons);
    if (chapter.practice) steps.push({ kind: "practice", id: `${chapter.id}-practice`, chapter, chapterIndex, practice: chapter.practice });
  });
  return steps;
}

export function readingMinutes(md: string) {
  const chars = md.replace(/[\s#*_`>\[\]()\\-]/g, "").length;
  return Math.max(1, Math.round(chars / 500));
}
