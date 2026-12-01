import { z } from "zod";
import { DigestSchema, SCHEMA_VERSION } from "./wire.js";

export const PUBLISH_ALGORITHM_VERSION = 2;

export const PublishIntentSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  algorithmVersion: z.literal([1, PUBLISH_ALGORITHM_VERSION]),
  upstreamDigest: DigestSchema,
  manifestDigest: DigestSchema,
});

export const PublishReceiptSchema = PublishIntentSchema.extend({ status: z.literal("published") });

export type PublishIntent = z.infer<typeof PublishIntentSchema>;
export type PublishReceipt = z.infer<typeof PublishReceiptSchema>;
