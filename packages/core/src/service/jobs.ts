import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { z } from "zod";
import {
  CreateJobRequestSchema, GenerationJobSchema, JobErrorCodeSchema, JobIdSchema, JobStageSchema,
} from "../domain/job.js";
import type { CreateJobRequest, CreatedJob, GenerationJob, TextbookContent } from "../domain/job.js";
import { DigestSchema, SCHEMA_VERSION } from "../domain/wire.js";
import { validateOutputPaths, withPublicationLease } from "../pipeline/output-lease.js";
import type { OutputPaths } from "../pipeline/output-lease.js";
import { readTextbookContent, runLeasedTextbookPipeline } from "../pipeline/publish.js";
import type { PublishPhase, TextbookPipelineOptions } from "../pipeline/publish.js";
import { entry, hasPrivateDirectory, parseArtifact, readArtifact, writeArtifact } from "../pipeline/stage-files.js";
import { ProviderFault } from "../providers/port.js";
import type { Provider } from "../providers/port.js";
import type { GenerateRequest } from "../domain/request.js";
import { selectFixtureVault, validateFixtureOutput } from "../vault/fixture-profile.js";

export interface JobQueue {
  enqueue(id: string, work: () => Promise<void>): void;
}

export function createSerialJobQueue(): JobQueue {
  let tail = Promise.resolve();
  return {
    enqueue(_id, work) {
      // A failed worker never stalls the following jobs.
      tail = tail.then(work).catch(() => {});
    },
  };
}

const processQueue = createSerialJobQueue();

export class JobServiceError extends Error {
  constructor(readonly code: "NOT_FOUND" | "NOT_READY" | "INVALID_JOB" | "INVALID_REQUEST") {
    super(code);
    this.name = "JobServiceError";
  }
}
export interface LocalJobService {
  createJob(request: CreateJobRequest): Promise<CreatedJob>;
  getJob(id: string): Promise<GenerationJob>;
  getTextbook(id: string): Promise<TextbookContent>;
}
export type LocalJobServiceOptions = ({ root: string } | { out: string }) & {
  readonly provider?: Provider;
  readonly queue?: JobQueue;
  readonly onPublishPhase?: (phase: PublishPhase) => void | Promise<void>;
};

const jobRecordSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  job: GenerationJobSchema,
  manifestDigest: DigestSchema.optional(),
});

type Running = Extract<GenerationJob, { status: "running" }>;
type JobError = Extract<GenerationJob, { status: "failed" }>["error"];

function safeJobError(cause: unknown): JobError {
  const parsed = JobErrorCodeSchema.safeParse(cause instanceof Error && "code" in cause ? cause.code : undefined);
  const code = parsed.success ? parsed.data : "JOB_FAILED";
  const retryable = code === "PROVIDER_ABORTED" || code === "PROVIDER_TIMEOUT"
    || code === "PROVIDER_TRANSPORT" || code === "OUTPUT_BUSY" || code === "OUTPUT_IO";
  return { code, retryable };
}

// The durable record is authoritative during normal operation. If writing
// status/releasing the lease fails after acceptance, keep a bounded process
// fallback so a polling client sees failure rather than a perpetual run.
// A restart may still show the last durable state; explicit resume rechecks
// the writer lease and never trusts this diagnostic as recovery authority.
const unrecordedFailures = new Map<string, JobError>();
const MAX_UNRECORDED_FAILURES = 128;

function rememberFailure(id: string, cause: unknown) {
  unrecordedFailures.set(id, safeJobError(cause));
  if (unrecordedFailures.size > MAX_UNRECORDED_FAILURES) {
    const oldest = unrecordedFailures.keys().next();
    if (!oldest.done) unrecordedFailures.delete(oldest.value);
  }
}

function observableJob(job: GenerationJob): GenerationJob {
  const error = unrecordedFailures.get(job.id);
  if (!error || job.status === "failed") return job;
  return {
    id: job.id, status: "failed", error,
    stage: job.stage ?? "request",
    progress: job.status === "done" ? (JobStageSchema.options.length - 1) / JobStageSchema.options.length : job.progress,
  };
}

function persist(path: string, job: GenerationJob, manifestDigest?: string) {
  return writeArtifact(path, Buffer.from(JSON.stringify({ schemaVersion: SCHEMA_VERSION, job, manifestDigest }) + "\n"));
}

async function executeJob(
  id: string,
  recordPath: string,
  paths: OutputPaths,
  work: TextbookPipelineOptions,
  provider?: Provider,
) {
  let current: Running = { id, status: "running", stage: "request", progress: 0 };
  await persist(recordPath, current);
  let manifestDigest: string;
  try {
    const result = await runLeasedTextbookPipeline(paths, work, provider, async (name, completed, total) => {
      const stage = JobStageSchema.parse(name);
      if (stage !== current.stage) {
        current = { ...current, stage, progress: completed / total };
        await persist(recordPath, current);
      }
    });
    manifestDigest = result.receipt.manifestDigest;
  } catch (cause) {
    await persist(recordPath, { ...current, status: "failed", error: safeJobError(cause) });
    return;
  }
  await persist(recordPath, { id, status: "done", stage: "publish", progress: 1 }, manifestDigest);
}

/** Fixed OUT for the CLI (including resume), or one generated OUT per job for app consumers. */
export function createJobService(options: LocalJobServiceOptions): LocalJobService {
  const queue = options.queue ?? processQueue;
  async function locate(id: string): Promise<string> {
    if (!JobIdSchema.safeParse(id).success) throw new JobServiceError("NOT_FOUND");
    if ("out" in options) return options.out;
    return join(await validateOutputPaths({ out: options.root }), id);
  }

  async function lookup(id: string) {
    // Validate the entire generated OUT chain too, including its last component.
    const out = await validateOutputPaths({ out: await locate(id) });
    const study = join(out, ".study");
    if (!await hasPrivateDirectory(study)) throw new JobServiceError("NOT_FOUND");
    const path = join(study, "job.json");
    const bytes = await readArtifact(path, 4096);
    if (!bytes) {
      if (await entry(path)) throw new JobServiceError("INVALID_JOB");
      throw new JobServiceError("NOT_FOUND");
    }
    const record = jobRecordSchema.safeParse(parseArtifact(bytes));
    if (!record.success || (record.data.job.status === "done") !== (record.data.manifestDigest !== undefined)) {
      throw new JobServiceError("INVALID_JOB");
    }
    if (record.data.job.id !== id) throw new JobServiceError("NOT_FOUND");
    return { out, ...record.data };
  }

  return {
    async createJob(request) {
      const parsed = CreateJobRequestSchema.safeParse(request);
      if (!parsed.success || (parsed.data.resume && !("out" in options))) throw new JobServiceError("INVALID_REQUEST");
      const { topic, sources, resume, shareProfile } = parsed.data;
      const vault = parsed.data.vault === undefined ? undefined : selectFixtureVault(parsed.data.vault);
      const kind = parsed.data.provider ?? "mock";
      if (kind !== "mock" && vault !== undefined && shareProfile !== true) {
        throw new ProviderFault("PROFILE_CONSENT_REQUIRED");
      }
      if (kind !== "mock" && !parsed.data.model) throw new JobServiceError("INVALID_REQUEST");
      const provider: GenerateRequest["provider"] = kind === "mock"
        ? { kind: "mock" }
        : { kind, model: parsed.data.model! };
      const id = randomUUID();
      const out = await validateFixtureOutput(await locate(id));
      const work = {
        topic, sources, vault, resume, out, shareProfile, provider, onPublishPhase: options.onPublishPhase,
      };

      return new Promise<CreatedJob>((accept, reject) => {
        let accepted = false;
        // Reserve the same output lease used by the pipeline before replacing
        // any status. Explicit resume can only replace the previous job after
        // proving that its writer released the lease or is gone.
        void withPublicationLease(work, async (paths) => {
          const path = join(paths.out, ".study", "job.json");
          await persist(path, { id, status: "queued", stage: null, progress: 0 });

          await new Promise<void>((finish, failed) => {
            queue.enqueue(id, () => executeJob(id, path, paths, work, options.provider).then(finish, failed));
            accepted = true;
            accept({ id, status: "queued" });
          });
        }).catch((cause) => {
          if (accepted) rememberFailure(id, cause);
          else reject(cause);
        });
      });
    },

    async getJob(id) {
      return observableJob((await lookup(id)).job);
    },

    async getTextbook(id) {
      const { out, job, manifestDigest } = await lookup(id);
      if (observableJob(job).status !== "done") throw new JobServiceError("NOT_READY");
      return readTextbookContent(out, manifestDigest);
    },
  };
}
