import { z } from "zod";
import { DigestSchema, IdSchema, nonBlank, SCHEMA_VERSION } from "./wire.js";

export function normalizeTopic(topic: string): string {
  return topic.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

// Intake resolves the user's selectors locally. No vault roots, source paths or
// credentials belong in the persisted request shared between stages.
export const GenerateRequestSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  topic: nonBlank(160),
  language: z.literal("ko"),
  caps: z.strictObject({
    chapters: z.int().min(1).max(2),
    sectionsPerChapter: z.int().min(1).max(2),
  }),
  provider: z.discriminatedUnion("kind", [
    z.strictObject({
      kind: z.literal("mock"),
      seed: z.int().optional(),
    }),
    z.strictObject({
      kind: z.enum(["codex", "http"]),
      model: nonBlank(120),
      configDigest: DigestSchema.optional(),
    }),
  ]),
  pack: z.strictObject({
    id: IdSchema,
    version: z.literal(1),
    digest: DigestSchema,
  }),
});

export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;
