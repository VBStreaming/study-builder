import { constants } from "node:fs";
import type { BigIntStats } from "node:fs";
import { lstat, open, opendir, stat } from "node:fs/promises";
import type { FileHandle } from "node:fs/promises";
import { parse, resolve, sep } from "node:path";
import { RelativePathSchema } from "../domain/wire.js";

const paraRoots = ["00-Inbox", "10-Projects", "20-Areas", "30-Knowledge"] as const;
const maxNoteBytes = 64 * 1024;
const maxNotes = 200;
export const maxEntries = 4096;
const maxDepth = 16;

const excludedName = /(?:^|-)(?:archives?|archived|templates?|attachments?|daily|textbooks|secrets?|credentials?|passwords?|passphrases?|private|sensitive|tokens?|api-?keys?|ssh-?keys?|private-?keys?)(?:-|$)/;
const sensitiveKoreanName = /비밀번호|인증정보|비밀키|개인정보/u;
const unsafeName = /[\\\x00-\x1f\x7f\ufffd]/u;

export class VaultScanError extends Error {
  constructor(readonly code: "INVALID_VAULT_ROOT" | "VAULT_SCAN_UNAVAILABLE") {
    super(code);
    this.name = "VaultScanError";
  }
}

function counts() {
  return { excluded: 0, unsafe: 0, unavailable: 0, oversized: 0, invalidEncoding: 0, collision: 0 };
}

type Note = { notePath: string; text: string };
type SkipCounts = ReturnType<typeof counts>;
type Work = {
  notes: Note[];
  skipped: SkipCounts;
  inspected: number;
  reads: number;
  truncated: boolean;
  exhausted: boolean;
};
type Name = { raw: string; nfc: string; folded: string; order: string };

function errorCode(error: unknown): unknown {
  return error instanceof Error && "code" in error ? error.code : undefined;
}

function sameEntry(before: BigIntStats, after: BigIntStats): boolean {
  return before.dev === after.dev && before.ino === after.ino;
}

export function fdPath(handle: FileHandle): string {
  return `/proc/self/fd/${handle.fd}`;
}

export function childPath(parent: FileHandle, raw: string): string {
  return `${fdPath(parent)}/${raw}`;
}

const directoryFlags = constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW;
const fileFlags = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;

export async function openDirectory(path: string, expected: BigIntStats): Promise<FileHandle | undefined> {
  const handle = await open(path, directoryFlags);
  try {
    const found = await handle.stat({ bigint: true });
    if (found.isDirectory() && sameEntry(expected, found)) return handle;
  } catch (error) {
    await handle.close();
    throw error;
  }
  await handle.close();
}

export async function openVaultRoot(root: string): Promise<FileHandle> {
  if (typeof root !== "string" || !root.trim() || root.length > 4096 || /[\\\x00-\x1f\x7f]/.test(root)
      || root.split(sep).includes("..")) throw new VaultScanError("INVALID_VAULT_ROOT");
  const absolute = resolve(root);
  const base = parse(absolute).root;
  const parts = absolute.slice(base.length).split(sep).filter(Boolean);
  if (!parts.length || parts.length > 64) throw new VaultScanError("INVALID_VAULT_ROOT");

  // Node has no openat() API. On Linux open each segment relative to its
  // already pinned parent, then reject symlink/mounted-descendant entries.
  // Without working /proc/self/fd and no-follow flags there is no path-based fallback.
  if (process.platform !== "linux" || !constants.O_NOFOLLOW || !constants.O_DIRECTORY || !constants.O_NONBLOCK) {
    throw new VaultScanError("VAULT_SCAN_UNAVAILABLE");
  }
  const from = await open(base, directoryFlags).catch(() => { throw new VaultScanError("VAULT_SCAN_UNAVAILABLE"); });
  let current = from;
  try {
    const [opened, anchored] = await Promise.all([
      from.stat({ bigint: true }), stat(fdPath(from), { bigint: true }),
    ]).catch(() => { throw new VaultScanError("VAULT_SCAN_UNAVAILABLE"); });
    if (!sameEntry(opened, anchored)) throw new VaultScanError("VAULT_SCAN_UNAVAILABLE");

    for (const part of parts) {
      const path = childPath(current, part);
      const expected = await lstat(path, { bigint: true });
      if (!expected.isDirectory()) throw new VaultScanError("INVALID_VAULT_ROOT");
      const next = await openDirectory(path, expected);
      if (!next) throw new VaultScanError("INVALID_VAULT_ROOT");
      // Assign first so error cleanup cannot leak the new handle.
      const previous = current;
      current = next;
      await previous.close();
    }
    return current;
  } catch (error) {
    await current.close().catch(() => {});
    if (error instanceof VaultScanError) throw error;
    if (["ENOENT", "ENOTDIR", "ELOOP"].includes(String(errorCode(error)))) {
      throw new VaultScanError("INVALID_VAULT_ROOT");
    }
    throw new VaultScanError("VAULT_SCAN_UNAVAILABLE");
  }
}

function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function foldVaultName(raw: string): string {
  return raw.normalize("NFC").toLowerCase().normalize("NFC");
}

function nameInfo(raw: string, directory: boolean): Name {
  const nfc = raw.normalize("NFC");
  return { raw, nfc, folded: foldVaultName(raw), order: directory ? nfc + "/" : nfc };
}

function isExcluded(name: Name): boolean {
  // Compatibility normalization is for filtering only, never for opening
  // files or manufacturing evidence paths.
  const normalized = name.raw.normalize("NFKC");
  const tokenize = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-");
  const tokens = tokenize(normalized);
  const camelTokens = tokenize(normalized.replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2"));
  return name.raw.startsWith(".") || excludedName.test(tokens)
    || excludedName.test(camelTokens) || sensitiveKoreanName.test(tokens);
}

function markExhausted(work: Work) {
  work.truncated = true;
  work.exhausted = true;
}

async function list(parent: FileHandle, work: Work): Promise<Name[]> {
  const names: Name[] = [];
  try {
    const dir = await opendir(fdPath(parent), { bufferSize: 32 });
    for await (const child of dir) {
      if (work.inspected === maxEntries) {
        // Do not return a partial directory: enumeration order at this limit
        // is filesystem-dependent and cannot prove collisions were absent.
        markExhausted(work);
        return [];
      }
      work.inspected++;
      names.push(nameInfo(child.name, child.isDirectory()));
    }
  } catch {
    work.skipped.unavailable++;
    return [];
  }
  const seen = new Set<string>();
  const collisions = new Set<string>();
  for (const { folded } of names) {
    if (seen.has(folded)) collisions.add(folded);
    seen.add(folded);
  }
  return names.filter(({ folded }) => {
    if (!collisions.has(folded)) return true;
    work.skipped.collision++;
    return false;
  }).sort((a, b) => compare(a.order, b.order));
}

function noteFile(found: BigIntStats): boolean {
  return found.isFile() && found.nlink === 1n;
}

async function readNote(path: string, expected: BigIntStats, notePath: string, work: Work) {
  if (expected.size > BigInt(maxNoteBytes)) {
    work.skipped.oversized++;
    return;
  }
  const handle = await open(path, fileFlags);
  try {
    const initial = await handle.stat({ bigint: true });
    if (!sameEntry(expected, initial) || !noteFile(initial)) {
      work.skipped.unsafe++;
      return;
    }
    if (initial.size > BigInt(maxNoteBytes)) {
      work.skipped.oversized++;
      return;
    }

    const data = Buffer.alloc(Number(initial.size) + 1);
    let offset = 0;
    while (offset < data.length) {
      const { bytesRead } = await handle.read(data, offset, data.length - offset, null);
      if (bytesRead === 0) break;
      offset += bytesRead;
    }
    if (offset > maxNoteBytes) {
      work.skipped.oversized++;
      return;
    }
    const final = await handle.stat({ bigint: true });
    if (!noteFile(final) || final.size !== initial.size || final.ctimeNs !== initial.ctimeNs
        || final.mtimeNs !== initial.mtimeNs || BigInt(offset) !== initial.size) {
      work.skipped.unavailable++;
      return;
    }
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(data.subarray(0, offset));
    } catch {
      work.skipped.invalidEncoding++;
      return;
    }
    work.notes.push({ notePath, text });
  } finally {
    await handle.close();
  }
}

async function scanDirectory(dir: FileHandle, prefix: string, depth: number, device: bigint, work: Work) {
  for (const name of await list(dir, work)) {
    if (work.exhausted) return;
    if (isExcluded(name)) {
      work.skipped.excluded++;
      continue;
    }
    const notePath = `${prefix}/${name.nfc}`;
    if (unsafeName.test(name.raw) || !RelativePathSchema.safeParse(notePath).success) {
      work.skipped.unsafe++;
      continue;
    }

    const path = childPath(dir, name.raw);
    try {
      const found = await lstat(path, { bigint: true });
      if (found.dev !== device || found.isSymbolicLink()) {
        work.skipped.unsafe++;
      } else if (found.isDirectory()) {
        if (depth === maxDepth) {
          work.skipped.excluded++;
          work.truncated = true;
          continue;
        }
        const child = await openDirectory(path, found);
        if (!child) {
          work.skipped.unsafe++;
          continue;
        }
        try {
          await scanDirectory(child, notePath, depth + 1, device, work);
        } finally {
          await child.close();
        }
      } else if (!noteFile(found)) {
        work.skipped.unsafe++;
      } else if (!name.folded.endsWith(".md")) {
        work.skipped.excluded++;
      } else {
        if (work.reads === maxNotes) {
          markExhausted(work);
          return;
        }
        work.reads++;
        await readNote(path, found, notePath, work);
      }
    } catch (error) {
      const code = errorCode(error);
      if (code === "ELOOP" || code === "ENOTDIR") work.skipped.unsafe++;
      else work.skipped.unavailable++;
    }
  }
}

/**
 * Read only approved PARA roots; only the internal parser gets transient
 * Markdown text. The walker never opens excluded names and never writes.
 * Linux-specific descriptor anchoring protects against symlink substitution;
 * it is not a sandbox against same-device bind mounts or concurrent editors.
 */
export async function walkVault(root: string): Promise<{ notes: Note[]; skipped: SkipCounts; truncated: boolean }> {
  const handle = await openVaultRoot(root);
  const work: Work = { notes: [], skipped: counts(), inspected: 0, reads: 0, truncated: false, exhausted: false };
  try {
    const { dev } = await handle.stat({ bigint: true });
    for (const name of paraRoots) {
      if (work.exhausted) break;
      const path = childPath(handle, name);
      try {
        const found = await lstat(path, { bigint: true });
        if (!found.isDirectory() || found.dev !== dev) {
          work.skipped.unsafe++;
          continue;
        }
        const child = await openDirectory(path, found);
        if (!child) {
          work.skipped.unsafe++;
          continue;
        }
        try {
          await scanDirectory(child, name, 1, dev, work);
        } finally {
          await child.close();
        }
      } catch (error) {
        const code = errorCode(error);
        // PARA roots are optional; missing folders are not warning events.
        if (code === "ENOENT") continue;
        if (code === "ELOOP" || code === "ENOTDIR") work.skipped.unsafe++;
        else work.skipped.unavailable++;
      }
    }
  } catch {
    throw new VaultScanError("VAULT_SCAN_UNAVAILABLE");
  } finally {
    await handle.close().catch(() => { throw new VaultScanError("VAULT_SCAN_UNAVAILABLE"); });
  }

  const { notes, skipped, truncated } = work;
  notes.sort((a, b) => compare(a.notePath, b.notePath));
  return { notes, skipped, truncated };
}
