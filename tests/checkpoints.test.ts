import { spawn } from "node:child_process";
import { once } from "node:events";
import { link, mkdir, mkdtemp, readFile, readdir, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { canonicalJson, CheckpointMetaSchema, digestJson, runCheckpointStages } from "@study-builder/core";
import type { CheckpointStage } from "@study-builder/core";

const schema = z.strictObject({ schemaVersion: z.literal(1), text: z.string() });
let temp: string;
let out: string;

function plan(firstChange: Partial<CheckpointStage> = {}, secondChange: Partial<CheckpointStage> = {}) {
  return [{
    id: "first",
    schemaVersion: 1,
    algorithmVersion: 1,
    schema,
    run: vi.fn<CheckpointStage["run"]>(() => ({ schemaVersion: 1, text: "A" })),
    ...firstChange,
  }, {
    id: "second",
    schemaVersion: 1,
    algorithmVersion: 1,
    schema,
    run: vi.fn<CheckpointStage["run"]>(({ previous }) =>
      ({ schemaVersion: 1, text: `${previous?.text}B` })),
    ...secondChange,
  }] satisfies CheckpointStage[];
}

function execute(stages = plan(), resume = false) {
  return runCheckpointStages({ out, topic: "MSA", resume }, stages);
}

function artifact(path: string) {
  return join(out, ".study", "stages", path);
}

async function snapshot(root: string) {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const bytes = new Map<string, Buffer | null>();
  for (const item of entries) {
    const path = join(item.parentPath, item.name);
    bytes.set(path, item.isDirectory() ? null : await readFile(path));
  }
  return bytes;
}

beforeEach(async () => {
  temp = await mkdtemp(join(tmpdir(), "study-builder-checkpoints-"));
  out = join(temp, "out");
});

afterEach(async () => {
  await rm(temp, { recursive: true, force: true });
});

describe("checkpoint stage identity and recovery", () => {
  it("orders canonical JSON, binds metadata and reuses a byte-verified prefix", async () => {
    const input = { pack: "synthetic-pack", signals: ["synthetic-signal"] };
    const configDigest = digestJson({ endpoint: "https://example.invalid" });
    const initial = plan({
      input,
      promptVersion: 1,
      provider: { kind: "codex", model: "synthetic-model", configDigest },
    });
    const first = await execute(initial);
    expect(first.executed).toEqual(["first", "second"]);
    expect(first.outputs.get("second")).toEqual({ schemaVersion: 1, text: "AB" });
    expect(canonicalJson({ z: [true, { n: 1, a: 2 }], a: null })).toBe('{"a":null,"z":[true,{"a":2,"n":1}]}');
    expect(digestJson({ z: 1, a: 2 })).toBe(digestJson({ a: 2, z: 1 }));

    const firstMeta = await readFile(artifact("00-first.meta.json"), "utf8");
    const left = CheckpointMetaSchema.parse(JSON.parse(firstMeta));
    const right = CheckpointMetaSchema.parse(JSON.parse(await readFile(artifact("01-second.meta.json"), "utf8")));
    expect(left).toMatchObject({
      schemaVersion: 1, stage: "first", stageSchemaVersion: 1, algorithmVersion: 1, promptVersion: 1,
      upstreamOutputDigest: null,
      provider: { kind: "codex", modelDigest: digestJson("synthetic-model"), configDigest },
      inputDigest: digestJson(input),
    });
    expect(right.upstreamOutputDigest).toBe(left.payloadDigest);
    expect(firstMeta).not.toMatch(/synthetic-pack|synthetic-signal|synthetic-model/);
    expect(await readFile(artifact("00-first.json"), "utf8")).toBe('{"schemaVersion":1,"text":"A"}\n');

    const replayPlan = plan({
      input: { signals: ["synthetic-signal"], pack: "synthetic-pack" },
      promptVersion: 1,
      provider: { kind: "codex", model: "synthetic-model", configDigest },
    });
    const replay = await execute(replayPlan, true);
    expect(replay).toEqual({ outputs: first.outputs, reused: ["first", "second"], executed: [] });
    for (const stage of replayPlan) expect(stage.run).not.toHaveBeenCalled();
  });

  it.skipIf(process.platform !== "linux")("reuses only the committed prefix after a writer is killed", async () => {
    const helper = fileURLToPath(new URL("./helpers/checkpoint-crash.mjs", import.meta.url));
    const child = spawn(process.execPath, [helper, out], { cwd: temp, env: {}, stdio: ["ignore", "pipe", "inherit"] });
    const exited = once(child, "exit");
    const marker = new Promise<void>((resolve) => {
      let seen = "";
      child.stdout.on("data", (bytes: Buffer) => {
        seen += bytes.toString();
        if (seen.includes("second stage entered\n")) resolve();
      });
    });
    try {
      await Promise.race([
        marker,
        exited.then(() => { throw new Error("Crash helper exited before committing the prefix."); }),
        new Promise<never>((_, reject) => {
          const timer = setTimeout(() => reject(new Error("Crash helper did not enter the second stage.")), 4_000);
          timer.unref();
        }),
      ]);
      expect(await readFile(artifact("00-first.json"), "utf8")).toBe('{"schemaVersion":1,"text":"A"}\n');
      expect(await readdir(join(out, ".study", "stages"))).not.toContain("01-second.meta.json");
    } finally {
      child.kill("SIGKILL");
      await exited;
    }

    const stages = plan();
    const replay = await execute(stages, true);
    expect(replay.reused).toEqual(["first"]);
    expect(replay.executed).toEqual(["second"]);
    expect(stages[0].run).not.toHaveBeenCalled();
    expect(stages[1].run).toHaveBeenCalledTimes(1);
    expect(replay.outputs.get("second")).toEqual({ schemaVersion: 1, text: "AB" });
  });

  const firstIdentity = {
    input: { packDigest: "pack-v1", profileDigest: "profile-v1" },
    promptVersion: 1,
    provider: { kind: "http", model: "synthetic-model", configDigest: digestJson({ url: "https://example.invalid" }) },
  } satisfies Partial<CheckpointStage>;
  it.each([
    ["pack digest", { input: { packDigest: "pack-v2", profileDigest: "profile-v1" } }],
    ["profile digest", { input: { packDigest: "pack-v1", profileDigest: "profile-v2" } }],
    ["schema revision", { schemaVersion: 2 }],
    ["algorithm version", { algorithmVersion: 2 }],
    ["prompt version", { promptVersion: 2 }],
    ["provider kind", { provider: { ...firstIdentity.provider, kind: "codex" } }],
    ["provider model", { provider: { ...firstIdentity.provider, model: "synthetic-model-v2" } }],
    ["provider config digest", { provider: { ...firstIdentity.provider, configDigest: digestJson({ url: "https://alt.invalid" }) } }],
  ] satisfies [string, Partial<CheckpointStage>][])(
    "reruns downstream even when %s drift regenerates identical payloads",
    async (_, change) => {
      await execute(plan(firstIdentity));
      const prior = await readFile(artifact("00-first.json"));
      const rerun = await execute(plan({ ...firstIdentity, ...change }), true);
      expect(rerun.executed).toEqual(["first", "second"]);
      expect(await readFile(artifact("00-first.json"))).toEqual(prior);
    },
  );

  it.each(["00-first.json", "00-first.meta.json"])("rebuilds the suffix after %s corruption", async (file) => {
    await execute();
    await writeFile(artifact(file), '{"schemaVersion":1,"text":"tampered"}\n');
    const result = await execute(plan(), true);
    expect(result.executed).toEqual(["first", "second"]);
    expect(result.outputs.get("first")).toEqual({ schemaVersion: 1, text: "A" });
  });

  it("validates saved payloads against the current wire schema, not only their digest", async () => {
    await execute();
    const next = plan({
      schema: z.strictObject({ schemaVersion: z.literal(1), text: z.literal("N") }),
      run: () => ({ schemaVersion: 1, text: "N" }),
    });
    const result = await execute(next, true);
    expect(result.executed).toEqual(["first", "second"]);
    expect(result.outputs.get("second")).toEqual({ schemaVersion: 1, text: "NB" });
  });

  it("invalidates stale suffix markers before recomputation, including interrupted equal-byte regeneration", async () => {
    await execute();
    const bytes = await readFile(artifact("00-first.json"));
    const failure = new Error("synthetic interruption");
    const version = { algorithmVersion: 2 };
    await expect(execute(plan(version, { run: () => { throw failure; } }), true)).rejects.toBe(failure);
    expect(await readFile(artifact("00-first.json"))).toEqual(bytes);
    await expect(readFile(artifact("01-second.meta.json"))).rejects.toMatchObject({ code: "ENOENT" });
    const replay = await execute(plan(version), true);
    expect(replay).toMatchObject({ reused: ["first"], executed: ["second"] });
  });

  it("does not checkpoint a stage that fails its output schema", async () => {
    const stages = plan({ run: () => ({ schemaVersion: 1, text: 5 }) });
    await expect(execute(stages)).rejects.toMatchObject({ code: "INVALID_STAGE_OUTPUT" });
    expect(stages[1].run).not.toHaveBeenCalled();
    expect(await readdir(join(out, ".study", "stages"))).toEqual([]);
  });

  it("refuses an oversized stage payload without committing it", async () => {
    const stages = plan({ run: () => ({ schemaVersion: 1, text: "가".repeat(400_000) }) });
    await expect(execute(stages)).rejects.toMatchObject({ code: "INVALID_STAGE_OUTPUT" });
    expect(stages[1].run).not.toHaveBeenCalled();
    expect(await readdir(join(out, ".study", "stages"))).toEqual([]);
  });

  it("rejects invalid stage names, declarations and unexpected provider config before creating OUT", async () => {
    const testCases = [
      plan({ id: ".." }),
      plan({ id: "second" }),
      plan({ promptVersion: 0 }),
      plan({
        provider: { kind: "http", ...{ token: "synthetic-token-not-a-secret" } },
      }),
    ];
    for (const stages of testCases) {
      await expect(execute(stages)).rejects.toMatchObject({ code: "INVALID_CHECKPOINT_CONFIG" });
      expect(stages[0].run).not.toHaveBeenCalled();
      expect(await readdir(temp)).toEqual([]);
    }
  });
});

describe("owned output boundary", () => {
  it("refuses foreign OUT and altered ownership without executing any stage", async () => {
    await mkdir(out);
    const foreign = join(out, "unrelated.txt");
    await writeFile(foreign, "synthetic foreign bytes");
    const stages = plan();
    await expect(execute(stages)).rejects.toMatchObject({ code: "OUTPUT_NOT_OWNED" });
    await expect(execute(stages, true)).rejects.toMatchObject({ code: "OUTPUT_NOT_OWNED" });
    expect(await readFile(foreign, "utf8")).toBe("synthetic foreign bytes");
    expect(await readdir(out)).toEqual(["unrelated.txt"]);
    await unlink(foreign);

    await execute();
    const request = { out, topic: "CSS", resume: true };
    await expect(runCheckpointStages(request, stages)).rejects.toMatchObject({ code: "OUTPUT_NOT_OWNED" });
    await writeFile(join(out, ".study", "owner.json"), '{"schemaVersion":99,"topic":"msa"}');
    await expect(execute(stages, true)).rejects.toMatchObject({ code: "OUTPUT_NOT_OWNED" });
    expect(stages[0].run).not.toHaveBeenCalled();
  });

  it("refuses overlapping OUT and symlink aliases before touching synthetic vault bytes", async () => {
    const vault = join(temp, "vault");
    const alias = join(temp, "alias");
    await mkdir(vault);
    await writeFile(join(vault, "note.md"), "# Synthetic note\n");
    await symlink(vault, alias, "dir");
    const stages = plan();

    for (const selectedOut of [vault, join(vault, "missing"), temp]) {
      await expect(runCheckpointStages({ out: selectedOut, topic: "MSA", vault }, stages))
        .rejects.toMatchObject({ code: "VAULT_OUTPUT_OVERLAP" });
    }
    await expect(runCheckpointStages({ out: join(alias, "missing"), topic: "MSA", vault }, stages))
      .rejects.toMatchObject({ code: "UNSAFE_OUTPUT_PATH" });
    expect(stages[0].run).not.toHaveBeenCalled();
    expect(await readdir(vault)).toEqual(["note.md"]);
    expect(await readFile(join(vault, "note.md"), "utf8")).toBe("# Synthetic note\n");
  });

  it("refuses concurrent work while an existing writer holds the lease", async () => {
    let entered!: () => void;
    let release!: () => void;
    const started = new Promise<void>((resolve) => { entered = resolve; });
    const stopped = new Promise<void>((resolve) => { release = resolve; });
    const writer = execute(plan({
      async run() {
        entered();
        await stopped;
        return { schemaVersion: 1, text: "A" };
      },
    }));
    await Promise.race([started, writer]);
    try {
      const competing = plan();
      await expect(execute(competing, true)).rejects.toMatchObject({ code: "OUTPUT_BUSY" });
      expect(competing[0].run).not.toHaveBeenCalled();
    } finally {
      release();
      await writer;
    }
  });

  it.each(["00-first.json", "01-second.meta.json"])("rejects an artifact symlink at %s", async (file) => {
    await execute();
    const target = join(temp, "not-a-checkpoint.txt");
    await writeFile(target, "untouched synthetic bytes");
    await unlink(artifact(file));
    await symlink(target, artifact(file));
    const stages = plan();
    await expect(execute(stages, true)).rejects.toMatchObject({ code: "UNSAFE_OUTPUT_PATH" });
    expect(await readFile(target, "utf8")).toBe("untouched synthetic bytes");
    expect(stages[0].run).not.toHaveBeenCalled();
  });

  it("refuses a hard-linked artifact", async () => {
    await execute();
    const target = join(temp, "not-a-checkpoint.txt");
    await writeFile(target, "untouched external synthetic bytes");
    await unlink(artifact("00-first.json"));
    await link(target, artifact("00-first.json"));
    await expect(execute(plan(), true)).rejects.toMatchObject({ code: "UNSAFE_OUTPUT_PATH" });
    expect(await readFile(target, "utf8")).toBe("untouched external synthetic bytes");
  });

  it("leaves existing published bytes untouched and does not attempt premature recovery", async () => {
    await execute();
    const bundle = join(out, "bundle");
    const manifest = join(bundle, "manifest.json");
    const before = await snapshot(join(out, ".study"));
    await mkdir(bundle);
    await writeFile(manifest, "synthetic completed bundle");
    const stages = plan({ algorithmVersion: 2 });
    await expect(execute(stages, true)).rejects.toMatchObject({ code: "PUBLISHED_OUTPUT" });
    expect(stages[0].run).not.toHaveBeenCalled();
    expect(await readFile(manifest, "utf8")).toBe("synthetic completed bundle");
    expect(await snapshot(join(out, ".study"))).toEqual(before);
  });
});
