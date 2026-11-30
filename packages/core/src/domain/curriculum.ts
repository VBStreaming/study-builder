import { z } from "zod";
import {
  IdSchema, MasteryEvidenceSchema, MasteryLevelSchema, MasterySchema, nonBlank, SCHEMA_VERSION,
} from "./wire.js";
import type { Mastery, MasteryLevel } from "./wire.js";

export const ChapterMasterySchema = z.union([
  MasterySchema,
  // A chapter takes the lowest confidence among equally ranked sections.
  // An unknown section without evidence can lower it to zero while the
  // other unknown section still supplies evidence.
  z.strictObject({
    level: z.literal("unknown"),
    confidence: z.literal(0),
    evidence: z.array(MasteryEvidenceSchema).min(1).max(128),
  }),
  // A two-section chapter can retain both sets of evidence.
  z.strictObject({
    level: MasteryLevelSchema,
    confidence: z.number().gt(0).lte(1),
    evidence: z.array(MasteryEvidenceSchema).min(65).max(128),
  }),
]);

export const CurriculumSectionSchema = z.strictObject({
  id: IdSchema,
  title: nonBlank(160),
  conceptId: IdSchema,
  objectiveId: IdSchema,
  activity: nonBlank(480),
  mastery: MasterySchema,
});

export const CurriculumChapterSchema = z.strictObject({
  id: IdSchema,
  title: nonBlank(160),
  conceptIds: z.array(IdSchema).min(1).max(2),
  objectiveIds: z.array(IdSchema).min(1).max(2),
  prerequisiteIds: z.array(IdSchema).max(1),
  mastery: ChapterMasterySchema,
  sections: z.array(CurriculumSectionSchema).min(1).max(2),
});

export const CurriculumSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  topic: nonBlank(160),
  title: nonBlank(200),
  language: z.literal("ko"),
  modules: z.array(z.strictObject({
    id: IdSchema,
    title: nonBlank(200),
    chapterIds: z.array(IdSchema).min(1).max(2),
  })).min(1).max(2),
  chapters: z.array(CurriculumChapterSchema).min(1).max(2),
});

export type Curriculum = z.infer<typeof CurriculumSchema>;
export type CurriculumSection = z.infer<typeof CurriculumSectionSchema>;
export type CurriculumChapter = z.infer<typeof CurriculumChapterSchema>;

const rank: Record<MasteryLevel, number> = { unknown: 0, partial: 1, known: 2 };

export function chapterMastery(sections: readonly [Mastery, ...Mastery[]]): z.infer<typeof ChapterMasterySchema> {
  const level = sections.reduce((least, mastery) => rank[mastery.level] < rank[least] ? mastery.level : least,
    sections[0].level);
  const least = sections.filter((mastery) => mastery.level === level);
  const evidence = new Map(least.flatMap((mastery) => mastery.evidence.map(({ notePath, concept, reason }) =>
    [JSON.stringify([notePath, concept, reason]), { notePath, concept, reason }] as const,
  )));
  return {
    level,
    confidence: Math.min(...least.map((mastery) => mastery.confidence)),
    evidence: [...evidence.values()],
  };
}
