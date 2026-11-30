import { z } from "zod";
import { GenerateRequestSchema } from "./request.js";
import { IdSchema, nonBlank, SCHEMA_VERSION } from "./wire.js";

const attribution = {
  id: IdSchema,
  chapterId: IdSchema,
  sectionId: IdSchema,
};

const supportedClaim = z.strictObject({
  ...attribution,
  status: z.literal("supported"),
  reason: z.literal("MATCHED_REVIEWED_FACT"),
  sourceId: IdSchema,
  factId: IdSchema,
  locator: nonBlank(400),
});

const unsupportedClaim = z.strictObject({
  ...attribution,
  status: z.literal("unsupported"),
  reason: z.enum([
    "MISSING_CITATION", "UNKNOWN_SOURCE", "UNKNOWN_FACT", "SOURCE_MISMATCH", "UNKNOWN_LOCATOR",
    "TEXT_MISMATCH", "OFF_CONCEPT", "DUPLICATE_CLAIM", "ORPHANED_CLAIM",
  ]),
  sourceId: IdSchema.optional(),
  factId: IdSchema.optional(),
});

const verificationIssue = z.strictObject({
  chapterId: IdSchema.optional(),
  sectionId: IdSchema.optional(),
  blockId: IdSchema.optional(),
  reason: z.enum([
    "UNKNOWN_CONCEPT_ID", "INVALID_DRAFTS", "MISSING_CHAPTER", "UNEXPECTED_CHAPTER", "DUPLICATE_CHAPTER",
    "MISSING_SECTION", "UNEXPECTED_SECTION", "DUPLICATE_SECTION",
    "SECTION_METADATA_MISMATCH", "CHAPTER_METADATA_MISMATCH", "DUPLICATE_BLOCK", "NO_SUPPORTED_FOCUS_CLAIM",
  ]),
});

const verificationBasis = {
  schemaVersion: z.literal(SCHEMA_VERSION),
  scope: z.literal("local-pack-correspondence"),
  pack: GenerateRequestSchema.shape.pack,
};
export const VerificationReportSchema = z.discriminatedUnion("status", [
  z.strictObject({
    ...verificationBasis,
    status: z.literal("passed"),
    claims: z.array(supportedClaim).min(1).max(32),
    issues: z.array(verificationIssue).max(0),
  }),
  z.strictObject({
    ...verificationBasis,
    status: z.literal("failed"),
    claims: z.array(z.discriminatedUnion("status", [supportedClaim, unsupportedClaim])).max(32),
    issues: z.array(verificationIssue).max(96),
  }),
]);
export type VerificationReport = z.infer<typeof VerificationReportSchema>;
export type VerificationIssue = z.infer<typeof verificationIssue>;
export type SupportedClaim = z.infer<typeof supportedClaim>;
export type UnsupportedClaim = z.infer<typeof unsupportedClaim>;
export type CheckedClaim = SupportedClaim | UnsupportedClaim;

export function normalizeReviewedText(value: string): string {
  return value.normalize("NFC").replace(/\p{White_Space}+/gu, " ").trim();
}
