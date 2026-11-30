import { constants } from "node:fs";
import { open, readdir } from "node:fs/promises";
import { z } from "zod";
import { GenerateRequestSchema, normalizeTopic } from "../domain/request.js";
import type { GenerateRequest } from "../domain/request.js";
import { requireSourcePack, SourcePackError, validateSourcePack } from "../domain/source-pack.js";
import type { SourcePack } from "../domain/source-pack.js";
import { SCHEMA_VERSION } from "../domain/wire.js";
import { digestJson } from "./canonical-json.js";

const bundledDirectory = new URL("../../../../content/packs/", import.meta.url);
const maxSourceBytes = 1024 * 1024;
const inputSchema = GenerateRequestSchema.pick({ topic: true, caps: true, provider: true })
  .extend({ sources: z.string().min(1).max(4096).regex(/\S/).optional() });

export interface StudyIntakeOptions {
  readonly topic: string;
  readonly caps?: GenerateRequest["caps"];
  readonly provider?: GenerateRequest["provider"];
  readonly sources?: string;
}

export interface StudyInput {
  readonly request: GenerateRequest;
  readonly pack: SourcePack;
}

export class IntakeError extends Error {
  constructor(readonly code: "INVALID_REQUEST" | "PROFILE_CONSENT_REQUIRED") {
    super(code);
    this.name = "IntakeError";
  }
}

async function readLocalPack(path: string | URL): Promise<unknown> {
  try {
    const handle = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
    try {
      const stat = await handle.stat();
      if (!stat.isFile() || stat.size > maxSourceBytes) throw new SourcePackError("INVALID_SOURCE_PACK");

      const data = Buffer.alloc(maxSourceBytes + 1);
      let length = 0;
      while (length < data.length) {
        const { bytesRead } = await handle.read(data, length, data.length - length);
        if (bytesRead === 0) break;
        length += bytesRead;
      }
      if (length > maxSourceBytes) throw new SourcePackError("INVALID_SOURCE_PACK");
      return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(data.subarray(0, length)));
    } finally {
      await handle.close();
    }
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      throw new SourcePackError("SOURCE_PACK_REQUIRED");
    }
    throw new SourcePackError("INVALID_SOURCE_PACK");
  }
}

/** Only repository-owned v1 pack files enter the discoverable local catalog. */
export async function listBundledPacks(): Promise<SourcePack[]> {
  const entries = await readdir(bundledDirectory, { withFileTypes: true });
  const files = entries.filter((e) => /^[a-z0-9]+(?:-[a-z0-9]+)*\.v1\.json$/.test(e.name));
  if (files.length > 32 || files.some((e) => !e.isFile())) throw new SourcePackError("INVALID_SOURCE_PACK");
  const packs = await Promise.all(files.map((e) => e.name).sort().map(async (name) =>
    validateSourcePack(await readLocalPack(new URL(name, bundledDirectory)))));
  const topics = packs.flatMap((pack) => pack.topicAliases.map(normalizeTopic));
  if (new Set(topics).size !== topics.length || new Set(packs.map((p) => p.id)).size !== packs.length) {
    throw new SourcePackError("INVALID_SOURCE_PACK");
  }
  return packs;
}

export async function prepareStudyInput(options: StudyIntakeOptions): Promise<StudyInput> {
  const parsed = inputSchema.safeParse({
    topic: typeof options.topic === "string" ? normalizeTopic(options.topic) : undefined,
    provider: options.provider === undefined ? { kind: "mock", seed: 0 } : options.provider,
    caps: options.caps === undefined ? { chapters: 2, sectionsPerChapter: 2 } : options.caps,
    sources: options.sources,
  });
  if (!parsed.success) throw new IntakeError("INVALID_REQUEST");

  const { topic, caps, provider, sources } = parsed.data;
  const pack = sources === undefined
    ? (await listBundledPacks()).find((p) => p.topicAliases.some((alias) => normalizeTopic(alias) === topic))
    : requireSourcePack(topic, await readLocalPack(sources));
  if (!pack) throw new SourcePackError("SOURCE_PACK_REQUIRED");
  const request: GenerateRequest = {
    schemaVersion: SCHEMA_VERSION,
    language: "ko",
    topic,
    caps,
    provider,
    pack: { id: pack.id, version: pack.version, digest: digestJson(pack) },
  };
  return { request, pack };
}
