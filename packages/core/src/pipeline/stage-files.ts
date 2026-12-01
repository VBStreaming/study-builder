import { constants } from "node:fs";
import type { Stats } from "node:fs";
import { lstat, mkdir, open, rename, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { CheckpointError } from "./output-lease.js";

export const MAX_CHECKPOINT_BYTES = 1024 * 1024;

function errorCode(error: unknown): unknown {
  return error instanceof Error && "code" in error ? error.code : undefined;
}

export async function entry(path: string) {
  try {
    return await lstat(path);
  } catch (error) {
    if (errorCode(error) === "ENOENT") return undefined;
    throw new CheckpointError("OUTPUT_IO");
  }
}

/** Create a fixed subdirectory under an already leased OUT without following a link. */
export async function ensurePrivateDirectory(path: string) {
  try {
    await mkdir(path, { mode: 0o700 });
  } catch (error) {
    if (errorCode(error) !== "EEXIST") throw new CheckpointError("OUTPUT_IO");
  }
  if (!await hasPrivateDirectory(path)) throw new CheckpointError("UNSAFE_OUTPUT_PATH");
}

/** Return false for a missing sidecar directory; refuse unsafe existing entries. */
export async function hasPrivateDirectory(path: string): Promise<boolean> {
  const info = await entry(path);
  if (!info) return false;
  const uid = process.getuid?.();
  if (!info.isDirectory() || (uid !== undefined && info.uid !== uid)) {
    throw new CheckpointError("UNSAFE_OUTPUT_PATH");
  }
  return true;
}

function isPrivateFile(info: Stats): boolean {
  const uid = process.getuid?.();
  return info.isFile() && info.nlink === 1 && (uid === undefined || info.uid === uid);
}

export async function assertArtifact(path: string) {
  const info = await entry(path);
  if (info !== undefined && !isPrivateFile(info)) throw new CheckpointError("UNSAFE_OUTPUT_PATH");
}

export async function readArtifact(path: string, maximum = MAX_CHECKPOINT_BYTES): Promise<Buffer | undefined> {
  for (;;) {
    const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK).catch((error: unknown) => {
      if (errorCode(error) === "ENOENT") return undefined;
      if (errorCode(error) === "ELOOP") throw new CheckpointError("UNSAFE_OUTPUT_PATH");
      throw new CheckpointError("OUTPUT_IO");
    });
    if (handle === undefined) return undefined;
    try {
      const info = await handle.stat();
      // An atomic replacement can unlink the opened inode before fstat. Reopen
      // the current path and apply the same ownership, link and size checks.
      if (info.nlink === 0) continue;
      if (!isPrivateFile(info)) throw new CheckpointError("UNSAFE_OUTPUT_PATH");
      if (info.size > maximum) return undefined;

      const buffer = Buffer.alloc(info.size + 1);
      let offset = 0;
      while (offset < buffer.length) {
        const { bytesRead } = await handle.read(buffer, offset, buffer.length - offset, null);
        if (bytesRead === 0) break;
        offset += bytesRead;
      }
      return offset === info.size ? buffer.subarray(0, offset) : undefined;
    } catch (error) {
      if (error instanceof CheckpointError) throw error;
      throw new CheckpointError("OUTPUT_IO");
    } finally {
      await handle.close().catch(() => { throw new CheckpointError("OUTPUT_IO"); });
    }
  }
}

export function parseArtifact(bytes: Buffer): unknown {
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return undefined;
  }
}

export async function invalidateArtifact(path: string) {
  await assertArtifact(path);
  try {
    await unlink(path);
  } catch (error) {
    if (errorCode(error) !== "ENOENT") throw new CheckpointError("OUTPUT_IO");
  }
}

export async function writeArtifact(path: string, bytes: Buffer) {
  await assertArtifact(path);
  const temporary = `${path}.${randomUUID()}.tmp`;
  const handle = await open(temporary, "wx", 0o600).catch(() => { throw new CheckpointError("OUTPUT_IO"); });
  try {
    try {
      await handle.writeFile(bytes);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await rename(temporary, path);
  } catch {
    await unlink(temporary).catch(() => {});
    throw new CheckpointError("OUTPUT_IO");
  }
}
