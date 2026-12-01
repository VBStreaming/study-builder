import type { Lesson, LessonChapter, LessonSection, LessonStep, Outline, OutlineChapter } from "../api/types";

interface Base { id: string; chapter: LessonChapter; chapterIndex: number; outline: OutlineChapter | undefined }
export type Step = Base & LessonStep;

/** Flattens GET /lesson (content → quiz → exercise per chapter) and joins the outline for mastery. */
export function buildSteps(lesson: Lesson, outline: Outline | null): Step[] {
  return lesson.chapters.flatMap((chapter, chapterIndex) => {
    const o = outline?.curriculum.chapters.find((c) => c.id === chapter.id);
    return chapter.steps.map((s): Step => ({ ...s, chapter, chapterIndex, outline: o }));
  });
}

export const stepLabel = (s: Step) => (s.type === "content" ? "본문" : s.type === "quiz" ? "퀴즈" : `실습 · ${s.spec.title || "코드"}`);

type ContentPart =
  | { kind: "intro"; markdown: string }
  | { kind: "refs"; markdown: string }
  | { kind: "section"; id: string; markdown: string }
  | { kind: "references"; references: LessonSection["references"] };

export function chapterContent(step: Extract<Step, { type: "content" }>): { title: string; parts: ContentPart[] } {
  if (!step.sections.length) return splitContent(step.markdown, step.outline?.sections.map((s) => s.id) ?? []);
  const parts: ContentPart[] = [];
  // The chapter introduction precedes the first section and is present only in the full Markdown.
  const preamble = step.markdown.split(/^(?:<a id="[^"]+"><\/a>|##\s)/m, 1)[0] ?? "";
  const intro = preamble.replace(/^#\s+[^\n]+/, "").trim();
  if (intro) parts.push({ kind: "intro", markdown: intro });
  const references = new Map<string, LessonSection["references"][number]>();
  for (const section of step.sections) {
    parts.push({ kind: "section", id: section.id, markdown: section.markdown });
    for (const ref of section.references) references.set(ref.sourceId, ref);
  }
  if (references.size) parts.push({ kind: "references", references: [...references.values()].sort((a, b) => a.n - b.n) });
  return { title: step.chapter.title, parts };
}

/** Splits chapter Markdown at the section anchors (`<a id="chapter-1-section-1"></a>`) and the references heading. */
export function splitContent(md: string, sectionIds: string[]): { title: string; parts: ContentPart[] } {
  let body = md.replace(/\r\n/g, "\n");
  let title = "";
  const h1 = body.match(/^#\s+(.+)\n/);
  if (h1) { title = h1[1]!.trim(); body = body.slice(h1[0].length); }
  let refs = "";
  const ri = body.search(/^##\s+참고 자료\s*$/m);
  if (ri >= 0) { refs = body.slice(ri).replace(/^##\s+참고 자료\s*\n/, ""); body = body.slice(0, ri); }
  const marks = sectionIds
    .map((id) => ({ id, at: body.indexOf(`<a id="${id}"></a>`) }))
    .filter((m) => m.at >= 0)
    .sort((a, b) => a.at - b.at);
  const parts: ContentPart[] = [];
  const intro = (marks.length ? body.slice(0, marks[0]!.at) : body).trim();
  if (intro) parts.push({ kind: "intro", markdown: intro });
  marks.forEach((m, i) => {
    const end = i + 1 < marks.length ? marks[i + 1]!.at : body.length;
    parts.push({ kind: "section", id: m.id, markdown: body.slice(m.at, end).replace(`<a id="${m.id}"></a>`, "").trim() });
  });
  if (refs.trim()) parts.push({ kind: "refs", markdown: refs.trim() });
  return { title, parts };
}

export function readingMinutes(md: string): number {
  return Math.max(1, Math.round(md.replace(/<[^>]+>|[#*`>\-\[\]()]/g, "").length / 500));
}
