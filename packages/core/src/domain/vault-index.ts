import { z } from "zod";
import { IdSchema, nonBlank, RelativePathSchema, SCHEMA_VERSION } from "./wire.js";

export const VaultNoteTypeSchema = z.enum(["project", "area", "knowledge", "reference", "note", "resource", "inbox", "concept", "permanent-note"]);
export const VaultNoteStatusSchema = z.enum(["active", "inactive", "paused", "completed", "done", "draft", "archived", "ongoing", "planned"]);
export const VaultConceptSignalSchema = z.enum(["tag", "link", "mention", "implementation", "explanation"]);
export const VaultTagSchema = z.string().min(1).max(120)
  .regex(/^[\p{L}\p{N}\p{M}_-]+(?:\/[\p{L}\p{N}\p{M}_-]+)*(?![\s\S])/u);

export const VaultIndexSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  notes: z.array(z.strictObject({
    notePath: RelativePathSchema,
    tags: z.array(VaultTagSchema).max(32),
    aliases: z.array(nonBlank(120)).max(32),
    type: VaultNoteTypeSchema.optional(),
    status: VaultNoteStatusSchema.optional(),
    concepts: z.array(z.strictObject({
      conceptId: IdSchema,
      signals: z.array(VaultConceptSignalSchema).min(1).max(5),
    })).max(32),
  })).max(200),
  links: z.array(z.discriminatedUnion("status", [
    z.strictObject({
      from: RelativePathSchema, status: z.literal("resolved"), to: RelativePathSchema, heading: nonBlank(120).optional(),
    }),
    z.strictObject({ from: RelativePathSchema, status: z.literal("unresolved") }),
    z.strictObject({ from: RelativePathSchema, status: z.literal("ambiguous") }),
  ])).max(6400),
  skipped: z.strictObject({
    excluded: z.int().min(0).max(4300),
    unsafe: z.int().min(0).max(4100),
    unavailable: z.int().min(0).max(4100),
    oversized: z.int().min(0).max(4100),
    invalidEncoding: z.int().min(0).max(4100),
    collision: z.int().min(0).max(4100),
    malformed: z.int().min(0).max(200),
    private: z.int().min(0).max(200),
  }),
  truncated: z.boolean(),
});

export type VaultIndex = z.infer<typeof VaultIndexSchema>;
export type VaultIndexedNote = VaultIndex["notes"][number];
export type VaultLink = VaultIndex["links"][number];
export type VaultConceptSignal = z.infer<typeof VaultConceptSignalSchema>;
