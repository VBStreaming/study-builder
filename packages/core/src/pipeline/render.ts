import { conceptDictionary } from "../domain/concept-references.js";
import { AssessmentsSchema } from "../domain/assessment.js";
import { CurriculumSchema } from "../domain/curriculum.js";
import { DraftsSchema } from "../domain/drafts.js";
import type { DraftChapter } from "../domain/drafts.js";
import type { TextbookContent } from "../domain/job.js";
import { checkProfile, LearnerProfileSchema, projectContext } from "../domain/profile.js";
import type { ApplicationContextProjection, LearnerProfile } from "../domain/profile.js";
import { PUBLISH_ALGORITHM_VERSION } from "../domain/publish.js";
import type { PublishIntent } from "../domain/publish.js";
import { GenerateRequestSchema } from "../domain/request.js";
import {
  BibliographySchema, chapterResourcePaths, textbookEvidence, TextbookManifestSchema, validateTextbookManifest,
} from "../domain/textbook.js";
import type { Bibliography, ResourceRef, TextbookManifest } from "../domain/textbook.js";
import { normalizeReviewedText, VerificationReportSchema } from "../domain/verification.js";
import type { SupportedClaim } from "../domain/verification.js";
import { IdSchema, SCHEMA_VERSION } from "../domain/wire.js";
import type { JsonValue } from "../providers/port.js";
import { canonicalJson, digestJson, sha256 } from "./canonical-json.js";
import type { CheckpointPayload } from "./checkpoints.js";
import type { StudyInput } from "./intake.js";
import { CheckpointError } from "./output-lease.js";
import { MAX_CHECKPOINT_BYTES } from "./stage-files.js";
import { verifyDrafts } from "./verification.js";

const masteryHint = { known: "핵심 복습", partial: "아는 내용에서 이어가기", unknown: "기초부터 학습" } as const;
const referencesHeading = "## 참고 자료";
const contextExample = {
  "loan-service": "가상의 대출 서비스에서 대출 기록의 소유자가 누구인지 생각해 봅시다.",
  "service-api": "가상의 서비스 API에서 다른 서비스에 어떤 요청을 보낼지 생각해 봅시다.",
  "batch-job": "가상의 배치 작업에서 읽기와 쓰기의 경계를 어디에 둘지 생각해 봅시다.",
} as const;

function invalid(): never {
  throw new CheckpointError("INVALID_STAGE_OUTPUT");
}

const markdownPunctuation = /[\\`*_{}\[\]()#+\-.!|~:/@]/g;
const escapedMarkdownPunctuation = new RegExp(`\\\\(${markdownPunctuation.source})`, "g");

function escapeMarkdownText(text: string): string {
  return text.replace(markdownPunctuation, "\\$&")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export function markdownText(text: string, preserveChapterLinks = false): string {
  if (!preserveChapterLinks) return escapeMarkdownText(normalizeReviewedText(text));
  const source = text.normalize("NFC");
  let result = "";
  let start = 0;
  // Match before folding whitespace so a malformed multiline label stays literal.
  for (const match of source.matchAll(/(?<![!\\])\[([^\[\]\\\r\n]+)\]\(\.\/([a-z0-9-]{1,64})\.md\)/g)) {
    const [link, label, id] = match;
    if (!label.trim() || !IdSchema.safeParse(id).success) continue;
    result += escapeMarkdownText(source.slice(start, match.index)) + `[${escapeMarkdownText(label)}](./${id}.md)`;
    start = match.index + link.length;
  }
  return normalizeReviewedText(result + escapeMarkdownText(source.slice(start)));
}

function readerSectionMarkdown(markdown: string): string {
  // Only escaped characters came from authored text. Keep generated headings, labels
  // and citations intact while keeping escaped markup literal.
  return markdown.split("\n").map((line) => line.replace(escapedMarkdownPunctuation, (match, char: string, at: number) => {
    const next = line[at + match.length];
    const blockMarker = (at === 0 && "#-+".includes(char) && (!next || next === " " || next === "\\"))
      || (".)".includes(char) && next === " " && at <= 9 && /^\d+$/.test(line.slice(0, at)))
      || (char === "#" && line.startsWith("## ") && line[at - 1] === " " && /^(?:\\#)+$/.test(line.slice(at)));
    const urlMarker = (char === ":" && line.startsWith("\\/\\/", at + match.length))
      || (char === "." && line.slice(Math.max(0, at - 3), at).toLowerCase() === "www");
    const literalSlash = char === "\\" && (!next || /[\p{P}\p{S}]/u.test(next));
    return "[]*_`~|@".includes(char) || blockMarker || urlMarker || literalSlash
      ? `&#${char.charCodeAt(0)};` : char;
  })).join("\n");
}

type ChapterLink = { text: string; stepId: string };

// Escaped authored brackets have become entities after readerSectionMarkdown.
const publishedChapterLink = /(?<!!)\[([^\[\]\n]*)\]\(\.\/([^/\\?#()\s]+)\.md\)/g;

export function unknownChapterLinks(chapters: TextbookContent["chapters"]) {
  const known = new Set(chapters.map(({ id }) => id));
  return chapters.flatMap(({ id, markdown }) => {
    const missing = new Set<string>();
    for (const [, , target] of readerSectionMarkdown(markdown).matchAll(publishedChapterLink)) {
      if (!known.has(target) && IdSchema.safeParse(target).success) missing.add(target);
    }
    return Array.from(missing, (target) => ({ chapterId: id, target }));
  });
}

function readerMarkdownWithChapterLinks(markdown: string, targets: ReadonlyMap<string, ChapterLink>, links?: ChapterLink[]) {
  return readerSectionMarkdown(markdown).replace(publishedChapterLink,
    (_match, label: string, id: string) => {
      const target = targets.get(id);
      if (!target) return label;
      links?.push(target);
      return `[${readerSectionMarkdown(markdownText(target.text))}](#step/${target.stepId})`;
    });
}

function promptKey(text: string): string {
  const normalized = normalizeReviewedText(text);
  return normalized.replace(/[.!?。！？]+$/u, "").trimEnd() || normalized;
}

function chapterContext(context: ApplicationContextProjection | undefined): string[] {
  if (!context) return [];
  const tags = [...new Set([...context.stack, ...context.infra])].sort();
  const settings = tags.length ? ` (학습 환경: ${tags.join(", ")})` : "";
  return [`**적용 맥락:** ${contextExample[context.projectKind]}${settings}`, ""];
}

function anchor(id: string) {
  return `<a id="${id}"></a>`;
}

function sourceNumber(numbers: Map<string, number>, id: string) {
  const n = numbers.get(id) ?? numbers.size + 1;
  numbers.set(id, n);
  return n;
}

/** Project the receipt-bound Markdown using the same section boundaries and citation numbering as publication. */
export function lessonChapterMarkdown(
  chapter: TextbookManifest["chapters"][number], markdown: string,
  claims: readonly SupportedClaim[], sources: ReadonlyMap<string, Bibliography["sources"][number]>,
  targets: ReadonlyMap<string, ChapterLink>, hasObjectives: boolean,
) {
  const appendixStart = markdown.lastIndexOf(`\n\n${referencesHeading}\n\n`);
  if (appendixStart < 0) throw new CheckpointError("PUBLISHED_OUTPUT");
  const body = markdown.slice(0, appendixStart);
  const spans = chapter.sections.map(({ id }) => {
    const marker = `\n\n${anchor(id)}\n\n`;
    const start = body.indexOf(marker);
    if (start < 0) throw new CheckpointError("PUBLISHED_OUTPUT");
    return { start, heading: start + marker.length };
  });
  const title = `# ${markdownText(chapter.title)}\n\n`;
  if (!body.startsWith(title)) throw new CheckpointError("PUBLISHED_OUTPUT");
  const links: ChapterLink[] = [];
  const intro = readerMarkdownWithChapterLinks(body.slice(title.length, spans[0].start), targets, links);
  const numbers = new Map<string, number>();
  const sections = chapter.sections.map(({ id, title, mastery }, i) => {
    const markdown = body.slice(spans[i].heading, spans[i + 1]?.start);
    if (!markdown.startsWith(`## ${markdownText(title)}\n\n`)) throw new CheckpointError("PUBLISHED_OUTPUT");
    // Verification visits factual blocks in their rendered order. Each source gets
    // one chapter number even if several claims or sections cite it.
    const cited = new Set(claims.filter(({ sectionId }) => sectionId === id).map(({ sourceId }) => sourceId));
    const references = [...cited].map((sourceId) => {
      const source = sources.get(sourceId);
      if (!source) throw new CheckpointError("PUBLISHED_OUTPUT");
      const { title, url, locator } = source;
      return { sourceId, title, url, locator, n: sourceNumber(numbers, sourceId) };
    });
    const sectionMarkdown = hasObjectives
      ? markdown.replace(/^(## [^\n]+\n\n\*\*학습 모드:\*\*[^\n]*)(?:\n\*\*목표:\*\*[^\n]*)+/, "$1")
      : markdown;
    return { id, title, markdown: readerMarkdownWithChapterLinks(sectionMarkdown, targets), mastery, references };
  });
  return { intro, ...(links.length > 0 && { links }), sections };
}

function referencedNotes(curriculum: TextbookManifest["chapters"], profile: LearnerProfile): TextbookManifest["referencedNotes"] {
  const notes = textbookEvidence(curriculum);
  for (const notePath of profile.context?.supportingNotes ?? []) {
    if (!notes.has(notePath)) notes.set(notePath, new Set());
  }
  return [...notes].map(([notePath, concepts]) => ({ notePath, concepts: [...concepts].sort() }))
    .sort((left, right) => left.notePath < right.notePath ? -1 : left.notePath === right.notePath ? 0 : 1);
}

function renderChapter(
  chapter: DraftChapter,
  input: StudyInput,
  claims: ReadonlyMap<string, SupportedClaim>,
  context: ApplicationContextProjection | undefined,
  algorithmVersion: PublishIntent["algorithmVersion"],
  preserveChapterLinks: boolean,
): Buffer {
  const sources = new Map(input.pack.sources.map((source) => [source.id, source]));
  const objectives = new Map(input.pack.objectives.map(({ id, outcome }) => [id, outcome]));
  const lines = [`# ${markdownText(chapter.title)}`, ""];
  if (chapter.prerequisiteIds.length) {
    lines.push(`**먼저 읽을 장:** ${chapter.prerequisiteIds.map((id) => `[${id}](./${id}.md)`).join(", ")}`, "");
  }
  lines.push(...chapterContext(context));

  const useOrder = new Map<string, number>();
  for (const { id, title, mastery, objectiveId, activity, blocks } of chapter.sections) {
    const objective = objectives.get(objectiveId);
    if (!objective) return invalid();
    lines.push(anchor(id), "", `## ${markdownText(title)}`, "",
      `**학습 모드:** ${masteryHint[mastery.level]}`,
      `**목표:** ${markdownText(objective)}`, "");
    const activityKey = promptKey(activity);
    let activityShown = false;
    for (const block of blocks) {
      if (block.kind === "illustration") {
        if (algorithmVersion >= 2 && promptKey(block.prompt) === activityKey) {
          if (activityShown) continue;
          activityShown = true;
        }
        lines.push(`**가상 예시·질문:** ${markdownText(block.prompt, preserveChapterLinks)}`, "");
      } else {
        const checked = claims.get(block.id);
        if (!checked || checked.chapterId !== chapter.id || checked.sectionId !== id) return invalid();
        const n = sourceNumber(useOrder, checked.sourceId);
        lines.push(`${markdownText(block.statement, preserveChapterLinks)} [출처 ${n}](#source-${checked.sourceId})`, "");
      }
    }
    if (!activityShown) lines.push(`**활동:** ${markdownText(activity, preserveChapterLinks)}`, "");
  }

  lines.push(referencesHeading, "");
  for (const [sourceId, number] of useOrder) {
    const source = sources.get(sourceId);
    if (!source) return invalid();
    // The source pack already restricts protocols; keep delimiters out of the Markdown destination.
    const url = new URL(source.url).href.replace(/[<>"()']/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
    lines.push(anchor(`source-${source.id}`), "",
      `${number}. [${markdownText(source.title)}](<${url}>) — ${markdownText(source.locator)}`, "");
  }
  return Buffer.from(lines.join("\n"));
}

function jsonBytes(value: JsonValue): Buffer {
  return Buffer.from(canonicalJson(value) + "\n");
}

/** Render a complete book from the trusted local checkpoint boundary, with no filesystem effects. */
export function renderBundle(
  input: StudyInput,
  outputs: ReadonlyMap<string, CheckpointPayload>,
  algorithmVersion: PublishIntent["algorithmVersion"] = PUBLISH_ALGORITHM_VERSION,
  { literalChapterLinks = false } = {},
): {
  manifest: TextbookManifest;
  files: ReadonlyMap<string, Buffer>;
} {
  const request = GenerateRequestSchema.safeParse(outputs.get("request"));
  const profile = LearnerProfileSchema.safeParse(outputs.get("profile"));
  const curriculum = CurriculumSchema.safeParse(outputs.get("curriculum"));
  const drafts = DraftsSchema.safeParse(outputs.get("drafts"));
  const verification = VerificationReportSchema.safeParse(outputs.get("verification"));
  const assessments = AssessmentsSchema.safeParse(outputs.get("assessments"));
  const dictionary = conceptDictionary(input.pack);
  if (curriculum.success) dictionary.requireChapters(curriculum.data.chapters);
  if (drafts.success) dictionary.requireChapters(drafts.data.chapters);
  if (assessments.success) {
    for (const { quiz, exercise } of assessments.data.chapters) {
      dictionary.requireIds(exercise.conceptIds);
      for (const item of quiz.items) dictionary.requireIds(item.conceptIds);
    }
  }
  if (!request.success || canonicalJson(request.data) !== canonicalJson(input.request)
      || !profile.success || !checkProfile(profile.data, input.pack)
      || !curriculum.success || curriculum.data.topic !== request.data.topic || !drafts.success
      || !verification.success || verification.data.status !== "passed" || !assessments.success
      || canonicalJson(verification.data) !== canonicalJson(verifyDrafts(curriculum.data, drafts.data, input.pack))
      || assessments.data.chapters.length !== curriculum.data.chapters.length) return invalid();

  const claims = new Map(verification.data.claims.map((claim) => [claim.id, claim]));
  const context = projectContext(profile.data);
  const files = new Map<string, Buffer>();
  const add = (path: string, bytes: Buffer): ResourceRef => {
    if (files.has(path) || bytes.length > MAX_CHECKPOINT_BYTES) return invalid();
    files.set(path, bytes);
    return { path, sha256: sha256(bytes) };
  };

  const chapters = curriculum.data.chapters.map((chapter, index) => {
    const { id, conceptIds, objectiveIds } = chapter;
    const { chapterId, quiz, exercise } = assessments.data.chapters[index];
    if (chapterId !== id || quiz.chapterId !== id || exercise.chapterId !== id
        || exercise.conceptIds.some((concept) => !conceptIds.includes(concept))
        || exercise.objectiveIds.some((objective) => !objectiveIds.includes(objective))
        || quiz.items.some((item) => canonicalJson(item.conceptIds) !== canonicalJson([...new Set(item.claimIds.map((id) =>
          chapter.sections.find((section) => section.id === claims.get(id)?.sectionId)?.conceptId ?? ""))])
          || !objectiveIds.includes(item.objectiveId) || item.correctIndex >= item.options.length
          || item.claimIds.some((id) => {
            const claim = claims.get(id);
            return claim?.chapterId !== chapterId
              || !chapter.sections.some((section) => section.id === claim.sectionId && section.objectiveId === item.objectiveId);
          }))) return invalid();
    const paths = chapterResourcePaths(id);
    return { ...chapter,
      markdown: add(paths.markdown, renderChapter(drafts.data.chapters[index], input, claims, context,
        algorithmVersion, algorithmVersion >= 2 && !literalChapterLinks)),
      quiz: add(paths.quiz, jsonBytes(quiz)),
      exercise: add(paths.exercise, jsonBytes(exercise)),
    };
  });

  const usedSources = new Set(verification.data.claims.map(({ sourceId }) => sourceId));
  const bibliography = BibliographySchema.safeParse({
    schemaVersion: SCHEMA_VERSION, sources: input.pack.sources.filter(({ id }) => usedSources.has(id)),
  });
  if (!bibliography.success) return invalid();

  const candidate = {
    ...curriculum.data, chapters,
    referencedNotes: referencedNotes(chapters, profile.data),
    sources: add("sources.json", jsonBytes(bibliography.data)),
    verification: add("verification.json", jsonBytes(verification.data)),
  };
  const manifest = TextbookManifestSchema.safeParse({
    ...candidate,
    id: `book-${digestJson(candidate).slice(0, 24)}`,
  });
  if (!manifest.success || !validateTextbookManifest(manifest.data)) return invalid();
  add("manifest.json", jsonBytes(manifest.data));
  return { manifest: manifest.data, files };
}
