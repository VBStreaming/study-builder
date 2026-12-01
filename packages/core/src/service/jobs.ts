import { randomUUID } from "node:crypto";
import { opendir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { z } from "zod";
import { CurriculumSchema } from "../domain/curriculum.js";
import {
  CreateJobRequestSchema, GenerationJobSchema, JobErrorCodeSchema, JobIdSchema, JobStageSchema,
} from "../domain/job.js";
import type { CreateJobRequest, CreatedJob, GenerationJob, TextbookContent } from "../domain/job.js";
import type { LocalApiJobsSchema, LocalApiOutlineSchema } from "../domain/local-api.js";
import { DigestSchema, SCHEMA_VERSION } from "../domain/wire.js";
import { readCommittedCheckpoint } from "../pipeline/checkpoints.js";
import { CheckpointError, readOwnedTopic, validateOutputPaths, withPublicationLease } from "../pipeline/output-lease.js";
import type { OutputPaths } from "../pipeline/output-lease.js";
import { readTextbookContent, runLeasedTextbookPipeline } from "../pipeline/publish.js";
import type { PublishPhase, TextbookPipelineOptions } from "../pipeline/publish.js";
import { entry, hasPrivateDirectory, parseArtifact, readArtifact, writeArtifact } from "../pipeline/stage-files.js";
import { ProviderFault } from "../providers/port.js";
import type { Provider } from "../providers/port.js";
import type { GenerateRequest } from "../domain/request.js";
import { fixtureSelector, selectFixtureVault, validateFixtureOutput } from "../vault/fixture-profile.js";
import { JobServiceError } from "./job-error.js";
import { readLearningProgress, recordQuizAttempt } from "./progress.js";

export { JobServiceError } from "./job-error.js";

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

export interface LocalJobService {
  createJob(request: CreateJobRequest): Promise<CreatedJob>;
  listJobs(): Promise<z.infer<typeof LocalApiJobsSchema>>;
  retryJob(id: string): Promise<CreatedJob>;
  getJob(id: string): Promise<GenerationJob>;
  getOutline(id: string): Promise<z.infer<typeof LocalApiOutlineSchema>>;
  approveOutline(id: string): Promise<z.infer<typeof LocalApiOutlineSchema>>;
  getTextbook(id: string): Promise<TextbookContent>;
  getProgress(id: string): ReturnType<typeof readLearningProgress>;
  submitQuizAnswers(id: string, quizId: string, input: unknown): ReturnType<typeof recordQuizAttempt>;
}
export type LocalJobServiceOptions = ({ root: string } | { out: string }) & {
  readonly provider?: Provider;
  readonly queue?: JobQueue;
  readonly onPublishPhase?: (phase: PublishPhase) => void | Promise<void>;
};

const creationSchema = z.strictObject({
  createdAt: z.iso.datetime(),
  request: CreateJobRequestSchema.omit({ resume: true }),
});
const jobRecordSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  job: GenerationJobSchema,
  manifestDigest: DigestSchema.optional(),
  attemptId: JobIdSchema.optional(),
  creation: creationSchema.optional(), // Older jobs have only status and an optional manifest digest.
});
type JobRecord = z.infer<typeof jobRecordSchema>;
type Creation = z.infer<typeof creationSchema>;
type JobRun = { creation: Creation; attemptId: string };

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

function rememberFailure(attemptId: string, cause: unknown) {
  unrecordedFailures.set(attemptId, safeJobError(cause));
  if (unrecordedFailures.size > MAX_UNRECORDED_FAILURES) {
    const oldest = unrecordedFailures.keys().next();
    if (!oldest.done) unrecordedFailures.delete(oldest.value);
  }
}

function observableJob({ job, attemptId }: JobRecord): GenerationJob {
  const error = unrecordedFailures.get(attemptId ?? job.id);
  if (!error || job.status === "failed") return job;
  return {
    id: job.id, status: "failed", error,
    stage: job.stage ?? "request",
    progress: job.status === "done" ? (JobStageSchema.options.length - 1) / JobStageSchema.options.length : job.progress,
  };
}

function persist(path: string, run: JobRun, job: GenerationJob, manifestDigest?: string) {
  const record: JobRecord = { schemaVersion: SCHEMA_VERSION, ...run, job, manifestDigest };
  return writeArtifact(path, Buffer.from(JSON.stringify(record) + "\n"));
}

async function executeJob(
  id: string,
  recordPath: string,
  run: JobRun,
  paths: OutputPaths,
  work: TextbookPipelineOptions,
  provider?: Provider,
) {
  let current: Running = { id, status: "running", stage: "request", progress: 0 };
  await persist(recordPath, run, current);
  let manifestDigest: string;
  try {
    const result = await runLeasedTextbookPipeline(paths, work, provider, async (name, completed, total) => {
      const stage = JobStageSchema.parse(name);
      if (stage !== current.stage) {
        current = { ...current, stage, progress: completed / total };
        await persist(recordPath, run, current);
      }
    });
    manifestDigest = result.receipt.manifestDigest;
  } catch (cause) {
    await persist(recordPath, run, { ...current, status: "failed", error: safeJobError(cause) });
    return;
  }
  await persist(recordPath, run, { id, status: "done", stage: "publish", progress: 1 }, manifestDigest);
}

/** Fixed OUT for the CLI (including resume), or one generated OUT per job for app consumers. */
export function createJobService(options: LocalJobServiceOptions): LocalJobService {
  const queue = options.queue ?? processQueue;
  async function locate(id: string): Promise<string> {
    if (!JobIdSchema.safeParse(id).success) throw new JobServiceError("NOT_FOUND");
    if ("out" in options) return options.out;
    return join(await validateOutputPaths({ out: options.root }), id);
  }

  async function readRecord(directory: string, expectedId?: string) {
    const out = await validateOutputPaths({ out: directory });
    const study = join(out, ".study");
    if (!await hasPrivateDirectory(study)) throw new JobServiceError("NOT_FOUND");
    const path = join(study, "job.json");
    const bytes = await readArtifact(path, 64 * 1024);
    if (!bytes) {
      if (await entry(path)) throw new JobServiceError("INVALID_JOB");
      throw new JobServiceError("NOT_FOUND");
    }
    const record = jobRecordSchema.safeParse(parseArtifact(bytes));
    if (!record.success || (record.data.job.status === "done") !== (record.data.manifestDigest !== undefined)) {
      throw new JobServiceError("INVALID_JOB");
    }
    if (expectedId !== undefined && record.data.job.id !== expectedId) throw new JobServiceError("NOT_FOUND");
    return { out, study, ...record.data };
  }
  async function lookup(id: string) {
    return readRecord(await locate(id), id);
  }

  async function schedule(id: string, creation: Creation, resume: boolean, retryOf?: string) {
    const { topic, sources, shareProfile, model } = creation.request;
    const vault = creation.request.vault === undefined ? undefined : selectFixtureVault(creation.request.vault);
    const kind = creation.request.provider ?? "mock";
    if (kind !== "mock" && vault !== undefined && shareProfile !== true) {
      throw new ProviderFault("PROFILE_CONSENT_REQUIRED");
    }
    if (kind !== "mock" && !model) throw new JobServiceError("INVALID_REQUEST");
    const provider: GenerateRequest["provider"] = kind === "mock" ? { kind } : { kind, model: model! };
    const out = await validateFixtureOutput(await locate(id));
    const work = {
      topic, sources, vault, resume, out, shareProfile, provider, onPublishPhase: options.onPublishPhase,
    };
    const run = { creation, attemptId: retryOf ? randomUUID() : id };
    return new Promise<CreatedJob>((accept, reject) => {
      let accepted = false;
      // Check the retry precondition under the same writer lease that protects
      // status updates and checkpoint reuse, including across service instances.
      void withPublicationLease(work, async (paths) => {
        if (retryOf) {
          const previous = await readRecord(paths.out, id);
          if (observableJob(previous).status !== "failed" || (previous.attemptId ?? id) !== retryOf) {
            throw new JobServiceError("NOT_RETRYABLE");
          }
        }
        const path = join(paths.out, ".study", "job.json");
        await persist(path, run, { id, status: "queued", stage: null, progress: 0 });
        await new Promise<void>((finish, failed) => {
          queue.enqueue(id, () => executeJob(id, path, run, paths, work, options.provider).then(finish, failed));
          accepted = true;
          accept({ id, status: "queued" });
        }).catch(async (cause: unknown) => {
          // A queue that refuses the handoff has no worker to advance the queued record.
          if (!accepted) {
            await persist(path, run, { id, status: "failed", stage: "request", progress: 0, error: safeJobError(cause) });
          }
          throw cause;
        });
      }).catch((cause) => {
        if (accepted) rememberFailure(run.attemptId, cause);
        else reject(cause);
      });
    });
  }

  async function verifiedBook(id: string) {
    const record = await lookup(id);
    if (observableJob(record).status !== "done") throw new JobServiceError("NOT_READY");
    return { out: record.out, book: await readTextbookContent(record.out, record.manifestDigest) };
  }

  async function outline(id: string) {
    const { out, study, job } = await lookup(id);
    const index = JobStageSchema.options.indexOf("curriculum");
    // A CLI resume can start a different job in the same fixed OUT. Its old
    // curriculum is eligible only after this job has validated that checkpoint.
    if ("out" in options && (job.stage === null || JobStageSchema.options.indexOf(job.stage) <= index)) {
      throw new JobServiceError("NOT_READY");
    }
    const dir = join(study, "stages");
    if (!await hasPrivateDirectory(dir)) throw new JobServiceError("NOT_READY");
    const checkpoint = await readCommittedCheckpoint(dir, "curriculum", index, CurriculumSchema);
    if (!checkpoint) throw new JobServiceError("NOT_READY");
    const approval = join(study, `outline-${id}-${checkpoint.meta.payloadDigest}.approved`);
    return { out, curriculum: checkpoint.payload, approval };
  }

  return {
    async createJob(request) {
      const parsed = CreateJobRequestSchema.safeParse(request);
      if (!parsed.success || (parsed.data.resume && !("out" in options))) throw new JobServiceError("INVALID_REQUEST");
      const { resume, sources, vault, ...rest } = parsed.data;
      // Resolve explicit selectors once, so retries use the same inputs even from another working directory.
      if (vault !== undefined) selectFixtureVault(vault);
      const creation = creationSchema.safeParse({
        createdAt: new Date().toISOString(),
        request: { ...rest, sources: sources === undefined ? undefined : resolve(sources), vault: vault === undefined ? undefined : fixtureSelector },
      });
      if (!creation.success) throw new JobServiceError("INVALID_REQUEST");
      return schedule(randomUUID(), creation.data, resume === true);
    },

    async listJobs() {
      const jobs: z.infer<typeof LocalApiJobsSchema>["jobs"] = [];
      async function add(directory: string, expectedId?: string) {
        let record;
        try {
          record = await readRecord(directory, expectedId);
        } catch (error) {
          // An output directory may have been reserved just before its queued record was published.
          if (error instanceof JobServiceError && error.code === "NOT_FOUND") return;
          throw error;
        }
        const { id, status } = observableJob(record);
        if (record.creation) {
          jobs.push({ id, status, createdAt: record.creation.createdAt, topic: record.creation.request.topic });
        } else {
          const topic = await readOwnedTopic(record.out);
          const owner = await entry(join(record.study, "owner.json"));
          if (!owner) throw new JobServiceError("INVALID_JOB");
          jobs.push({ id, status, createdAt: owner.mtime.toISOString(), topic });
        }
      }
      if ("out" in options) {
        await add(options.out);
      } else {
        const root = await validateOutputPaths({ out: options.root });
        if (!await entry(root)) return { jobs };
        const dir = await opendir(root).catch(() => { throw new CheckpointError("OUTPUT_IO"); });
        for await (const item of dir) {
          if (item.isDirectory() && JobIdSchema.safeParse(item.name).success) await add(join(root, item.name), item.name);
        }
      }
      jobs.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
      return { jobs };
    },

    async retryJob(id) {
      const record = await lookup(id);
      if (observableJob(record).status !== "failed" || !record.creation) throw new JobServiceError("NOT_RETRYABLE");
      return schedule(id, record.creation, true, record.attemptId ?? id);
    },

    async getJob(id) {
      return observableJob(await lookup(id));
    },

    async getTextbook(id) {
      return (await verifiedBook(id)).book;
    },

    async getOutline(id) {
      const { curriculum, approval } = await outline(id);
      return { curriculum, approved: (await readArtifact(approval, 0)) !== undefined };
    },

    async approveOutline(id) {
      const { out, curriculum, approval } = await outline(id);
      await validateFixtureOutput(out);
      await writeArtifact(approval, Buffer.alloc(0));
      return { curriculum, approved: true };
    },

    async getProgress(id) {
      const { out, book } = await verifiedBook(id);
      return readLearningProgress(out, id, book);
    },

    async submitQuizAnswers(id, quizId, input) {
      const { out, book } = await verifiedBook(id);
      await validateFixtureOutput(out);
      return recordQuizAttempt(out, id, book, quizId, input);
    },
  };
}
