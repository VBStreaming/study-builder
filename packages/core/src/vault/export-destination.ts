import type { BigIntStats } from "node:fs";
import { lstat, opendir } from "node:fs/promises";
import type { FileHandle } from "node:fs/promises";
import { normalizeTopic } from "../domain/request.js";
import { IdSchema } from "../domain/wire.js";
import { sha256 } from "../pipeline/canonical-json.js";
import { childPath, fdPath, foldVaultName, maxEntries, openDirectory, openVaultRoot, VaultScanError } from "./walk.js";

type Match = { name: string; folded: string; path: string; stat: BigIntStats };

function unavailable(): never {
  throw new VaultScanError("VAULT_SCAN_UNAVAILABLE");
}

async function matchingEntries(parent: FileHandle, names: readonly string[], device: bigint) {
  const wanted = new Set(names.map(foldVaultName));
  const matches: Match[] = [];
  const directory = await opendir(fdPath(parent));
  let inspected = 0;
  for await (const entry of directory) {
    if (++inspected > maxEntries) unavailable();
    const folded = foldVaultName(entry.name);
    if (!wanted.has(folded)) continue;
    const path = childPath(parent, entry.name);
    const stat = await lstat(path, { bigint: true });
    if (stat.isSymbolicLink() || stat.dev !== device) unavailable();
    matches.push({ name: entry.name, folded, path, stat });
  }
  return matches;
}

/** Inspect names in the selected vault. Never open a chapter or return a discovered name. */
export async function previewVaultDestination(root: string, topic: string, chapterIds: readonly string[]) {
  const normalized = normalizeTopic(topic);
  const portableName = IdSchema.safeParse(normalized).success && !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(normalized);
  const topicId = portableName ? normalized : `topic-${sha256(normalized).slice(0, 20)}`;
  if (chapterIds.some((id) => !IdSchema.safeParse(id).success) || new Set(chapterIds).size !== chapterIds.length) {
    unavailable();
  }
  const parts = ["30-Knowledge", "Textbooks", topicId];
  const destination = parts.join("/") + "/";
  const filenames = chapterIds.map((id) => id + ".md");
  const collisions = new Set<string>();
  let directory = await openVaultRoot(root);
  try {
    const { dev } = await directory.stat({ bigint: true });
    for (const [i, name] of parts.entries()) {
      const matches = await matchingEntries(directory, [name], dev);
      if (!matches.length) return { destination, filenames, collisions: [...collisions] };
      if (matches.length > 1) unavailable();
      const match = matches[0];
      if (i === parts.length - 1 || match.name !== name || !match.stat.isDirectory()) {
        collisions.add(parts.slice(0, i + 1).join("/") + "/");
      }
      if (!match.stat.isDirectory()) return { destination, filenames, collisions: [...collisions] };
      const child = await openDirectory(match.path, match.stat);
      if (!child) unavailable();
      const previous = directory;
      directory = child;
      await previous.close();
    }
    const matches = await matchingEntries(directory, filenames, dev);
    const occupied = new Set(matches.map((match) => match.folded));
    for (const filename of filenames) {
      if (occupied.has(filename)) collisions.add(destination + filename);
    }
    return { destination, filenames, collisions: [...collisions] };
  } catch {
    unavailable();
  } finally {
    await directory.close().catch(unavailable);
  }
}
