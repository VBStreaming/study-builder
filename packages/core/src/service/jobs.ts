import { randomUUID } from "node:crypto";
import { opendir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
import { CurriculumSchema } from "../domain/curriculum.js";
import {
  CreateJobRequestSchema, JobErrorCodeSchema, JobIdSchema, JobStageSchema, JobStateSchema,
} from "../domain/job.js";
import { LearnerProfileSchema } from "../domain/profile.js";
import type { CreateJobRequest, CreatedJob, GenerationJob, TextbookContent } from "../domain/job.js";
import type { LocalApiJobsSchema, LocalApiOutlineSchema } from "../domain/local-api.js";
import { LocalApiExerciseSubmissionSchema } from "../domain/local-api.js";
import { runPractice } from "../domain/practice.js";
import { DigestSchema, SCHEMA_VERSION } from "../domain/wire.js";
import { readCommittedCheckpoint } from "../pipeline/checkpoints.js";
import { digestJson } from "../pipeline/canonical-json.js";
import { prepareStudyInput } from "../pipeline/intake.js";
import { CheckpointError, readOwnedTopic, validateOutputPaths, withPublicationLease } from "../pipeline/output-lease.js";
import type { OutputPaths } from "../pipeline/output-lease.js";
import { readDraftLesson, readTextbookContent, readTextbookLesson, runLeasedTextbookPipeline } from "../pipeline/publish.js";
import type { PublishPhase, TextbookPipelineOptions } from "../pipeline/publish.js";
import { entry, hasPrivateDirectory, parseArtifact, readArtifact, writeArtifact } from "../pipeline/stage-files.js";
import { ProviderFault } from "../providers/port.js";
import type { Provider } from "../providers/port.js";
import type { GenerateRequest } from "../domain/request.js";
import { fixtureSelector, selectFixtureVault, validateFixtureOutput } from "../vault/fixture-profile.js";
import { JobServiceError, publicErrorMessage } from "./job-error.js";
import { readLearningProgress, readQuizAttempts, recordExerciseAction, recordQuizAttempt, recordStepRead } from "./progress.js";
import type { ExerciseAction } from "./progress.js";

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
  approvePublish(id: string): Promise<{ approved: true }>;
  getTextbook(id: string): Promise<TextbookContent>;
  getLesson(id: string): ReturnType<typeof readTextbookLesson>;
  getDraft(id: string): ReturnType<typeof readTextbookLesson>;
  getProgress(id: string): ReturnType<typeof readLearningProgress>;
  markStepRead(id: string, stepId: string): ReturnType<typeof recordStepRead>;
  submitExercise(id: string, exerciseId: string, action: ExerciseAction, submission?: unknown): Promise<ReturnType<typeof runPractice>>;
  getQuizAttempts(id: string): ReturnType<typeof readQuizAttempts>;
  submitQuizAnswers(id: string, quizId: string, input: unknown): ReturnType<typeof recordQuizAttempt>;
}
export interface ConfiguredJobProvider {
  readonly kind: "codex" | "http";
  readonly model: string;
  readonly adapter: Provider;
}
export type LocalJobServiceOptions = (
  | { root: string; liveProvider?: ConfiguredJobProvider }
  // CLI generate keeps its existing pipeline diagnostic when a live adapter was not injected.
  | { out: string; liveProvider?: Omit<ConfiguredJobProvider, "adapter"> & { readonly adapter?: Provider } }
) & {
  readonly provider?: Provider;
  readonly queue?: JobQueue;
  readonly onPublishPhase?: (phase: PublishPhase) => void | Promise<void>;
};

const creationSchema = z.strictObject({
  createdAt: z.iso.datetime(),
  request: CreateJobRequestSchema.omit({ resume: true }).extend({
    requireOutlineApproval: z.boolean().default(false),
    requirePublishApproval: z.boolean().default(false),
  }),
});
const jobRecordSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  job: JobStateSchema,
  manifestDigest: DigestSchema.optional(),
  attemptId: JobIdSchema.optional(),
  creation: creationSchema.optional(), // Older jobs have only status and an optional manifest digest.
  approvals: z.strictObject({ outline: DigestSchema.optional(), publish: DigestSchema.optional() }).optional(),
  pendingDigest: DigestSchema.optional(),
});
type JobRecord = z.infer<typeof jobRecordSchema>;
type Creation = z.infer<typeof creationSchema>;
type JobRun = { creation: Creation; attemptId: string; approvals?: JobRecord["approvals"] };
type JobState = z.infer<typeof JobStateSchema>;
type Running = Extract<JobState, { status: "running" }>;
type JobError = Extract<JobState, { status: "failed" }>["error"];
type Gate = "outline" | "publish";
type Continuation = { retryOf: string } | { gate: Gate; digest: string };

const paused = Symbol("job paused at a committed checkpoint");

function outlineMarker(study: string, id: string, digest: string) {
  return join(study, `outline-${id}-${digest}.approved`);
}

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

function observableJob({ job, attemptId }: JobRecord): JobState {
  const error = unrecordedFailures.get(attemptId ?? job.id);
  if (!error || job.status === "failed") return job;
  return {
    id: job.id, status: "failed", error,
    stage: job.stage ?? "request",
    progress: job.status === "done" ? (JobStageSchema.options.length - 1) / JobStageSchema.options.length : job.progress,
  };
}

function canRetry(record: JobRecord) {
  const job = observableJob(record);
  return job.status === "failed" && job.error.retryable;
}

function writeRecord(path: string, record: JobRecord) {
  return writeArtifact(path, Buffer.from(JSON.stringify(record) + "\n"));
}

function persist(path: string, run: JobRun, job: JobState, commit: Pick<JobRecord, "manifestDigest" | "pendingDigest"> = {}) {
  return writeRecord(path, { schemaVersion: SCHEMA_VERSION, ...run, job, ...commit });
}

async function executeJob(
  id: string,
  recordPath: string,
  run: JobRun,
  paths: OutputPaths,
  work: TextbookPipelineOptions,
  provider: Provider | undefined,
  current: Running,
) {
  await persist(recordPath, run, current);
  let manifestDigest: string;
  try {
    const result = await runLeasedTextbookPipeline(paths, work, provider, async (name, completed, total, upstream) => {
      const stage = JobStageSchema.parse(name);
      const progress = completed / total;
      if (stage === "drafts" && run.creation.request.requireOutlineApproval) {
        const digest = upstream.at(-1)!.payloadDigest;
        if (run.approvals?.outline !== digest) {
          const marker = outlineMarker(join(paths.out, ".study"), id, digest);
          if (await readArtifact(marker, 0) === undefined) {
            await persist(recordPath, run, { id, status: "awaiting_outline_approval", stage: "curriculum", progress }, { pendingDigest: digest });
            // The learner can approve the committed curriculum before the pause
            // is visible. Recheck after the pause is durable to avoid a lost wakeup.
            if (await readArtifact(marker, 0) === undefined) throw paused;
          }
          run.approvals = { ...run.approvals, outline: digest };
          current = { id, status: "running", stage, progress };
          await persist(recordPath, run, current);
        }
      }
      if (stage === "publish" && run.creation.request.requirePublishApproval) {
        const digest = digestJson([...upstream]);
        if (run.approvals?.publish !== digest) {
          await persist(recordPath, run, { id, status: "awaiting_publish_approval", stage: "assessments", progress }, { pendingDigest: digest });
          throw paused;
        }
      }
      if (stage !== current.stage && progress >= current.progress) {
        current = { ...current, stage, progress };
        await persist(recordPath, run, current);
      }
    });
    manifestDigest = result.receipt.manifestDigest;
  } catch (cause) {
    if (cause === paused) return;
    await persist(recordPath, run, { ...current, status: "failed", error: safeJobError(cause) });
    return;
  }
  await persist(recordPath, run, { id, status: "done", stage: "publish", progress: 1 }, { manifestDigest });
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
    const awaiting = record.data.job.status === "awaiting_outline_approval" || record.data.job.status === "awaiting_publish_approval";
    if (awaiting !== (record.data.pendingDigest !== undefined) || (awaiting && !record.data.creation)) {
      throw new JobServiceError("INVALID_JOB");
    }
    if (expectedId !== undefined && record.data.job.id !== expectedId) throw new JobServiceError("NOT_FOUND");
    return { out, study, ...record.data };
  }
  async function lookup(id: string) {
    return readRecord(await locate(id), id);
  }

  async function publicJob(record: Awaited<ReturnType<typeof readRecord>>): Promise<GenerationJob> {
    const job = observableJob(record);
    let metadata;
    if (record.creation) {
      const { topic, level, vault } = record.creation.request;
      metadata = { topic, ...(level === undefined ? {} : { level }), usesVault: vault !== undefined, createdAt: record.creation.createdAt };
    } else {
      const topic = await readOwnedTopic(record.out);
      const owner = await entry(join(record.study, "owner.json"));
      if (!owner) throw new JobServiceError("INVALID_JOB");
      const stages = join(record.study, "stages");
      const profile = await hasPrivateDirectory(stages)
        ? (await readCommittedCheckpoint(stages, "profile", JobStageSchema.options.indexOf("profile"), LearnerProfileSchema))?.payload
        : undefined;
      const usesVault = Boolean(profile?.context || profile?.knowledge.some(({ mastery }) => mastery.evidence.length > 0));
      metadata = { topic, usesVault, createdAt: owner.mtime.toISOString() };
    }
    if (job.status === "failed") {
      return { ...job, ...metadata, error: { ...job.error, message: publicErrorMessage(job.error.code) } };
    }
    return { ...job, ...metadata };
  }

  async function schedule(id: string, creation: Creation, resume: boolean, continuation?: Continuation) {
    const { topic, sources, shareProfile, model } = creation.request;
    const vault = creation.request.vault === undefined ? undefined : selectFixtureVault(creation.request.vault);
    const kind = creation.request.provider ?? "mock";
    let adapter = options.provider;
    let provider: GenerateRequest["provider"] = { kind: "mock" };
    if (kind === "mock") {
      if (model !== undefined) throw new JobServiceError("INVALID_REQUEST");
    } else {
      // Recheck the startup selection on every handoff, including retries after a restart.
      const live = options.liveProvider;
      if (kind !== live?.kind || model !== live.model) throw new JobServiceError("INVALID_REQUEST");
      adapter = live.adapter;
      if (vault !== undefined && shareProfile !== true) throw new ProviderFault("PROFILE_CONSENT_REQUIRED");
      if (!model) throw new JobServiceError("INVALID_REQUEST");
      provider = { kind, model };
    }
    const out = await validateFixtureOutput(await locate(id));
    if (!continuation) await prepareStudyInput({ topic, sources, provider });
    const work = {
      topic, sources, vault, resume, out, shareProfile, provider, onPublishPhase: options.onPublishPhase,
    };
    const run: JobRun = { creation, attemptId: continuation ? randomUUID() : id };
    return new Promise<void>((accept, reject) => {
      let accepted = false;
      // Check the retry precondition under the same writer lease that protects
      // status updates and checkpoint reuse, including across service instances.
      void withPublicationLease(work, async (paths) => {
        const path = join(paths.out, ".study", "job.json");
        const previous = continuation && await readRecord(paths.out, id);
        let current: Running = { id, status: "running", stage: "request", progress: 0 };
        let initial: JobState = { id, status: "queued", stage: null, progress: 0 };
        if (continuation && previous) {
          run.approvals = previous.approvals;
          if ("gate" in continuation) {
            const { gate, digest } = continuation;
            if (previous.approvals?.[gate] === digest) {
              accept();
              return;
            }
            const job = observableJob(previous);
            if (job.status !== `awaiting_${gate}_approval` || previous.pendingDigest !== digest) {
              throw new JobServiceError("NOT_READY");
            }
            run.approvals = { ...run.approvals, [gate]: digest };
            current = { id, status: "running", stage: gate === "outline" ? "drafts" : "publish", progress: job.progress };
            initial = current;
          } else if (!canRetry(previous) || (previous.attemptId ?? id) !== continuation.retryOf) {
            throw new JobServiceError("NOT_RETRYABLE");
          }
        }
        await persist(path, run, initial);
        await new Promise<void>((finish, failed) => {
          queue.enqueue(id, () => executeJob(id, path, run, paths, work, adapter, current).then(finish, failed));
          accepted = true;
          accept();
        }).catch(async (cause: unknown) => {
          // Restore the original decision point when a handoff is refused.
          if (!accepted) {
            if (previous) {
              const { out: _out, study: _study, ...snapshot } = previous;
              await writeRecord(path, snapshot);
            } else {
              await persist(path, run, { ...current, status: "failed", error: safeJobError(cause) });
            }
          }
          throw cause;
        });
      }).catch((cause) => {
        if (accepted) rememberFailure(run.attemptId, cause);
        else reject(cause);
      });
    });
  }

  async function approveGate(id: string, gate: Gate, digest: string) {
    for (let attempt = 0; ; attempt++) {
      const record = await lookup(id);
      if (record.approvals?.[gate] === digest) return;
      if (observableJob(record).status !== `awaiting_${gate}_approval` || record.pendingDigest !== digest || !record.creation) {
        throw new JobServiceError("NOT_READY");
      }
      try {
        return await schedule(id, record.creation, true, { gate, digest });
      } catch (cause) {
        // Polls can see a committed pause just before its writer releases the lease.
        // A competing approval can also be between acquisition and its durable decision.
        if (!(cause instanceof CheckpointError && cause.code === "OUTPUT_BUSY") || attempt >= 50) throw cause;
        await delay(10);
      }
    }
  }

  async function publishedRecord(id: string) {
    const record = await lookup(id);
    if (observableJob(record).status !== "done") throw new JobServiceError("NOT_READY");
    return record;
  }

  async function verifiedBook(id: string) {
    const record = await publishedRecord(id);
    return { out: record.out, book: await readTextbookContent(record.out, record.manifestDigest) };
  }

  async function outline(id: string) {
    const record = await lookup(id);
    const { out, study, job } = record;
    const index = JobStageSchema.options.indexOf("curriculum");
    // A CLI resume can start a different job in the same fixed OUT. Its old
    // curriculum is eligible only after this job has validated that checkpoint.
    if ("out" in options && job.status !== "awaiting_outline_approval"
        && (job.stage === null || JobStageSchema.options.indexOf(job.stage) <= index)) {
      throw new JobServiceError("NOT_READY");
    }
    const dir = join(study, "stages");
    if (!await hasPrivateDirectory(dir)) throw new JobServiceError("NOT_READY");
    const checkpoint = await readCommittedCheckpoint(dir, "curriculum", index, CurriculumSchema);
    if (!checkpoint) throw new JobServiceError("NOT_READY");
    const approval = outlineMarker(study, id, checkpoint.meta.payloadDigest);
    return { out, curriculum: checkpoint.payload, approval, record, digest: checkpoint.meta.payloadDigest };
  }

  return {
    async createJob(request) {
      const parsed = CreateJobRequestSchema.safeParse(request);
      if (!parsed.success || (parsed.data.resume && !("out" in options))) throw new JobServiceError("INVALID_REQUEST");
      const { resume, sources, vault, ...rest } = parsed.data;
      // Resolve explicit selectors once, so retries use the same inputs even from another working directory.
      if (vault !== undefined) selectFixtureVault(vault);
      const model = rest.model ?? (options.liveProvider && rest.provider === options.liveProvider.kind
        ? options.liveProvider.model : undefined);
      const creation = creationSchema.safeParse({
        createdAt: new Date().toISOString(),
        request: { ...rest, model, sources: sources === undefined ? undefined : resolve(sources), vault: vault === undefined ? undefined : fixtureSelector },
      });
      if (!creation.success) throw new JobServiceError("INVALID_REQUEST");
      const id = randomUUID();
      await schedule(id, creation.data, resume === true);
      return { id, status: "queued" };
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
        jobs.push(await publicJob(record));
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
      if (!canRetry(record) || !record.creation) throw new JobServiceError("NOT_RETRYABLE");
      await schedule(id, record.creation, true, { retryOf: record.attemptId ?? id });
      return { id, status: "queued" };
    },

    async getJob(id) {
      return publicJob(await lookup(id));
    },

    async getTextbook(id) {
      return (await verifiedBook(id)).book;
    },

    async getLesson(id) {
      const { out, manifestDigest, creation } = await publishedRecord(id);
      return readTextbookLesson(out, manifestDigest, creation?.request.sources);
    },

    async getDraft(id) {
      const record = await lookup(id);
      const { status } = observableJob(record);
      if (status === "done") return readTextbookLesson(record.out, record.manifestDigest, record.creation?.request.sources);
      if (status !== "awaiting_publish_approval" || !record.pendingDigest) throw new JobServiceError("NOT_READY");
      const draft = await readDraftLesson(join(record.study, "stages"), record.pendingDigest, record.creation?.request.sources);
      if (!draft) throw new JobServiceError("NOT_READY");
      return draft;
    },

    async getOutline(id) {
      const { curriculum, approval, record, digest } = await outline(id);
      const approved = record.approvals?.outline === digest || (await readArtifact(approval, 0)) !== undefined;
      return { curriculum, approved };
    },

    async approveOutline(id) {
      const { out, curriculum, approval, record, digest } = await outline(id);
      if (observableJob(record).status === "awaiting_outline_approval" && record.pendingDigest === digest) {
        await approveGate(id, "outline", digest);
      } else if (record.approvals?.outline !== digest) {
        await validateFixtureOutput(out);
        await writeArtifact(approval, Buffer.alloc(0));
        if (record.creation?.request.requireOutlineApproval) {
          const latest = await lookup(id);
          if (observableJob(latest).status === "awaiting_outline_approval" && latest.pendingDigest === digest) {
            await approveGate(id, "outline", digest);
          }
        }
      }
      return { curriculum, approved: true };
    },

    async approvePublish(id) {
      const record = await lookup(id);
      if (observableJob(record).status === "awaiting_publish_approval" && record.pendingDigest) {
        await approveGate(id, "publish", record.pendingDigest);
      } else if (!record.approvals?.publish) {
        throw new JobServiceError("NOT_READY");
      }
      return { approved: true };
    },

    async getProgress(id) {
      const { out, book } = await verifiedBook(id);
      return readLearningProgress(out, id, book);
    },

    async markStepRead(id, stepId) {
      const { out, book } = await verifiedBook(id);
      await validateFixtureOutput(out);
      return recordStepRead(out, id, book, stepId);
    },

    async submitExercise(id, exerciseId, action, submission) {
      if (submission !== undefined && !LocalApiExerciseSubmissionSchema.safeParse(submission).success) {
        throw new JobServiceError("INVALID_REQUEST");
      }
      const { out, book } = await verifiedBook(id);
      const exercise = book.exercises.find(({ id }) => id === exerciseId);
      if (!exercise) throw new JobServiceError("EXERCISE_NOT_FOUND");
      const result = runPractice(exercise, submission);
      await validateFixtureOutput(out);
      await recordExerciseAction(out, id, exerciseId, action);
      return result;
    },

    async getQuizAttempts(id) {
      const { out, book } = await verifiedBook(id);
      return readQuizAttempts(out, id, book);
    },

    async submitQuizAnswers(id, quizId, input) {
      const { out, book } = await verifiedBook(id);
      await validateFixtureOutput(out);
      return recordQuizAttempt(out, id, book, quizId, input);
    },
  };
}
