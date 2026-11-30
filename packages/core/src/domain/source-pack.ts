import { z } from "zod";
import { normalizeTopic } from "./request.js";
import { ConceptSchema, IdSchema, nonBlank, SCHEMA_VERSION } from "./wire.js";

export const SourcePackSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: IdSchema,
  version: z.literal(1),
  topicAliases: z.array(nonBlank(160)).min(1).max(16),
  concepts: z.array(ConceptSchema).min(1).max(32),
  objectives: z.array(z.strictObject({
    id: IdSchema,
    conceptIds: z.array(IdSchema).min(1).max(8),
    outcome: nonBlank(500),
  })).min(1).max(64),
  sources: z.array(z.strictObject({
    id: IdSchema,
    title: nonBlank(200),
    url: z.url().max(2048).regex(/^https?:\/\/[^/\s@?#]+(?:[/?#][^\s]*)?(?![\s\S])/),
    locator: nonBlank(400),
  })).min(1).max(64),
  facts: z.array(z.strictObject({
    id: IdSchema,
    conceptId: IdSchema,
    sourceId: IdSchema,
    statement: nonBlank(1000),
  })).min(1).max(128),
});
export type SourcePack = z.infer<typeof SourcePackSchema>;

type SourcePackCode = "INVALID_SOURCE_PACK" | "SOURCE_PACK_REQUIRED";
type SourcePackIssue = "wire-shape" | "duplicate-id" | "duplicate-topic-alias"
  | "duplicate-objective-concept" | "unknown-concept" | "unknown-source";

export class SourcePackError extends Error {
  constructor(readonly code: SourcePackCode, readonly issue?: SourcePackIssue) {
    super(code === "SOURCE_PACK_REQUIRED"
      ? "SOURCE_PACK_REQUIRED: supply a local source pack matching the topic with --sources FILE."
      : "INVALID_SOURCE_PACK: check its wire shape and catalog references.");
    this.name = "SourcePackError";
  }
}

function uniqueIds(entries: readonly { id: string }[]): Set<string> {
  const ids = new Set(entries.map(({ id }) => id));
  if (ids.size !== entries.length) {
    throw new SourcePackError("INVALID_SOURCE_PACK", "duplicate-id");
  }
  return ids;
}

/** Validate both the portable shape and catalog joins; no URL is fetched. */
export function validateSourcePack(input: unknown): SourcePack {
  const result = SourcePackSchema.safeParse(input);
  if (!result.success) throw new SourcePackError("INVALID_SOURCE_PACK", "wire-shape");

  const pack = result.data;
  const concepts = uniqueIds(pack.concepts);
  const sources = uniqueIds(pack.sources);
  uniqueIds(pack.objectives);
  uniqueIds(pack.facts);

  if (new Set(pack.topicAliases.map(normalizeTopic)).size !== pack.topicAliases.length) {
    throw new SourcePackError("INVALID_SOURCE_PACK", "duplicate-topic-alias");
  }
  for (const objective of pack.objectives) {
    if (new Set(objective.conceptIds).size !== objective.conceptIds.length) {
      throw new SourcePackError("INVALID_SOURCE_PACK", "duplicate-objective-concept");
    }
    if (objective.conceptIds.some((id) => !concepts.has(id))) {
      throw new SourcePackError("INVALID_SOURCE_PACK", "unknown-concept");
    }
  }
  for (const fact of pack.facts) {
    if (!concepts.has(fact.conceptId)) {
      throw new SourcePackError("INVALID_SOURCE_PACK", "unknown-concept");
    }
    if (!sources.has(fact.sourceId)) {
      throw new SourcePackError("INVALID_SOURCE_PACK", "unknown-source");
    }
  }
  return pack;
}

/** A caller chooses the file or bundled candidate; a missing/mismatched pack never falls back. */
export function requireSourcePack(topic: string, candidate?: unknown): SourcePack {
  if (candidate === undefined) throw new SourcePackError("SOURCE_PACK_REQUIRED");

  const pack = validateSourcePack(candidate);
  const requested = normalizeTopic(topic);
  if (!pack.topicAliases.some((alias) => normalizeTopic(alias) === requested)) {
    throw new SourcePackError("SOURCE_PACK_REQUIRED");
  }
  return pack;
}
