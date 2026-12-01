import { chmod, lstat, mkdtemp, mkdir, readFile, rename, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AssessmentProposalSchema, createJobService, createMockProvider, fixtureSelector, fixtureVaultPath, GenerationJobSchema,
  runTextbookPipeline, SourcePackSchema, TextbookContentSchema,
} from "@study-builder/core";
import type { GenerationJob, LocalJobService, Provider } from "@study-builder/core";

let root: string;
beforeEach(async () => { root = await mkdtemp(join(tmpdir(), "study-jobs-")); });
afterEach(async () => { await rm(root, { force: true, recursive: true }); });

function latch() {
  let arrive!: () => void;
  let release!: () => void;

  const arrived = new Promise<void>((resolve) => { arrive = resolve; });
  const released = new Promise<void>((resolve) => { release = resolve; });
  return { arrive, arrived, release, released };
}

function waitForJob(service: LocalJobService, id: string, status: GenerationJob["status"]) {
  return vi.waitFor(async () => {
    const job = await service.getJob(id);
    expect(job.status).toBe(status);
    return GenerationJobSchema.parse(job);
  }, { interval: 10, timeout: 5_000 });
}

describe("local generation jobs", () => {
  it("refuses unsupported vault selectors before claiming OUT and protects the fixture even without a vault", async () => {
    const out = join(root, "unclaimed");
    const provider = { generate: vi.fn(createMockProvider().generate) };
    const service = createJobService({ out, provider });
    await expect(service.createJob({ topic: "msa", vault: join(root, "nonexistent-vault") }))
      .rejects.toMatchObject({ code: "VAULT_NOT_ALLOWED" });
    await expect(lstat(out)).rejects.toMatchObject({ code: "ENOENT" });
    await expect(createJobService({ out: join(fixtureVaultPath, "would-write"), provider }).createJob({ topic: "msa" }))
      .rejects.toMatchObject({ code: "VAULT_OUTPUT_OVERLAP" });
    expect(provider.generate).not.toHaveBeenCalled();
  });

  it("persists queued status before FIFO execution and survives a failed worker", async () => {
    const mock = createMockProvider();
    const first = latch();
    const second = latch();
    const third = latch();
    const gates = [first, second, third];
    let outlines = 0;
    const provider: Provider = { async generate(request, signal) {
      if (request.stage === "outline") {
        const index = outlines++;
        const gate = gates[index];
        gate.arrive();
        await gate.released;
        if (index === 1) throw new Error("synthetic-provider-diagnostic-canary");
      }
      return mock.generate(request, signal);
    } };
    const service = createJobService({ root, provider });
    try {
      const a = await service.createJob({ topic: "MSA" });
      await first.arrived;
      const b = await service.createJob({ topic: "MSA" });
      const c = await service.createJob({ topic: "msa", level: "advanced" });
      const reopened = createJobService({ root });

      expect(a.status).toBe("queued");
      expect(await reopened.getJob(a.id)).toMatchObject({ status: "running", stage: "curriculum", progress: 2 / 7 });
      expect(await reopened.getJob(b.id)).toMatchObject({ id: b.id, status: "queued", stage: null, progress: 0, topic: "MSA", usesVault: false });
      expect(await reopened.getJob(c.id)).toMatchObject({ id: c.id, status: "queued", stage: null, progress: 0, level: "advanced" });
      expect(outlines).toBe(1);
      await expect(reopened.getTextbook(a.id)).rejects.toMatchObject({ code: "NOT_READY" });
      await expect(reopened.getTextbook(b.id)).rejects.toMatchObject({ code: "NOT_READY" });

      first.release();
      await second.arrived;
      expect(await reopened.getJob(a.id)).toMatchObject({ id: a.id, status: "done", stage: "publish", progress: 1 });
      expect(await reopened.getJob(b.id)).toMatchObject({ status: "running", stage: "curriculum" });
      expect(await reopened.getJob(c.id)).toMatchObject({ status: "queued" });
      const textbook = TextbookContentSchema.parse(await reopened.getTextbook(a.id));
      expect(textbook.manifest.topic).toBe("msa");
      expect(textbook.chapters.map(({ id }) => id)).toEqual(textbook.manifest.chapters.map(({ id }) => id));
      expect(textbook.quizzes.map(({ chapterId }) => chapterId)).toEqual(textbook.chapters.map(({ id }) => id));
      expect(textbook.exercises.map(({ chapterId }) => chapterId)).toEqual(textbook.chapters.map(({ id }) => id));
      expect(textbook.chapters[0].markdown).toMatch(/^# /);

      second.release();
      await third.arrived;
      expect(await reopened.getJob(b.id)).toMatchObject({
        status: "failed", stage: "curriculum", error: { code: "PROVIDER_TRANSPORT", retryable: true },
      });
      await expect(reopened.getTextbook(b.id)).rejects.toMatchObject({ code: "NOT_READY" });
      const failedRecord = await readFile(join(root, b.id, ".study/job.json"), "utf8");
      expect(failedRecord).not.toContain("synthetic-provider-diagnostic-canary");
      expect(await reopened.getJob(c.id)).toMatchObject({ status: "running" });
      third.release();
      await waitForJob(reopened, c.id, "done");
    } finally {
      for (const gate of gates) gate.release();
    }
  });

  it("does not expose a textbook after the atomic rename but before completion", async () => {
    const gate = latch();
    const out = join(root, "book");
    const service = createJobService({ out, async onPublishPhase(phase) {
      if (phase === "after-rename") {
        gate.arrive();
        await gate.released;
      }
    } });
    const { id } = await service.createJob({ topic: "MSA" });
    try {
      await gate.arrived;
      expect(await readFile(join(out, "bundle/manifest.json"), "utf8")).toContain('"topic":"msa"');
      expect(await service.getJob(id)).toMatchObject({ status: "running", stage: "publish", progress: 6 / 7 });
      await expect(service.getTextbook(id)).rejects.toMatchObject({ code: "NOT_READY" });
      await expect(createJobService({ out }).createJob({ topic: "MSA", resume: true })).rejects.toMatchObject({
        code: "OUTPUT_BUSY",
      });
    } finally {
      gate.release();
    }
    await waitForJob(service, id, "done");
    expect(await service.getTextbook(id)).toMatchObject({ manifest: { topic: "msa" } });
  });

  it("releases both review gates, resumes the same checkpoints once and keeps progress across reopening", async () => {
    const provider = { generate: vi.fn(createMockProvider().generate) };
    const first = createJobService({ root, provider });
    const { id } = await first.createJob({
      topic: "msa", level: "beginner", requireOutlineApproval: true, requirePublishApproval: true,
    });
    const job = await waitForJob(first, id, "awaiting_outline_approval");
    const metadata = { topic: "msa", level: "beginner", usesVault: false, createdAt: job.createdAt };
    expect(job).toEqual({ id, ...metadata, status: "awaiting_outline_approval", stage: "curriculum", progress: 3 / 7 });
    expect(await first.listJobs()).toEqual({ jobs: [job] });
    expect((await first.getOutline(id)).approved).toBe(false);
    await expect(first.approvePublish(id)).rejects.toMatchObject({ code: "NOT_READY" });
    await expect(first.retryJob(id)).rejects.toMatchObject({ code: "NOT_RETRYABLE" });
    const out = join(root, id);
    await expect(lstat(join(out, ".study/stages/03-drafts.json"))).rejects.toMatchObject({ code: "ENOENT" });
    const queued: Array<() => Promise<void>> = [];
    const reopen = () => createJobService({ root, provider, queue: { enqueue(_id, run) { queued.push(run); } } });
    const decisions = await Promise.all([reopen().approveOutline(id), reopen().approveOutline(id)]);
    expect(decisions).toEqual([decisions[0], decisions[0]]);
    expect(decisions[0].approved).toBe(true);
    expect(queued).toHaveLength(1);
    expect(await reopen().getJob(id)).toMatchObject({ stage: "drafts", progress: 3 / 7 });
    await queued.shift()!();
    expect(await waitForJob(reopen(), id, "awaiting_publish_approval")).toEqual({
      id, ...metadata, status: "awaiting_publish_approval", stage: "assessments", progress: 6 / 7,
    });
    expect((await first.approveOutline(id)).approved).toBe(true);
    await expect(first.getTextbook(id)).rejects.toMatchObject({ code: "NOT_READY" });
    await expect(lstat(join(out, "bundle"))).rejects.toMatchObject({ code: "ENOENT" });
    expect(provider.generate.mock.calls.filter(([req]) => req.stage === "outline")).toHaveLength(1);
    const calls = provider.generate.mock.calls.length;
    expect(await Promise.all([reopen().approvePublish(id), reopen().approvePublish(id)]))
      .toEqual([{ approved: true }, { approved: true }]);
    expect(queued).toHaveLength(1);
    await queued.shift()!();
    expect(await waitForJob(reopen(), id, "done")).toMatchObject({ ...metadata, progress: 1 });
    expect(await first.approvePublish(id)).toEqual({ approved: true });
    expect(provider.generate).toHaveBeenCalledTimes(calls);
    expect((await first.getTextbook(id)).manifest.topic).toBe("msa");
  });

  it.each([
    { requireOutlineApproval: true, status: "awaiting_outline_approval" as const },
    { requirePublishApproval: true, status: "awaiting_publish_approval" as const },
  ])("supports a single approval gate at $status and restores it after a rejected handoff", async ({ status, ...gates }) => {
    const service = createJobService({ root });
    const { id } = await service.createJob({ topic: "msa", ...gates });
    const paused = await waitForJob(service, id, status);
    const approve = (s: LocalJobService) => status === "awaiting_outline_approval" ? s.approveOutline(id) : s.approvePublish(id);
    const unavailable = createJobService({ root, queue: { enqueue() { throw new Error("offline queue unavailable"); } } });
    await expect(approve(unavailable)).rejects.toThrow("offline queue unavailable");
    expect(await service.getJob(id)).toEqual(paused);
    await approve(service);
    await waitForJob(service, id, "done");
  });

  it("previews the gated checkpoint set and its pinned source pack without opening private practice cases", async () => {
    const sources = join(root, "colors.json");
    const original = await readFile("fixtures/packs/colors.v1.json", "utf8");
    await writeFile(sources, original);
    const service = createJobService({ root });
    const { id } = await service.createJob({ topic: "colors", sources, requirePublishApproval: true });
    await waitForJob(service, id, "awaiting_publish_approval");
    const study = join(root, id, ".study");
    await rename(join(study, "assessment"), join(study, "away-from-preview"));
    const preview = await createJobService({ root }).getDraft(id);
    expect(preview.chapters[0].steps.map(({ type }) => type)).toEqual(["content", "quiz", "exercise"]);
    expect(JSON.stringify(preview)).not.toMatch(/"correctIndex"|"rationale"|"privateSetDigest"|"hiddenSet"|"cases"/);
    await expect(lstat(join(root, id, "bundle"))).rejects.toMatchObject({ code: "ENOENT" });

    const changed = JSON.parse(original);
    changed.sources[0].title += " changed";
    await writeFile(sources, JSON.stringify(changed));
    await expect(service.getDraft(id)).rejects.toMatchObject({ code: "NOT_READY" });
    await writeFile(sources, original);
    const metadata = join(study, "stages", "05-assessments.meta.json");
    const meta = JSON.parse(await readFile(metadata, "utf8"));
    await writeFile(metadata, JSON.stringify({ ...meta, algorithmVersion: meta.algorithmVersion + 1 }));
    await expect(service.getDraft(id)).rejects.toMatchObject({ code: "NOT_READY" });
    await rename(metadata, metadata + ".uncommitted");
    await expect(service.getDraft(id)).rejects.toMatchObject({ code: "NOT_READY" });
  });

  it("rewrites legacy mock questions for readers with reviewed outcomes and preserves the stored questions otherwise", async () => {
    const sources = join(root, "colors.json");
    const pack = SourcePackSchema.parse(JSON.parse(await readFile("fixtures/packs/colors.v1.json", "utf8")));
    await writeFile(sources, JSON.stringify(pack));
    const mock = createMockProvider();
    const outcomes = new Map(pack.objectives.map(({ id, outcome }) => [id, outcome]));
    const readerQuestions: string[] = [];
    const storedQuestions: string[] = [];
    const provider: Provider = { async generate(request, signal) {
      const result = await mock.generate(request, signal);
      if (request.stage !== "assess") return result;
      const proposal = AssessmentProposalSchema.parse(JSON.parse(result));
      for (const [i, item] of proposal.items.entries()) {
        // The second provider question omits the space after the comma and fills the wire limit.
        const lead = i === 0 ? "다음 목표를 검토할 때, " : "다음 목표를 검토할 때,";
        const legacy = `${lead}학습서에서 확인한 설명은 무엇인가요? 목표: ${outcomes.get(item.objectiveId)}`;
        const suffix = i === 0 ? " 이미 아는 내용을 짧게 복습합니다. 가상 프로젝트: 서비스 API."
          : " " + "가".repeat(699 - legacy.length);
        readerQuestions.push(item.question + suffix);
        item.question = legacy + suffix;
        storedQuestions.push(item.question);
      }
      return JSON.stringify(proposal);
    } };
    const service = createJobService({ root, provider });
    const { id } = await service.createJob({ topic: "colors", sources, requirePublishApproval: true });
    await waitForJob(service, id, "awaiting_publish_approval");
    const draft = await service.getDraft(id);
    expect(draft.chapters[0].steps[1].items.map(({ question }) => question)).toEqual(readerQuestions);
    await service.approvePublish(id);
    await waitForJob(service, id, "done");

    const { chapters } = await service.getLesson(id);
    const { manifest, quizzes } = await service.getTextbook(id);
    expect(quizzes[0].items.map(({ question }) => question)).toEqual(storedQuestions);
    expect(chapters.map(({ objectives }) => objectives)).toEqual(manifest.chapters.map(({ objectiveIds }) =>
      objectiveIds.map((id) => ({ id, outcome: outcomes.get(id) }))));
    expect({ chapters }).toEqual(draft);
    expect(await service.getDraft(id)).toEqual({ chapters });

    // A replacement pack can use the very same IDs for different outcomes.
    const replacement = structuredClone(pack);
    replacement.objectives[0].outcome = "새 팩에서 정한 다른 목표.";
    await writeFile(sources, JSON.stringify(replacement));
    const withoutObjectives = await service.getLesson(id);
    const comparison = structuredClone(withoutObjectives);
    for (const [i, chapter] of comparison.chapters.entries()) {
      expect(chapter).not.toHaveProperty("objectives");
      for (const [j, section] of chapter.steps[0].sections.entries()) {
        const objectiveId = manifest.chapters[i].sections[j].objectiveId;
        const goalLine = `\n**목표:** ${outcomes.get(objectiveId)}\n`;
        expect(section.markdown).toContain(goalLine);
        section.markdown = section.markdown.replace(goalLine, "\n");
      }
      for (const [j, item] of chapter.steps[1].items.entries()) {
        expect(item.question).toBe(quizzes[i].items[j].question);
        item.question = chapters[i].steps[1].items[j].question;
      }
    }
    expect(comparison.chapters).toStrictEqual(chapters.map(({ objectives, ...chapter }) => chapter));
    await rename(sources, sources + ".moved");
    expect(await service.getDraft(id)).toStrictEqual(withoutObjectives);

    await writeFile(sources, JSON.stringify(pack));
    const stages = join(root, id, ".study", "stages");
    await rename(stages, stages + ".moved");
    expect(await service.getLesson(id)).toStrictEqual(withoutObjectives);
  });

  it("handles generic prompts, foreign goal labels and a question consisting only of its own goal", async () => {
    const sources = join(root, "colors.json");
    const pack = SourcePackSchema.parse(JSON.parse(await readFile("fixtures/packs/colors.v1.json", "utf8")));
    const outcome = "RGB(A)를 읽는다. [00]과 FF를 구별한다.";
    pack.objectives[0].outcome = outcome;
    await writeFile(sources, JSON.stringify(pack));

    const prompt = "학습서에서 확인한 설명은 무엇인가요?";
    const review = "이미 아는 내용을 짧게 복습합니다. 가상 프로젝트: 서비스 API.";
    const questions = [
      `${prompt} 목표: ${outcome} 목표: ${outcome}  ${review}`,
      `${prompt} 목표: ${outcome}`,
      `목표: ${outcome}`,
    ];
    const mock = createMockProvider();
    const readerQuestions = [`${prompt} ${review}`, questions[1]];
    const provider: Provider = { async generate(request, signal) {
      const result = await mock.generate(request, signal);
      if (request.stage !== "assess") return result;
      const proposal = AssessmentProposalSchema.parse(JSON.parse(result));
      readerQuestions.push(proposal.items[0].question);
      proposal.items.push({ ...proposal.items[0] });
      for (const [i, question] of questions.entries()) proposal.items[i].question = question;
      return JSON.stringify(proposal);
    } };
    const service = createJobService({ root, provider });
    const { id } = await service.createJob({ topic: "colors", sources, requirePublishApproval: true });
    await waitForJob(service, id, "awaiting_publish_approval");
    const draft = await service.getDraft(id);
    const items = draft.chapters[0].steps[1].items;
    expect(items.map(({ objectiveId }) => objectiveId)).toEqual([
      pack.objectives[0].id, pack.objectives[1].id, pack.objectives[0].id,
    ]);
    expect(items.map(({ question }) => question)).toEqual(readerQuestions);

    await service.approvePublish(id);
    await waitForJob(service, id, "done");
    expect(await service.getLesson(id)).toEqual(draft);
    expect((await service.getTextbook(id)).quizzes[0].items.map(({ question }) => question)).toEqual(questions);
  });

  it("records a committed outline decision outside its pause and honors it when a retry reaches the gate", async () => {
    const service = createJobService({ root });
    const { id } = await service.createJob({ topic: "msa", requireOutlineApproval: true, requirePublishApproval: true });
    await waitForJob(service, id, "awaiting_outline_approval");
    const study = join(root, id, ".study");
    await vi.waitFor(() => readFile(join(study, "lock/0.released")));
    // Reopen a failed attempt with a committed curriculum, as after an I/O failure
    // while publishing its waiting status. The original creation inputs are intact.
    const file = join(study, "job.json");
    const record = JSON.parse(await readFile(file, "utf8"));
    delete record.pendingDigest;
    record.job = { id, status: "failed", stage: "curriculum", progress: 2 / 7, error: { code: "OUTPUT_IO", retryable: true } };
    await writeFile(file, JSON.stringify(record));
    const queued: Array<() => Promise<void>> = [];
    const retry = createJobService({ root, queue: { enqueue(_id, run) { queued.push(run); } } });
    await retry.retryJob(id);
    expect((await service.getJob(id)).status).toBe("queued");
    expect((await service.approveOutline(id)).approved).toBe(true);
    expect((await service.getOutline(id)).approved).toBe(true);
    expect(queued).toHaveLength(1);
    await queued[0]();
    await waitForJob(service, id, "awaiting_publish_approval");
  });

  it("serves concurrent polls while the worker atomically replaces its status record", async () => {
    const service = createJobService({ root });
    const { id } = await service.createJob({ topic: "msa" });
    const poll = async () => {
      for (;;) {
        const job = await service.getJob(id);
        if (job.status === "done" || job.status === "failed") return job.status;
      }
    };
    const polls = await Promise.allSettled(Array.from({ length: 12 }, poll));
    for (const result of polls) expect(result).toEqual({ status: "fulfilled", value: "done" });
  });

  it("reopens fixed OUT, requires explicit resume, and reuses published work without generation", async () => {
    const out = join(root, "fixed");
    const service = createJobService({ out });
    const previous = await service.createJob({ topic: "MSA" });
    await waitForJob(service, previous.id, "done");
    await vi.waitFor(() => readFile(join(out, ".study/lock/0.released")));
    const provider = { generate: vi.fn<Provider["generate"]>() };
    const reopened = createJobService({ out, provider });
    expect(await reopened.getJob(previous.id)).toMatchObject({ status: "done", stage: "publish" });
    const original = await reopened.getTextbook(previous.id);
    await expect(reopened.approvePublish(previous.id)).rejects.toMatchObject({ code: "NOT_READY" });
    expect((await reopened.approveOutline(previous.id)).approved).toBe(true);

    await expect(reopened.createJob({ topic: "MSA" })).rejects.toMatchObject({ code: "OUTPUT_NOT_OWNED" });
    await expect(reopened.createJob({ topic: "microservices", resume: true })).rejects.toMatchObject({
      code: "OUTPUT_NOT_OWNED",
    });
    const resumed = await reopened.createJob({ topic: "msa", resume: true });
    expect(resumed.id).not.toBe(previous.id);
    await waitForJob(reopened, resumed.id, "done");
    expect(await reopened.getTextbook(resumed.id)).toEqual(original);
    expect((await reopened.getOutline(resumed.id)).approved).toBe(false);
    expect(provider.generate).not.toHaveBeenCalled();
    await expect(reopened.getJob(previous.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("accepts one concurrent retry and reopens the original source and fixture selectors", async () => {
    const store = join(root, "jobs");
    const create = createJobService({ root: store, provider: {
      async generate() { throw new Error("synthetic failure"); },
    } });
    expect(await create.listJobs()).toEqual({ jobs: [] });
    await expect(lstat(store)).rejects.toMatchObject({ code: "ENOENT" });
    const { id } = await create.createJob({
      topic: "colors", sources: "fixtures/packs/colors.v1.json", vault: fixtureSelector,
    });
    await waitForJob(create, id, "failed");
    const original = (await create.listJobs()).jobs[0];
    expect(original).toEqual(await create.getJob(id));
    expect(original).toMatchObject({ id, topic: "colors", usesVault: true, createdAt: expect.any(String), status: "failed" });
    expect(original).not.toHaveProperty("level");
    await vi.waitFor(() => readFile(join(store, id, ".study/lock/0.released")));
    // Older retryable jobs persisted their selectors before approval flags existed.
    const path = join(store, id, ".study/job.json");
    const old = JSON.parse(await readFile(path, "utf8"));
    delete old.creation.request.requireOutlineApproval;
    delete old.creation.request.requirePublishApproval;
    await writeFile(path, JSON.stringify(old));
    const work: Array<() => Promise<void>> = [];
    const reopened = () => createJobService({ root: store, queue: { enqueue(_id, run) { work.push(run); } } });
    const results = await Promise.allSettled([reopened().retryJob(id), reopened().retryJob(id)]);
    expect(results.filter((result) => result.status === "fulfilled")).toEqual([
      { status: "fulfilled", value: { id, status: "queued" } },
    ]);
    expect(work).toHaveLength(1);
    await work[0]();
    await waitForJob(create, id, "done");
    expect((await create.listJobs()).jobs).toEqual([{
      id, topic: original.topic, usesVault: true, createdAt: original.createdAt, status: "done", stage: "publish", progress: 1,
    }]);
    const { manifest } = await create.getTextbook(id);
    expect(manifest.topic).toBe("colors");
    const creation = JSON.parse(await readFile(path, "utf8")).creation;
    expect(creation.request.vault).toBe(fixtureSelector);
    expect(creation.request.sources).toMatch(/fixtures\/packs\/colors\.v1\.json$/);
  });

  it("lists legacy records from their original owner and requires original inputs to retry them", async () => {
    const service = createJobService({ root, provider: { async generate() { throw new Error("synthetic failure"); } } });
    const { id } = await service.createJob({ topic: "msa" });
    const failed = await waitForJob(service, id, "failed");
    const study = join(root, id, ".study");
    await vi.waitFor(() => readFile(join(study, "lock/0.released")));
    const { job } = JSON.parse(await readFile(join(study, "job.json"), "utf8"));
    await writeFile(join(study, "job.json"), JSON.stringify({ schemaVersion: 1, job }));
    const { mtime } = await lstat(join(study, "owner.json"));
    const expected = { ...failed, createdAt: mtime.toISOString() };
    expect(await service.getJob(id)).toEqual(expected);
    expect(await service.listJobs()).toEqual({ jobs: [expected] });
    await expect(service.retryJob(id)).rejects.toMatchObject({ code: "NOT_RETRYABLE" });
  });

  it("keeps a failed job eligible for retry if the queue rejects the handoff", async () => {
    const service = createJobService({ root, provider: { async generate() { throw new Error("first attempt"); } } });
    const { id } = await service.createJob({ topic: "msa" });
    await waitForJob(service, id, "failed");
    await vi.waitFor(() => readFile(join(root, id, ".study/lock/0.released")));
    const unavailable = createJobService({ root, queue: { enqueue() { throw new Error("queue unavailable"); } } });
    await expect(unavailable.retryJob(id)).rejects.toThrow("queue unavailable");
    expect(await service.getJob(id)).toMatchObject({ status: "failed" });
    const reopened = createJobService({ root });
    expect(await reopened.retryJob(id)).toEqual({ id, status: "queued" });
    await waitForJob(reopened, id, "done");
  });

  it("rejects a different but independently valid book for a completed job", async () => {
    const out = join(root, "book");
    const service = createJobService({ out });
    const { id } = await service.createJob({ topic: "MSA" });
    await waitForJob(service, id, "done");
    const other = join(root, "foreign");
    const foreign = await runTextbookPipeline({ out: other, topic: "MSA", provider: { kind: "mock", seed: 1 } });
    expect((await service.getTextbook(id)).manifest).not.toEqual(foreign.manifest);
    await rename(join(out, "bundle"), join(root, "original"));
    await rename(join(other, "bundle"), join(out, "bundle"));
    await expect(service.getTextbook(id)).rejects.toMatchObject({ code: "PUBLISHED_OUTPUT" });
  });

  it("never follows job ID traversal, symlinked state or attacker-owned output", async () => {
    const out = join(root, "book");
    await mkdir(out);
    await writeFile(join(out, "untouched.txt"), "synthetic");
    const service = createJobService({ out });
    await expect(service.getJob("../untouched")).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(service.getJob("f0afe44e-14f1-4167-beba-6cd1b58df2a0")).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(service.createJob({ topic: "MSA" })).rejects.toMatchObject({ code: "OUTPUT_NOT_OWNED" });
    await expect(service.createJob({ topic: "MSA", resume: true })).rejects.toMatchObject({ code: "OUTPUT_NOT_OWNED" });
    await mkdir(join(out, ".study"));
    await symlink(join(out, "untouched.txt"), join(out, ".study/job.json"));
    await expect(service.getJob("f0afe44e-14f1-4167-beba-6cd1b58df2a0")).rejects.toMatchObject({ code: "UNSAFE_OUTPUT_PATH" });
    expect(await readFile(join(out, "untouched.txt"), "utf8")).toBe("synthetic");
  });

  it.skipIf(process.platform === "win32" || process.getuid?.() === 0)(
    "surfaces a post-accept status-write failure without serving the bundle",
    async () => {
      const out = join(root, "book");
      const study = join(out, ".study");
      const service = createJobService({ out, async onPublishPhase(phase) {
        // The tests own this OUT. Leave the stage and lock subdirs writable,
        // but deny the final atomic replacement of the private status file.
        if (phase === "after-rename") await chmod(study, 0o500);
      } });
      const { id } = await service.createJob({ topic: "MSA" });
      try {
        expect(await waitForJob(createJobService({ out }), id, "failed")).toMatchObject({
          status: "failed", stage: "publish", error: { code: "OUTPUT_IO", retryable: true },
        });
        const { job } = JSON.parse(await readFile(join(study, "job.json"), "utf8")) as { job: { status: string } };
        expect(job.status).toBe("running");
        expect(await readFile(join(out, "bundle/manifest.json"), "utf8")).toContain('"topic":"msa"');
        await expect(service.getTextbook(id)).rejects.toMatchObject({ code: "NOT_READY" });
      } finally {
        await chmod(study, 0o700);
      }
    },
  );

  it("rejects missing and invalid packs before creating a job, output or queue entry", async () => {
    const store = join(root, "jobs");
    const enqueue = vi.fn();
    const service = createJobService({ root: store, queue: { enqueue } });
    await expect(service.createJob({ topic: "unsupported-synthetic-topic" }))
      .rejects.toMatchObject({ code: "SOURCE_PACK_REQUIRED" });
    const invalid = join(root, "invalid-pack.json");
    await writeFile(invalid, "{}");
    await expect(service.createJob({ topic: "msa", sources: invalid }))
      .rejects.toMatchObject({ code: "INVALID_SOURCE_PACK" });
    expect(enqueue).not.toHaveBeenCalled();
    expect(await service.listJobs()).toEqual({ jobs: [] });
    await expect(lstat(store)).rejects.toMatchObject({ code: "ENOENT" });
  });
});
