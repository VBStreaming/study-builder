import { join } from "node:path";
import { z } from "zod";
import { CheckpointMetaSchema, ProviderKindSchema } from "../domain/checkpoint-meta.js";
import type { CheckpointMeta } from "../domain/checkpoint-meta.js";
import { DigestSchema, IdSchema, nonBlank, SCHEMA_VERSION } from "../domain/wire.js";
import type { JsonValue } from "../providers/port.js";
import { canonicalJson, digestJson, sha256 } from "./canonical-json.js";
import { CheckpointError, withOutputLease } from "./output-lease.js";
import type { OutputOptions, OutputPaths } from "./output-lease.js";
import {
  assertArtifact, entry, invalidateArtifact, MAX_CHECKPOINT_BYTES, parseArtifact, readArtifact, writeArtifact,
} from "./stage-files.js";

export type CheckpointPayload = { readonly schemaVersion: 1; readonly [key: string]: JsonValue };

export interface StageContext {
  readonly out: string;
  /** Run-local signal for providers. The vault path stays at the lease boundary. */
  readonly hasVault?: boolean;
  readonly previous: CheckpointPayload | null;
  readonly outputs: ReadonlyMap<string, CheckpointPayload>;
}

const providerSchema = z.strictObject({
  kind: ProviderKindSchema,
  model: nonBlank(120).optional(),
  configDigest: DigestSchema.optional(),
});

export interface CheckpointStage {
  readonly id: string;
  /** Validator revision. Increase it when the stage begins enforcing different rules. */
  readonly schemaVersion: number;
  readonly algorithmVersion: number;
  readonly promptVersion?: number;
  /** Identity only. Any other provider configuration must be reduced to a non-secret digest. */
  readonly provider?: z.infer<typeof providerSchema>;
  /** Effective stage-local inputs such as reviewed pack / profile identities. Stored only as a digest. */
  readonly input?: JsonValue;
  readonly schema: z.ZodType<CheckpointPayload>;
  /** Read-only proof for additional artifacts, checked under the output lease. */
  canReuse?(context: StageContext, payload: CheckpointPayload): boolean | Promise<boolean>;
  run(context: StageContext): CheckpointPayload | Promise<CheckpointPayload>;
}

type StageIdentity = Omit<CheckpointMeta, "upstreamOutputDigest" | "payloadDigest">;

interface PreparedStage {
  stage: CheckpointStage;
  identity: StageIdentity;
}

const stageIdentitySchema = CheckpointMetaSchema.omit({ upstreamOutputDigest: true, payloadDigest: true });

function prepare(stages: readonly CheckpointStage[]): PreparedStage[] {
  if (stages.length < 1 || stages.length > 100
    || new Set(stages.map(({ id }) => id)).size !== stages.length
    || stages.some(({ id }) => !IdSchema.safeParse(id).success)) {
    throw new CheckpointError("INVALID_CHECKPOINT_CONFIG");
  }

  return stages.map((stage) => {
    try {
      const rawProvider = stage.provider === undefined ? null : providerSchema.parse(stage.provider);
      const provider = rawProvider === null ? null : {
        kind: rawProvider.kind,
        ...(rawProvider.model === undefined ? {} : { modelDigest: digestJson(rawProvider.model) }),
        ...(rawProvider.configDigest === undefined ? {} : { configDigest: rawProvider.configDigest }),
      };
      const identity = stageIdentitySchema.parse({
        schemaVersion: SCHEMA_VERSION,
        stage: stage.id,
        stageSchemaVersion: stage.schemaVersion,
        algorithmVersion: stage.algorithmVersion,
        promptVersion: stage.promptVersion ?? null,
        provider,
        inputDigest: digestJson(stage.input ?? null),
      });
      return { stage, identity };
    } catch {
      throw new CheckpointError("INVALID_CHECKPOINT_CONFIG");
    }
  });
}

function stageFiles(dir: string, id: string, index: number) {
  const base = join(dir, `${String(index).padStart(2, "0")}-${id}`);
  return { payload: `${base}.json`, meta: `${base}.meta.json` };
}

function stagePayload<T extends CheckpointPayload>(schema: z.ZodType<T>, data: unknown): T | undefined {
  try {
    const validated = schema.safeParse(data);
    if (validated.success && validated.data.schemaVersion === SCHEMA_VERSION) return validated.data;
  } catch {
    // An invalid or failed validator cannot establish a reusable checkpoint.
  }
  return undefined;
}

async function readCheckpoint<T extends CheckpointPayload>(
  files: ReturnType<typeof stageFiles>,
  schema: z.ZodType<T>,
  matches: (meta: CheckpointMeta) => boolean,
) {
  const metaBytes = await readArtifact(files.meta, 4096);
  if (!metaBytes) return undefined;
  const result = CheckpointMetaSchema.safeParse(parseArtifact(metaBytes));
  if (!result.success || !matches(result.data)) return undefined;

  const bytes = await readArtifact(files.payload);
  if (!bytes || sha256(bytes) !== result.data.payloadDigest) return undefined;
  const payload = stagePayload(schema, parseArtifact(bytes));
  if (!payload) return undefined;
  try {
    if (!bytes.equals(Buffer.from(canonicalJson(payload) + "\n"))) return undefined;
  } catch {
    return undefined;
  }
  return { payload, meta: result.data };
}

/** Read a committed stage for display. Resume also checks its input and upstream identities. */
export function readCommittedCheckpoint<T extends CheckpointPayload>(
  stagesDir: string, id: string, index: number, schema: z.ZodType<T>,
) {
  return readCheckpoint(stageFiles(stagesDir, id, index), schema, (meta) => meta.stage === id);
}

async function writeCheckpoint(
  prepared: PreparedStage,
  files: ReturnType<typeof stageFiles>,
  upstreamOutputDigest: string | null,
  context: StageContext,
) {
  const output = await prepared.stage.run(context);
  const payload = stagePayload(prepared.stage.schema, output);
  if (!payload) throw new CheckpointError("INVALID_STAGE_OUTPUT");

  let serialized: string;
  try {
    serialized = canonicalJson(payload) + "\n";
  } catch {
    throw new CheckpointError("INVALID_STAGE_OUTPUT");
  }
  if (Buffer.byteLength(serialized) > MAX_CHECKPOINT_BYTES) throw new CheckpointError("INVALID_STAGE_OUTPUT");
  const bytes = Buffer.from(serialized);
  const payloadDigest = sha256(bytes);
  const meta = { ...prepared.identity, upstreamOutputDigest, payloadDigest } satisfies CheckpointMeta;
  await writeArtifact(files.payload, bytes);
  await writeArtifact(files.meta, Buffer.from(canonicalJson(meta) + "\n"));
  return { payload, meta };
}

async function runLeasedStages(
  plan: readonly PreparedStage[],
  { out, stagesDir }: OutputPaths,
  published: boolean,
  onStage?: (id: string, completed: number, upstream: readonly CheckpointMeta[]) => Promise<void>,
  hasVault?: boolean,
) {
  const paths = plan.map(({ stage }, index) => stageFiles(stagesDir, stage.id, index));
  for (const { payload, meta } of paths) {
    await assertArtifact(payload);
    await assertArtifact(meta);
  }

  const outputs = new Map<string, CheckpointPayload>();
  const reused: string[] = [];
  const executed: string[] = [];
  const identities: CheckpointMeta[] = [];
  let upstreamOutputDigest: string | null = null;
  let previous: CheckpointPayload | null = null;
  let regenerating = false;

  for (const [index, prepared] of plan.entries()) {
    await onStage?.(prepared.stage.id, index, identities);
    const context = { out, previous, outputs, hasVault };
    const expected = canonicalJson({ ...prepared.identity, upstreamOutputDigest });
    let checkpoint = regenerating ? undefined : await readCheckpoint(paths[index], prepared.stage.schema,
      ({ payloadDigest: _digest, ...recorded }) => canonicalJson(recorded) === expected);
    if (checkpoint && prepared.stage.canReuse && !await prepared.stage.canReuse(context, checkpoint.payload)) {
      checkpoint = undefined;
    }
    if (checkpoint) {
      reused.push(prepared.stage.id);
    } else {
      if (published) throw new CheckpointError("PUBLISHED_OUTPUT");
      if (!regenerating) {
        // Invalidate commit markers back-to-front so an interrupted repair cannot
        // accidentally make an old suffix eligible, even if rerun bytes are equal.
        for (let i = paths.length - 1; i >= index; i--) await invalidateArtifact(paths[i].meta);
        regenerating = true;
      }
      checkpoint = await writeCheckpoint(prepared, paths[index], upstreamOutputDigest, context);
      executed.push(prepared.stage.id);
    }
    upstreamOutputDigest = checkpoint.meta.payloadDigest;
    identities.push(checkpoint.meta);
    previous = checkpoint.payload;
    outputs.set(prepared.stage.id, checkpoint.payload);
  }

  return { outputs, reused, executed, identities };
}

export async function runCheckpointStages(
  options: OutputOptions,
  stages: readonly CheckpointStage[],
): Promise<{ outputs: ReadonlyMap<string, CheckpointPayload>; reused: readonly string[]; executed: readonly string[] }> {
  const plan = prepare(stages);
  return withOutputLease(options, async (paths) => {
    if (await entry(join(paths.out, "bundle"))) throw new CheckpointError("PUBLISHED_OUTPUT");
    const { outputs, reused, executed } = await runLeasedStages(plan, paths, false, undefined, options.vault !== undefined);
    return { outputs, reused, executed };
  });
}

/** Caller holds the publication lease; never repair the prefix of a published book. */
export function runLeasedPublicationStages(
  paths: OutputPaths,
  stages: readonly CheckpointStage[],
  published: boolean,
  onStage?: (id: string, completed: number, upstream: readonly CheckpointMeta[]) => Promise<void>,
  hasVault?: boolean,
) {
  return runLeasedStages(prepare(stages), paths, published, onStage, hasVault);
}
