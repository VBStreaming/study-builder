import { z } from "zod";
import { QuizSchema } from "./assessment.js";
import { PublicExerciseSchema } from "./practice.js";
import { TextbookManifestSchema } from "./textbook.js";
import { IdSchema, nonBlank } from "./wire.js";

export const JobIdSchema = z.uuid();
export const JobLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);
export const JobProviderKindSchema = z.enum(["mock", "codex", "http"]);
export const JobStageSchema = z.enum([
  "request", "profile", "curriculum", "drafts", "verification", "assessments", "publish",
]);

const path = nonBlank(4096).regex(/^[^\x00]+$/u);
export const CreateJobRequestSchema = z.strictObject({
  topic: nonBlank(160),
  vault: path.optional(),
  sources: path.optional(),
  resume: z.boolean().optional(),
  // Accepted as a client preference, not interpreted as evidence of mastery.
  level: JobLevelSchema.optional(),
  provider: JobProviderKindSchema.optional(),
  model: nonBlank(120).optional(),
  shareProfile: z.boolean().optional(),
  requireOutlineApproval: z.boolean().optional(),
  requirePublishApproval: z.boolean().optional(),
});

export const CreatedJobSchema = z.strictObject({ id: JobIdSchema, status: z.literal("queued") });
export const JobErrorCodeSchema = z.enum([
  "INVALID_REQUEST", "PROFILE_CONSENT_REQUIRED", "INVALID_SOURCE_PACK", "SOURCE_PACK_REQUIRED",
  "UNSAFE_OUTPUT_PATH", "VAULT_OUTPUT_OVERLAP", "OUTPUT_NOT_OWNED", "OUTPUT_BUSY", "OUTPUT_IO",
  "PUBLISHED_OUTPUT", "INVALID_CHECKPOINT_CONFIG", "INVALID_STAGE_OUTPUT",
  "PROVIDER_AUTH", "PROVIDER_ABORTED", "PROVIDER_TIMEOUT", "PROVIDER_TRANSPORT", "INVALID_PROVIDER_INPUT",
  "UNSUPPORTED_CLAIM", "VERIFICATION_FAILED", "UNKNOWN_CONCEPT_ID", "INVALID_PRACTICE_SPEC",
  "INVALID_VAULT_ROOT", "VAULT_SCAN_UNAVAILABLE", "VAULT_NOT_ALLOWED", "JOB_FAILED",
]);
const working = {
  id: JobIdSchema,
  stage: JobStageSchema,
  progress: z.number().min(0).lt(1),
};
const queued = CreatedJobSchema.extend({ stage: z.null(), progress: z.literal(0) });
const running = z.strictObject({ ...working, status: z.literal("running") });
const awaitingOutline = z.strictObject({
  ...working, status: z.literal("awaiting_outline_approval"), stage: z.literal("curriculum"),
});
const awaitingPublish = z.strictObject({
  ...working, status: z.literal("awaiting_publish_approval"), stage: z.literal("assessments"),
});
const failed = z.strictObject({
  ...working, status: z.literal("failed"),
  error: z.strictObject({ code: JobErrorCodeSchema, retryable: z.boolean() }),
});
const done = z.strictObject({
  id: JobIdSchema, status: z.literal("done"), stage: z.literal("publish"), progress: z.literal(1),
});
export const JobStateSchema = z.discriminatedUnion("status", [queued, running, awaitingOutline, awaitingPublish, failed, done]);

export const PublicErrorSchema = z.strictObject({
  code: z.string().regex(/^[A-Z][A-Z0-9_]{0,63}$/), retryable: z.boolean(), message: nonBlank(160).regex(/[가-힣]/),
});
const metadata = {
  topic: CreateJobRequestSchema.shape.topic,
  level: JobLevelSchema.optional(),
  usesVault: z.boolean(),
  createdAt: z.iso.datetime(),
};
export const GenerationJobSchema = z.discriminatedUnion("status", [
  queued.extend(metadata), running.extend(metadata), awaitingOutline.extend(metadata), awaitingPublish.extend(metadata),
  failed.extend({ ...metadata, error: PublicErrorSchema.extend({ code: JobErrorCodeSchema }) }),
  done.extend(metadata),
]);

export const TextbookContentSchema = z.strictObject({
  manifest: TextbookManifestSchema,
  chapters: z.array(z.strictObject({ id: IdSchema, markdown: nonBlank(1024 * 1024) })).min(1).max(2),
  quizzes: z.array(QuizSchema).min(1).max(2),
  exercises: z.array(PublicExerciseSchema).min(1).max(2),
});
export type CreateJobRequest = z.infer<typeof CreateJobRequestSchema>;
export type CreatedJob = z.infer<typeof CreatedJobSchema>;
export type GenerationJob = z.infer<typeof GenerationJobSchema>;
export type TextbookContent = z.infer<typeof TextbookContentSchema>;
