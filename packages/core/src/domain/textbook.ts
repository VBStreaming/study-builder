import { z } from "zod";
import { chapterMastery, CurriculumChapterSchema, CurriculumSchema } from "./curriculum.js";
import type { CurriculumChapter } from "./curriculum.js";
import { SourcePackSchema } from "./source-pack.js";
import { DigestSchema, IdSchema, RelativePathSchema, SCHEMA_VERSION } from "./wire.js";

export const ResourceRefSchema = z.strictObject({ path: RelativePathSchema, sha256: DigestSchema });

const TextbookChapterSchema = CurriculumChapterSchema.extend({
  markdown: ResourceRefSchema,
  quiz: ResourceRefSchema,
  exercise: ResourceRefSchema,
});
export const TextbookManifestSchema = CurriculumSchema.extend({
  id: IdSchema,
  chapters: z.array(TextbookChapterSchema).min(1).max(2),
  referencedNotes: z.array(z.strictObject({
    notePath: RelativePathSchema,
    // Context-only notes informed the scenario but assert no knowledge.
    concepts: z.array(IdSchema).max(32),
  })).max(288),
  sources: ResourceRefSchema,
  verification: ResourceRefSchema,
});
export const BibliographySchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  sources: SourcePackSchema.shape.sources,
});

export type ResourceRef = z.infer<typeof ResourceRefSchema>;
export type TextbookManifest = z.infer<typeof TextbookManifestSchema>;
export type Bibliography = z.infer<typeof BibliographySchema>;

export function chapterResourcePaths(id: string) {
  return { markdown: `chapters/${id}.md`, quiz: `quizzes/${id}.json`, exercise: `exercises/${id}.json` };
}

export function textbookResources(manifest: TextbookManifest): ResourceRef[] {
  return manifest.chapters.flatMap(({ markdown, quiz, exercise }) => [markdown, quiz, exercise])
    .concat(manifest.sources, manifest.verification);
}

function sameIdList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

export function textbookEvidence(chapters: readonly CurriculumChapter[]): Map<string, Set<string>> {
  const notes = new Map<string, Set<string>>();
  for (const chapter of chapters) {
    for (const { mastery } of [chapter, ...chapter.sections]) {
      for (const { notePath, concept } of mastery.evidence) {
        const concepts = notes.get(notePath) ?? new Set<string>();
        concepts.add(concept);
        notes.set(notePath, concepts);
      }
    }
  }
  return notes;
}

/** Validate joins and fixed paths after the portable wire schema succeeds. */
export function validateTextbookManifest(manifest: TextbookManifest): boolean {
  const { chapters, modules, sources, verification, referencedNotes } = manifest;
  if (sources.path !== "sources.json" || verification.path !== "verification.json") return false;
  if (!sameIdList(chapters.map(({ id }) => id), modules.flatMap(({ chapterIds }) => chapterIds))) return false;

  const ids = new Set<string>();
  for (const { id } of modules) {
    if (ids.has(id)) return false;
    ids.add(id);
  }
  const earlier = new Set<string>();
  for (const { id, sections, conceptIds, objectiveIds, prerequisiteIds, mastery, markdown, quiz, exercise } of chapters) {
    const paths = chapterResourcePaths(id);
    if (ids.has(id) || !prerequisiteIds.every((id) => earlier.has(id)) || markdown.path !== paths.markdown
        || quiz.path !== paths.quiz || exercise.path !== paths.exercise) return false;
    ids.add(id);
    if (!sameIdList(conceptIds, [...new Set(sections.map(({ conceptId }) => conceptId))])
        || !sameIdList(objectiveIds, [...new Set(sections.map(({ objectiveId }) => objectiveId))])) return false;
    const [first, ...rest] = sections;
    const expected = chapterMastery([first.mastery, ...rest.map(({ mastery }) => mastery)]);
    const evidenceKeys = ({ evidence }: typeof mastery) => evidence.map(({ notePath, concept, reason }) =>
      JSON.stringify([notePath, concept, reason]));
    if (mastery.level !== expected.level || mastery.confidence !== expected.confidence
        || !sameIdList(evidenceKeys(mastery), evidenceKeys(expected))) return false;

    for (const { id, conceptId, mastery } of sections) {
      if (ids.has(id) || mastery.evidence.some(({ concept }) => concept !== conceptId)) return false;
      ids.add(id);
    }
    earlier.add(id);
  }

  const seen = new Set<string>();
  const evidence = textbookEvidence(chapters);
  for (const { notePath, concepts } of referencedNotes) {
    const known = [...(evidence.get(notePath) ?? [])].sort();
    if (seen.has(notePath) || !sameIdList(concepts, known)) return false;
    seen.add(notePath);
    evidence.delete(notePath);
  }
  return evidence.size === 0;
}
