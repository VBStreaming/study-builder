import { z } from "zod";

export const SCHEMA_VERSION = 1;
export const IdSchema = z.string().max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*(?![\s\S])/);
export const DigestSchema = z.string().length(64).regex(/^[a-f0-9]+(?![\s\S])/);

export const nonBlank = (max: number) => z.string().min(1).max(max).regex(/\S/);

export const RelativePathSchema = z.string().max(512).regex(
  /^(?![A-Za-z]:)(?!\.{1,2}(?:\/|$))[^/\\\x00-\x1f\x7f]+(?:\/(?!\.{1,2}(?:\/|$))[^/\\\x00-\x1f\x7f]+)*(?![\s\S])/,
);

export const ConceptSchema = z.strictObject({
  id: IdSchema,
  label: nonBlank(120),
  aliases: z.array(nonBlank(120)).max(24),
});

// V1 keeps evidence references and reasons, never note excerpts.
export const MasteryEvidenceSchema = z.strictObject({
  notePath: RelativePathSchema,
  concept: IdSchema,
  reason: nonBlank(240),
});

export const MasteryLevelSchema = z.enum(["known", "partial", "unknown"]);
const NoEvidenceMasterySchema = z.strictObject({
  level: z.literal("unknown"),
  confidence: z.literal(0),
  evidence: z.array(MasteryEvidenceSchema).max(0),
});

export const MasterySchema = z.union([
  NoEvidenceMasterySchema,
  z.strictObject({
    level: MasteryLevelSchema,
    confidence: z.number().gt(0).lte(1),
    evidence: z.array(MasteryEvidenceSchema).min(1).max(64),
  }),
]);

export const UserKnowledgeSchema = z.strictObject({
  conceptId: IdSchema,
  mastery: MasterySchema,
});

export type Concept = z.infer<typeof ConceptSchema>;
export type MasteryLevel = z.infer<typeof MasteryLevelSchema>;
export type Mastery = z.infer<typeof MasterySchema>;
export type UserKnowledge = z.infer<typeof UserKnowledgeSchema>;

export function unknownMastery(): z.infer<typeof NoEvidenceMasterySchema> {
  return { level: "unknown", confidence: 0, evidence: [] };
}
