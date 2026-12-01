import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { parseArgs } from "node:util";
import {
  createJobService, FixtureSelectionError, JobErrorCodeSchema,
  exportPreview, inspectPublishedTextbook, selectFixtureVault, unknownChapterLinks,
} from "@study-builder/core";
import type { Provider } from "@study-builder/core";

class UsageError extends Error { readonly code = "INVALID_ARGUMENTS"; }

function parseGenerate(args: string[]) {
  try {
    const { values, tokens } = parseArgs({
      args, tokens: true, strict: true, allowPositionals: false,
      options: {
        topic: { type: "string" }, out: { type: "string" }, vault: { type: "string" },
        sources: { type: "string" }, resume: { type: "boolean" },
        provider: { type: "string" }, model: { type: "string" },
        "share-profile": { type: "boolean" },
      },
    });
    // A repeated option should not silently redirect a generation.
    const names = tokens.flatMap((t) => t.kind === "option" ? [t.name] : []);
    if (new Set(names).size !== names.length || !values.topic?.trim() || !values.out?.trim()
        || values.vault?.trim() === "" || values.sources?.trim() === ""
        || values.model?.trim() === "") throw new UsageError();
    const provider = values.provider ?? "mock";
    if (provider !== "mock" && provider !== "codex" && provider !== "http") throw new UsageError();
    if (provider === "mock" && values.model !== undefined) throw new UsageError();
    return {
      topic: values.topic, out: values.out, sources: values.sources, resume: values.resume,
      provider: provider as "mock" | "codex" | "http",
      model: values.model, shareProfile: values["share-profile"],
      vault: values.vault === undefined ? undefined : selectFixtureVault(values.vault),
    };
  } catch (error) {
    if (error instanceof FixtureSelectionError) throw error;
    throw new UsageError();
  }
}

function failure(code: string, status?: { id: string; stage: string }) {
  console.error(status ? `job=${status.id} stage=${status.stage} error=${code}` : code);
  if (["VERIFICATION_FAILED", "UNKNOWN_CONCEPT_ID", "UNSUPPORTED_CLAIM"].includes(code)) return 4;
  if (["INVALID_ARGUMENTS", "INVALID_REQUEST", "SOURCE_PACK_REQUIRED", "INVALID_SOURCE_PACK", "INVALID_VAULT_ROOT",
    "VAULT_SCAN_UNAVAILABLE", "VAULT_NOT_ALLOWED", "VAULT_OUTPUT_OVERLAP", "UNSAFE_OUTPUT_PATH", "OUTPUT_NOT_OWNED",
    "OUTPUT_BUSY", "PUBLISHED_OUTPUT", "NOT_PUBLISHED", "PROFILE_CONSENT_REQUIRED"].includes(code)) return 2;
  return 3;
}

function handleError(error: unknown) {
  if (error instanceof UsageError) return failure(error.code);
  const code = error instanceof Error && "code" in error ? error.code : undefined;
  if (code === "NOT_PUBLISHED") return failure(code);
  const safe = JobErrorCodeSchema.safeParse(code);
  return failure(safe.success ? safe.data : "JOB_FAILED");
}

/** Provider injection belongs to the offline integration harness, not to command-line options. */
export async function generateCommand(args: string[], provider?: Provider): Promise<number> {
  try {
    const { out, provider: kind, model, shareProfile, ...request } = parseGenerate(args);
    const liveProvider = kind !== "mock" && model ? { kind, model, adapter: provider } : undefined;
    const service = createJobService({ out, provider, liveProvider });
    const { id } = await service.createJob({ ...request, provider: kind, model, shareProfile });
    for (;;) {
      const job = await service.getJob(id);
      if (job.status === "failed") return failure(job.error.code, job);
      if (job.status === "done") {
        await service.getTextbook(id);
        console.log(join(resolve(out), "bundle", "manifest.json"));
        return 0;
      }
      await delay(25);
    }
  } catch (error) { return handleError(error); }
}

export async function inspectCommand(args: string[]): Promise<number> {
  try {
    if (args.length !== 1 || !args[0].trim() || args[0].startsWith("-")) throw new UsageError();
    const { manifest, chapters, quizzes, exercises } = await inspectPublishedTextbook(args[0]);
    console.log(`${manifest.title} (${manifest.topic})`);
    for (const chapter of manifest.chapters) {
      const quiz = quizzes.find((q) => q.chapterId === chapter.id)!;
      const exerciseCount = exercises.filter((e) => e.chapterId === chapter.id).length;
      console.log(`${chapter.title} | mastery=${chapter.mastery.level} | quizItems=${quiz.items.length} | exercises=${exerciseCount}`);
      for (const section of chapter.sections) console.log(`  ${section.title} | mastery=${section.mastery.level}`);
    }
    for (const { chapterId, target } of unknownChapterLinks(chapters)) {
      console.log(`warning=UNKNOWN_CHAPTER_LINK chapter=${chapterId} target=./${target}.md`);
    }
    return 0;
  } catch (error) { return handleError(error); }
}

function parsePreview(args: string[]) {
  try {
    const { values, tokens } = parseArgs({
      args, tokens: true, strict: true, allowPositionals: false,
      options: { out: { type: "string" }, vault: { type: "string" } },
    });
    const names = tokens.flatMap((token) => token.kind === "option" ? [token.name] : []);
    if (new Set(names).size !== names.length || !values.out?.trim() || values.vault?.trim() === "") {
      throw new UsageError();
    }
    return { out: values.out, vault: values.vault };
  } catch {
    throw new UsageError();
  }
}

export async function exportPreviewCommand(args: string[]): Promise<number> {
  try {
    const { indexPath, proposal } = await exportPreview(parsePreview(args));
    if (proposal) {
      console.log(`destination=${proposal.destination}`);
      for (const filename of proposal.filenames) console.log(`chapter=${filename}`);
      console.log(`collisions=${proposal.collisions.length}`);
      for (const path of proposal.collisions) console.log(`collision=${path}`);
    }
    console.log(indexPath);
    return 0;
  } catch (error) { return handleError(error); }
}
