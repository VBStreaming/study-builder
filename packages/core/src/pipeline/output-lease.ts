import { constants } from "node:fs";
import { lstat, mkdir, open, readdir, readFile, readlink, writeFile } from "node:fs/promises";
import type { BigIntStats } from "node:fs";
import { isAbsolute, join, parse, relative, resolve, sep } from "node:path";
import { z } from "zod";
import { normalizeTopic } from "../domain/request.js";

export type CheckpointErrorCode =
  | "UNSAFE_OUTPUT_PATH"
  | "VAULT_OUTPUT_OVERLAP"
  | "OUTPUT_NOT_OWNED"
  | "OUTPUT_BUSY"
  | "OUTPUT_IO"
  | "PUBLISHED_OUTPUT"
  | "NOT_PUBLISHED"
  | "INVALID_CHECKPOINT_CONFIG"
  | "INVALID_STAGE_OUTPUT";

export class CheckpointError extends Error {
  constructor(readonly code: CheckpointErrorCode) {
    super(code);
    this.name = "CheckpointError";
  }
}

export type OutputOptions = { out: string; topic: string; vault?: string; resume?: boolean };
export type OutputPaths = { out: string; stagesDir: string };

const statId = z.string().regex(/^(?:0|[1-9]\d{0,19})(?![\s\S])/);
const ownerSchema = z.strictObject({
  schemaVersion: z.literal(1),
  topic: z.string().min(1).max(160),
  dev: statId,
  ino: statId,
});
const writerSchema = z.strictObject({
  pid: z.int().min(1).max(2 ** 31 - 1),
  scope: z.string().regex(/^[a-f0-9-]{36}\/pid:\[\d+\]$/).nullable(),
});

const MAX_METADATA_BYTES = 2048;
const MAX_GENERATIONS = 4096;

function hasCode(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

async function statEntry(path: string): Promise<BigIntStats | undefined> {
  try {
    return await lstat(path, { bigint: true });
  } catch (error) {
    if (hasCode(error, "ENOENT")) return undefined;
    throw error;
  }
}

function assertDirectory(entry: BigIntStats | undefined, missing: CheckpointErrorCode): asserts entry is BigIntStats {
  if (entry === undefined) throw new CheckpointError(missing);
  if (!entry.isDirectory()) throw new CheckpointError("UNSAFE_OUTPUT_PATH");
}

function assertOwnedDirectory(entry: BigIntStats | undefined, missing: CheckpointErrorCode): asserts entry is BigIntStats {
  assertDirectory(entry, missing);
  const uid = process.getuid?.();
  if (uid !== undefined && entry.uid !== BigInt(uid)) throw new CheckpointError("UNSAFE_OUTPUT_PATH");
}

function absolutePath(path: string): string {
  if (!path.trim() || path.includes("\0") || path.split(/[/\\]/).includes("..")) {
    throw new CheckpointError("UNSAFE_OUTPUT_PATH");
  }
  return resolve(path);
}

async function directoryChain(path: string): Promise<BigIntStats[]> {
  const root = parse(path).root;
  const chain: BigIntStats[] = [];
  let prefix = root;
  for (const component of path.slice(root.length).split(sep).filter(Boolean)) {
    prefix = join(prefix, component);
    const stat = await statEntry(prefix);
    if (stat === undefined) break;
    assertDirectory(stat, "UNSAFE_OUTPUT_PATH");
    chain.push(stat);
  }
  return chain;
}

function isWithin(parent: string, child: string): boolean {
  const rel = relative(parent, child);
  return rel === "" || (!isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${sep}`));
}

function sameFile(a: BigIntStats, b: BigIntStats): boolean {
  return a.dev === b.dev && a.ino === b.ino;
}

export async function validateOutputPaths(options: Pick<OutputOptions, "out" | "vault">): Promise<string> {
  const out = absolutePath(options.out);
  if (out === parse(out).root) throw new CheckpointError("UNSAFE_OUTPUT_PATH");

  const vault = options.vault === undefined ? undefined : absolutePath(options.vault);
  if (vault !== undefined && (isWithin(vault, out) || isWithin(out, vault))) {
    throw new CheckpointError("VAULT_OUTPUT_OVERLAP");
  }
  const outChain = await directoryChain(out);
  if (vault !== undefined) {
    const vaultChain = await directoryChain(vault);
    const outExists = outChain.length === relative(parse(out).root, out).split(sep).length;
    const vaultExists = vaultChain.length === relative(parse(vault).root, vault).split(sep).length;
    // Existing directory identities also detect bind aliases of a selected root.
    if ((vaultExists && outChain.some((dir) => sameFile(dir, vaultChain.at(-1)!)))
        || (outExists && vaultChain.some((dir) => sameFile(dir, outChain.at(-1)!)))) {
      throw new CheckpointError("VAULT_OUTPUT_OVERLAP");
    }
  }
  return out;
}

function isPrivateFile(entry: BigIntStats): boolean {
  const uid = process.getuid?.();
  return entry.isFile() && entry.nlink === 1n && (uid === undefined || entry.uid === BigInt(uid));
}

async function readMetadata<T>(path: string, schema: z.ZodType<T>, invalid: CheckpointErrorCode): Promise<T> {
  const entry = await statEntry(path);
  if (entry?.isSymbolicLink() && invalid === "OUTPUT_NOT_OWNED") throw new CheckpointError("UNSAFE_OUTPUT_PATH");
  if (entry === undefined || !isPrivateFile(entry) || entry.size > MAX_METADATA_BYTES) {
    throw new CheckpointError(invalid);
  }
  const handle = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const stat = await handle.stat({ bigint: true });
    if (!isPrivateFile(stat) || !sameFile(entry, stat)) throw new CheckpointError(invalid);
    const data = Buffer.alloc(MAX_METADATA_BYTES + 1);
    const { bytesRead } = await handle.read(data);
    if (BigInt(bytesRead) !== stat.size || bytesRead > MAX_METADATA_BYTES) throw new CheckpointError(invalid);
    try {
      return schema.parse(JSON.parse(data.toString("utf8", 0, bytesRead)));
    } catch {
      throw new CheckpointError(invalid);
    }
  } finally {
    await handle.close();
  }
}

async function writerScope(): Promise<string | null> {
  if (process.platform !== "linux") return null;
  try {
    const [boot, namespace] = await Promise.all([
      readFile("/proc/sys/kernel/random/boot_id", "utf8"),
      readlink("/proc/self/ns/pid"),
    ]);
    const scope = `${boot.trim()}/${namespace}`;
    return writerSchema.shape.scope.safeParse(scope).success ? scope : null;
  } catch {
    return null;
  }
}

async function currentGeneration(lock: string): Promise<number> {
  const files = new Set<number>();
  const releases: number[] = [];
  for (const name of await readdir(lock)) {
    const match = /^(0|[1-9]\d{0,3})\.(json|released)(?![\s\S])/.exec(name);
    if (!match) throw new CheckpointError("OUTPUT_BUSY");
    const generation = Number(match[1]);
    if (generation >= MAX_GENERATIONS) throw new CheckpointError("OUTPUT_BUSY");
    if (match[2] === "json") files.add(generation);
    else releases.push(generation);
  }
  const latest = Math.max(-1, ...files);
  if (files.size !== latest + 1 || releases.some((index) => !files.has(index))) {
    throw new CheckpointError("OUTPUT_BUSY");
  }
  return latest;
}

async function mayReclaim(lock: string, generation: number, scope: string | null): Promise<boolean> {
  const old = await readMetadata(join(lock, `${generation}.json`), writerSchema, "OUTPUT_BUSY");
  const released = await statEntry(join(lock, `${generation}.released`));
  if (released !== undefined) {
    if (!isPrivateFile(released) || released.size !== 0n) throw new CheckpointError("OUTPUT_BUSY");
    return true;
  }
  if (scope === null || old.scope !== scope) return false;
  try {
    process.kill(old.pid, 0);
    return false;
  } catch (error) {
    return hasCode(error, "ESRCH");
  }
}

async function claimGeneration(lock: string, fresh: boolean): Promise<() => Promise<void>> {
  const scope = await writerScope();
  const current = await currentGeneration(lock);
  if (fresh ? current !== -1 : current === -1 || !(await mayReclaim(lock, current, scope))) {
    throw new CheckpointError("OUTPUT_BUSY");
  }
  const next = current + 1;
  if (next >= MAX_GENERATIONS) throw new CheckpointError("OUTPUT_BUSY");
  try {
    await writeFile(join(lock, `${next}.json`), JSON.stringify({ pid: process.pid, scope }), {
      flag: "wx",
      mode: 0o600,
    });
  } catch (error) {
    if (hasCode(error, "EEXIST")) throw new CheckpointError("OUTPUT_BUSY");
    throw error;
  }
  return async () => {
    await writeFile(join(lock, `${next}.released`), "", { flag: "wx", mode: 0o600 });
  };
}

/** Read the original topic from the owner record of a validated OUT. */
export async function readOwnedTopic(out: string): Promise<string> {
  const dir = await statEntry(out);
  assertOwnedDirectory(dir, "OUTPUT_NOT_OWNED");
  const study = join(out, ".study");
  assertOwnedDirectory(await statEntry(study), "OUTPUT_NOT_OWNED");
  const previous = await readMetadata(join(study, "owner.json"), ownerSchema, "OUTPUT_NOT_OWNED");
  if (previous.dev !== String(dir.dev) || previous.ino !== String(dir.ino)) {
    throw new CheckpointError("OUTPUT_NOT_OWNED");
  }
  return previous.topic;
}

async function prepare(options: OutputOptions, forPublication: boolean): Promise<OutputPaths & { release: () => Promise<void> }> {
  const topic = normalizeTopic(options.topic);
  if (!ownerSchema.shape.topic.safeParse(topic).success) throw new CheckpointError("INVALID_CHECKPOINT_CONFIG");
  const out = await validateOutputPaths(options);
  const study = join(out, ".study");
  const lock = join(study, "lock");
  const stagesDir = join(study, "stages");
  const owner = join(study, "owner.json");

  if (options.resume) {
    if (await readOwnedTopic(out) !== topic) throw new CheckpointError("OUTPUT_NOT_OWNED");
    assertOwnedDirectory(await statEntry(lock), "OUTPUT_BUSY");
    assertOwnedDirectory(await statEntry(stagesDir), "OUTPUT_NOT_OWNED");
    // Ordinary checkpoints cannot authorize an existing public tree.
    if (!forPublication && await statEntry(join(out, "bundle"))) throw new CheckpointError("PUBLISHED_OUTPUT");
    return { out, stagesDir, release: await claimGeneration(lock, false) };
  }

  await mkdir(out, { recursive: true, mode: 0o700 });
  const dir = (await directoryChain(out)).at(-1);
  assertDirectory(dir, "UNSAFE_OUTPUT_PATH");
  const existingEntries = await readdir(out);
  if (existingEntries.length > 0) {
    const privateDir = await statEntry(study);
    if (privateDir !== undefined) {
      assertDirectory(privateDir, "OUTPUT_NOT_OWNED");
      const existingLock = await statEntry(lock);
      if (existingLock !== undefined) {
        assertDirectory(existingLock, "OUTPUT_BUSY");
        const current = await currentGeneration(lock);
        if (current < 0 || !(await mayReclaim(lock, current, await writerScope()))) {
          throw new CheckpointError("OUTPUT_BUSY");
        }
      } else if (existingEntries.length === 1) {
        // A concurrent initializer may have reserved .study but not created
        // its lock directory yet. Never try to take over a partial reservation.
        throw new CheckpointError("OUTPUT_BUSY");
      }
    }
    throw new CheckpointError("OUTPUT_NOT_OWNED");
  }
  try {
    // Only the process that creates .study in an empty OUT may initialize it.
    await mkdir(study, { mode: 0o700 });
  } catch (error) {
    if (hasCode(error, "EEXIST")) throw new CheckpointError("OUTPUT_BUSY");
    throw error;
  }
  await mkdir(lock, { mode: 0o700 });
  await mkdir(stagesDir, { mode: 0o700 });
  const release = await claimGeneration(lock, true);
  await writeFile(owner, JSON.stringify({ schemaVersion: 1, topic, dev: String(dir.dev), ino: String(dir.ino) }), {
    flag: "wx",
    mode: 0o600,
  });
  return { out, stagesDir, release };
}

/**
 * Same-user, cooperative local writers only; do not move or replace OUT or its
 * ancestors while it is in use. Generations are never unlinked: exclusive
 * creation of the next name is the atomic claim, even for concurrent recovery
 * of the same dead owner. History is bounded to 4096 claims per OUT. Interrupted,
 * malformed or foreign ownership is never removed; use a fresh OUT if recovery
 * cannot be proven. Dead-writer recovery requires Linux boot/PID-namespace data.
 */
async function useOutputLease<T>(
  options: OutputOptions,
  work: (paths: OutputPaths) => Promise<T>,
  forPublication: boolean,
): Promise<T> {
  let paths: Awaited<ReturnType<typeof prepare>>;
  try {
    paths = await prepare(options, forPublication);
  } catch (error) {
    if (error instanceof CheckpointError) throw error;
    throw new CheckpointError("OUTPUT_IO");
  }
  try {
    return await work({ out: paths.out, stagesDir: paths.stagesDir });
  } finally {
    try {
      await paths.release();
    } catch {
      throw new CheckpointError("OUTPUT_IO");
    }
  }
}

export function withOutputLease<T>(options: OutputOptions, work: (paths: OutputPaths) => Promise<T>): Promise<T> {
  return useOutputLease(options, work, false);
}

/** Use only when the caller validates an existing bundle before any stage regeneration. */
export function withPublicationLease<T>(options: OutputOptions, work: (paths: OutputPaths) => Promise<T>): Promise<T> {
  return useOutputLease(options, work, true);
}
