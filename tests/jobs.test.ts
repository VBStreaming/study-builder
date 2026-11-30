import { chmod, lstat, mkdtemp, mkdir, readFile, rename, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createJobService, createMockProvider, fixtureVaultPath, GenerationJobSchema, runTextbookPipeline, TextbookContentSchema,
} from "@study-builder/core";
import type { LocalJobService, Provider } from "@study-builder/core";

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

function terminal(service: LocalJobService, id: string, status: "done" | "failed") {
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
      expect(await reopened.getJob(b.id)).toEqual({ id: b.id, status: "queued", stage: null, progress: 0 });
      expect(await reopened.getJob(c.id)).toEqual({ id: c.id, status: "queued", stage: null, progress: 0 });
      expect(outlines).toBe(1);
      await expect(reopened.getTextbook(a.id)).rejects.toMatchObject({ code: "NOT_READY" });
      await expect(reopened.getTextbook(b.id)).rejects.toMatchObject({ code: "NOT_READY" });

      first.release();
      await second.arrived;
      expect(await reopened.getJob(a.id)).toEqual({ id: a.id, status: "done", stage: "publish", progress: 1 });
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
      await terminal(reopened, c.id, "done");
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
    await terminal(service, id, "done");
    expect(await service.getTextbook(id)).toMatchObject({ manifest: { topic: "msa" } });
  });

  it("reopens fixed OUT, requires explicit resume, and reuses published work without generation", async () => {
    const out = join(root, "fixed");
    const service = createJobService({ out });
    const previous = await service.createJob({ topic: "MSA" });
    await terminal(service, previous.id, "done");
    await vi.waitFor(() => readFile(join(out, ".study/lock/0.released")));
    const provider = { generate: vi.fn<Provider["generate"]>() };
    const reopened = createJobService({ out, provider });
    expect(await reopened.getJob(previous.id)).toMatchObject({ status: "done", stage: "publish" });
    const original = await reopened.getTextbook(previous.id);

    await expect(reopened.createJob({ topic: "MSA" })).rejects.toMatchObject({ code: "OUTPUT_NOT_OWNED" });
    await expect(reopened.createJob({ topic: "different-topic", resume: true })).rejects.toMatchObject({
      code: "OUTPUT_NOT_OWNED",
    });
    const resumed = await reopened.createJob({ topic: "msa", resume: true });
    expect(resumed.id).not.toBe(previous.id);
    await terminal(reopened, resumed.id, "done");
    expect(await reopened.getTextbook(resumed.id)).toEqual(original);
    expect(provider.generate).not.toHaveBeenCalled();
    await expect(reopened.getJob(previous.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects a different but independently valid book for a completed job", async () => {
    const out = join(root, "book");
    const service = createJobService({ out });
    const { id } = await service.createJob({ topic: "MSA" });
    await terminal(service, id, "done");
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
        expect(await terminal(createJobService({ out }), id, "failed")).toMatchObject({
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

  it("records sanitized intake errors without exposing a nonexistent book", async () => {
    const service = createJobService({ root });
    const { id } = await service.createJob({ topic: "unsupported-synthetic-topic" });
    expect(await terminal(service, id, "failed")).toMatchObject({
      stage: "request", progress: 0, error: { code: "SOURCE_PACK_REQUIRED", retryable: false },
    });
    await expect(service.getTextbook(id)).rejects.toMatchObject({ code: "NOT_READY" });
  });
});
