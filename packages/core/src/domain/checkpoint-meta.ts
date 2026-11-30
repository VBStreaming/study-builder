import { z } from "zod";
import { DigestSchema, IdSchema, SCHEMA_VERSION } from "./wire.js";

export const ProviderKindSchema = z.enum(["mock", "codex", "http"]);

export const CheckpointMetaSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  stage: IdSchema,
  stageSchemaVersion: z.int().positive(),
  algorithmVersion: z.int().positive(),
  promptVersion: z.int().positive().nullable(),
  provider: z.strictObject({
    kind: ProviderKindSchema,
    modelDigest: DigestSchema.optional(),
    configDigest: DigestSchema.optional(),
  }).nullable(),
  inputDigest: DigestSchema,
  upstreamOutputDigest: DigestSchema.nullable(),
  payloadDigest: DigestSchema,
});

export type CheckpointMeta = z.infer<typeof CheckpointMetaSchema>;
