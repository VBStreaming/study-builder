import { spawn } from "node:child_process";
import { once } from "node:events";
import { cp, lstat, mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { withOutputLease } from "../packages/core/src/pipeline/output-lease.js";

let tmp: string;
beforeEach(async () => {
  tmp = await mkdtemp(join(await realpath(tmpdir()), "study-builder-lease-"));
});
afterEach(async () => {
  await rm(tmp, { recursive: true, force: true });
});

const work = async ({ out }: { out: string }) => out;
const builtLease = new URL("../packages/core/dist/pipeline/output-lease.js", import.meta.url);

function latch() {
  let release!: () => void;
  const wait = new Promise<void>((resolve) => { release = resolve; });
  return { wait, release };
}

async function race(out: string, resume: boolean) {
  const doubleEntered = latch();
  const released = latch();
  const collision = latch();
  let active = 0;
  let maxActive = 0;
  const contender = () => withOutputLease({ out, resume, topic: "MSA" }, async () => {
    active++;
    maxActive = Math.max(maxActive, active);
    if (maxActive === 2) doubleEntered.release();
    await released.wait;
    active--;
  }).catch((error: unknown) => {
    collision.release();
    throw error;
  });
  const attempts = [contender(), contender()];
  const results = Promise.allSettled(attempts);
  try {
    // An incorrect implementation that admits both writers fails immediately
    // rather than hanging until the outer test timeout.
    await Promise.race([collision.wait, doubleEntered.wait]);
  } finally {
    released.release();
  }
  const status = await results;
  expect(maxActive).toBe(1);
  expect(status.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  expect(status).toContainEqual(expect.objectContaining({
    status: "rejected", reason: expect.objectContaining({ code: "OUTPUT_BUSY" }),
  }));
}

describe("output lease", () => {
  it("admits exactly one of two concurrent fresh acquisitions", async () => {
    const out = join(tmp, "out");
    await race(out, false);
    expect((await readdir(join(out, ".study", "lock"))).sort()).toEqual(["0.json", "0.released"]);
  });

  it("does not accept an ownership marker copied to a different OUT", async () => {
    const original = join(tmp, "original");
    const copy = join(tmp, "copy");
    await withOutputLease({ out: original, topic: "MSA" }, work);
    await cp(original, copy, { recursive: true });
    await expect(withOutputLease({ out: copy, topic: "MSA", resume: true }, work))
      .rejects.toMatchObject({ code: "OUTPUT_NOT_OWNED" });
    expect((await readdir(join(copy, ".study", "lock"))).sort()).toEqual(["0.json", "0.released"]);
    await expect(withOutputLease({ out: original, topic: "MSA", resume: true }, work)).resolves.toBe(original);
  });

  it("refuses an existing bundle before adding lease history", async () => {
    const out = join(tmp, "out");
    await withOutputLease({ out, topic: "MSA" }, work);
    await mkdir(join(out, "bundle"));
    await expect(withOutputLease({ out, topic: "MSA", resume: true }, work))
      .rejects.toMatchObject({ code: "PUBLISHED_OUTPUT" });
    expect((await readdir(join(out, ".study", "lock"))).sort()).toEqual(["0.json", "0.released"]);
  });

  it.skipIf(process.platform !== "linux")("admits exactly one stale-generation reclaimer after SIGKILL", async () => {
    const out = join(tmp, "out");
    const child = spawn(process.execPath, [
      "--input-type=module", "--eval", `
        const { withOutputLease } = await import(${JSON.stringify(builtLease.href)});
        await withOutputLease({ out: process.argv[1], topic: 'MSA' }, async () => {
          process.send('lease-held');
          await new Promise(() => { setInterval(() => {}, 1000); });
        });
      `, "--", out,
    ], {
      env: {},
      stdio: ["ignore", "ignore", "inherit", "ipc"],
    });
    const exit = once(child, "exit");
    try {
      const [message] = await Promise.race([once(child, "message"), exit]);
      expect(message).toBe("lease-held");
      await expect(withOutputLease({ out, topic: "MSA", resume: true }, work))
        .rejects.toMatchObject({ code: "OUTPUT_BUSY" });
    } finally {
      child.kill("SIGKILL");
      await exit;
    }
    const lock = join(out, ".study", "lock");
    expect((await readdir(lock)).sort()).toEqual(["0.json"]);
    await race(out, true);
    expect((await readdir(lock)).sort()).toEqual(["0.json", "1.json", "1.released"]);
  });

  it.each([
    ["malformed", "{\"pid\":"],
    ["unverifiable", '{"pid":2147483647,"scope":null}'],
  ])("refuses an existing %s lease generation verbatim", async (_reason, bytes) => {
    const out = join(tmp, "out");
    await withOutputLease({ out, topic: "MSA" }, work);
    const lock = join(out, ".study", "lock");
    const generation = join(lock, "1.json");
    await writeFile(generation, bytes, { flag: "wx", mode: 0o600 });
    await expect(withOutputLease({ out, topic: "MSA", resume: true }, work))
      .rejects.toMatchObject({ code: "OUTPUT_BUSY" });
    expect(await readFile(generation, "utf8")).toBe(bytes);
    await expect(lstat(join(lock, "2.json"))).rejects.toMatchObject({ code: "ENOENT" });
  });
});
