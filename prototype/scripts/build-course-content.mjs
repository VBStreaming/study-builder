import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const courseRoot = join(root, "resources/course-sources/spring-course");
const manifest = JSON.parse(
  await readFile(join(courseRoot, "course-manifest.json"), "utf8"),
);
const practiceManifest = JSON.parse(
  await readFile(join(courseRoot, "practice-manifest.json"), "utf8"),
);
const practiceVerifierSource = await readFile(
  join(
    root,
    "resources/template-sources/spring-boot-rest/src/test/java/com/ducami/studymate/practice/PracticeVerificationTests.java",
  ),
  "utf8",
);
const documentIdByPageId = new Map(
  manifest.documents.map((document) => [document.sourcePageId, document.id]),
);

if (practiceManifest.version !== 3 || !Array.isArray(practiceManifest.units)) {
  throw new Error("practice-manifest.json은 version 3 units 배열이어야 합니다.");
}
const documentIds = new Set(manifest.documents.map((document) => document.id));
const practiceIds = new Set();
const commandIds = new Set();
for (const unit of practiceManifest.units) {
  const commandId = unit.verification?.commandId;
  const testClass = unit.verification?.args?.at(-1)?.match(/^\*(\w+)$/u)?.[1];
  const stringList = (value) =>
    Array.isArray(value)
    && value.length >= 2
    && value.every((item) => typeof item === "string" && item.trim().length >= 10);
  if (
    !Number.isSafeInteger(unit.id)
    || typeof unit.unitId !== "string"
    || practiceIds.has(unit.unitId)
    || typeof commandId !== "string"
    || commandIds.has(commandId)
    || !documentIds.has(unit.pageId)
    || typeof unit.deliverable !== "string"
    || unit.deliverable.trim().length < 5
    || !stringList(unit.requirements)
    || !stringList(unit.acceptance)
    || typeof unit.file !== "string"
    || unit.file.startsWith("/")
    || unit.file.split("/").includes("..")
    || (unit.verification.kind === "command"
      && testClass !== "StudymateApplicationTests"
      && !practiceVerifierSource.includes(`class ${testClass}`))
  ) {
    throw new Error(`실습 계약이 올바르지 않습니다: ${unit.unitId ?? "unknown"}`);
  }
  practiceIds.add(unit.unitId);
  commandIds.add(commandId);
}

function softenProse(value) {
  return value
    .replace(
      /\[([^\]]+)\]\(https:\/\/app\.notion\.com\/p\/([0-9a-f]{32})(?:#[^)]+)?\)/gu,
      (source, label, pageId) => {
        const documentId = documentIdByPageId.get(pageId);
        return documentId
          ? `[${label}](study-builder://page/${documentId})`
          : source;
      },
    )
    .replaceAll("까먹으셨을 겁니다", "기억이 흐릿할 수 있습니다")
    .replaceAll("확인해봅시다", "확인해 봅시다")
    .replaceAll("생각해봅시다", "생각해 봅시다")
    .replaceAll("구현해봅시다", "구현해 봅시다")
    .replaceAll("테스트 해봅니다", "테스트해 봅니다")
    .replaceAll("되어져", "되어")
    .replace(/<span[^>]*>(.*?)<\/span>/gu, "$1")
    .replaceAll("<br>", "\n")
    .replaceAll("<br/>", "\n")
    .trim();
}

function parseTable(lines) {
  const rows = [];
  for (const row of lines.join("\n").matchAll(/<tr>([\s\S]*?)<\/tr>/gu)) {
    rows.push(
      [...row[1].matchAll(/<td>([\s\S]*?)<\/td>/gu)].map((cell) =>
        softenProse(cell[1].replaceAll("\n", " ").trim()),
      ),
    );
  }
  const width = rows[0]?.length ?? 0;
  return width > 0 && rows.every((row) => row.length === width)
    ? rows.map((row) => row.join("\t")).join("\n")
    : "";
}

function parsePageLink(line) {
  const match = /^<page url="https:\/\/app\.notion\.com\/p\/([^"]+)">(.+)<\/page>$/u.exec(
    line.trim(),
  );
  if (!match) return null;
  const pageId = match[1].split("-").at(-1);
  const documentId = documentIdByPageId.get(pageId);
  return documentId
    ? `[${match[2]}](study-builder://page/${documentId})`
    : match[2];
}

function parseMarkdown(source, documentId) {
  const lines = source.replaceAll("\r\n", "\n").split("\n");
  const blocks = [];
  let paragraph = [];
  let code = null;
  let codeLanguage = "text";
  let table = null;
  let ordinal = 0;
  let codeCount = 0;
  let tableCount = 0;
  const append = (kind, content) => {
    const normalized = kind === "paragraph" ? softenProse(content) : content.trim();
    if (!normalized) return;
    ordinal += 1;
    blocks.push({
      id: `${documentId}-block-${String(ordinal).padStart(3, "0")}`,
      kind,
      content: normalized,
    });
  };
  const flushParagraph = () => {
    if (paragraph.length > 0) append("paragraph", paragraph.join("\n"));
    paragraph = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/\t/gu, "  ");
    if (/^<!-- (?:notion-page-id|source-title):/u.test(line)) continue;
    if (table !== null) {
      table.push(line);
      if (line.trim() === "</table>") {
        const content = parseTable(table);
        if (content) {
          append("table", content);
          tableCount += 1;
        }
        table = null;
      }
      continue;
    }
    if (code !== null) {
      if (/^```/u.test(line)) {
        append("code", `[${codeLanguage}]\n${code.join("\n")}`);
        codeCount += 1;
        code = null;
      } else {
        code.push(rawLine);
      }
      continue;
    }
    if (/^<table(?:\s|>)/u.test(line.trim())) {
      flushParagraph();
      table = [line];
      continue;
    }
    const fence = /^```(.*)$/u.exec(line);
    if (fence) {
      flushParagraph();
      codeLanguage = fence[1].trim() || "text";
      code = [];
      continue;
    }
    const heading = /^(#{2,4})\s+(.+)$/u.exec(line);
    if (heading) {
      flushParagraph();
      append("heading", `${heading[1]} ${softenProse(heading[2])}`);
      continue;
    }
    const pageLink = parsePageLink(line);
    if (pageLink) {
      flushParagraph();
      append("paragraph", pageLink);
      continue;
    }
    if (/^!\[\]\(https:\/\/prod-files-secure/u.test(line)) {
      flushParagraph();
      append("image", "course-assets/spring-initializr.png");
      continue;
    }
    if (
      /^<(?:\/?callout|empty-block|unknown)(?:\s|\/|>)/u.test(line.trim())
    ) {
      flushParagraph();
      continue;
    }
    if (line.trim() === "") {
      flushParagraph();
      continue;
    }
    paragraph.push(line.trim());
  }

  if (code !== null) {
    append("code", `[${codeLanguage}]\n${code.join("\n")}`);
    codeCount += 1;
  }
  flushParagraph();
  return { blocks, codeCount, tableCount };
}

const documents = [];
const contentMap = [];
for (const metadata of manifest.documents) {
  const source = await readFile(join(courseRoot, metadata.sourceFile), "utf8");
  const parsed = parseMarkdown(source, metadata.id);
  documents.push({
    id: metadata.id,
    bookId: manifest.bookId,
    title: metadata.title,
    blocks: parsed.blocks,
  });
  contentMap.push({
    documentId: metadata.id,
    sourcePageId: metadata.sourcePageId,
    sourceFile: metadata.sourceFile,
    sourceCharacters: source.length,
    sourceLines: source.split("\n").length,
    generatedBlocks: parsed.blocks.length,
    codeBlocks: parsed.codeCount,
    tables: parsed.tableCount,
  });
}

const previousSeedPath = join(root, "electron/storage/spring-course-seed.ts");
const legacySeedPath = join(root, "electron/storage/legacy-spring-course-seed.ts");
try {
  await readFile(legacySeedPath, "utf8");
} catch {
  const previousSeed = await readFile(previousSeedPath, "utf8");
  const start = previousSeed.indexOf("[");
  const end = previousSeed.lastIndexOf("] as const satisfies");
  if (start >= 0 && end > start) {
    const previousDocuments = JSON.parse(previousSeed.slice(start, end + 1));
    await writeFile(
      legacySeedPath,
      `import type { WikiDocument } from "./app-schema.js";\n\n` +
        `export const LEGACY_SPRING_COURSE_WIKI_DOCUMENTS = ${JSON.stringify(previousDocuments, null, 2)} as const satisfies readonly WikiDocument[];\n`,
    );
  }
}

const metadata = manifest.documents.map((document) => ({
  ...document,
  readOnly: true,
  kind: "course",
  searchText: [
    document.title,
    document.objective,
    documents
      .find((candidate) => candidate.id === document.id)
      .blocks.map((block) => block.content)
      .join("\n"),
  ].join("\n").toLowerCase(),
}));

await writeFile(
  previousSeedPath,
  `import type { WikiDocument } from "./app-schema.js";\n\n` +
    `export const SPRING_COURSE_CONTENT_VERSION = ${manifest.version} as const;\n\n` +
    `export const SPRING_COURSE_METADATA = ${JSON.stringify(metadata, null, 2)} as const;\n\n` +
    `export const SPRING_COURSE_WIKI_DOCUMENTS = ${JSON.stringify(documents, null, 2)} as const satisfies readonly WikiDocument[];\n\n` +
    `export const SPRING_COURSE_DOCUMENT_IDS = new Set<string>(SPRING_COURSE_METADATA.map((document) => document.id));\n`,
);

await mkdir(join(root, "src/course"), { recursive: true });
await writeFile(
  join(root, "src/course/spring-course-tree.js"),
  `export const springCourseDocuments = ${JSON.stringify(metadata, null, 2)};\n`,
);
await writeFile(
  join(root, "src/course/spring-course-content.js"),
  `export const springCourseContent = ${JSON.stringify(
    documents.map((document) => ({
      ...document,
      ...metadata.find((candidate) => candidate.id === document.id),
      blocks: document.blocks.map((block) => ({
        ...block,
        type: block.kind,
      })),
    })),
    null,
    2,
  )};\n`,
);
const practiceSteps = practiceManifest.units.map((unit, index) => ({
  ...unit,
  command: {
    commandId: unit.verification.commandId,
    display: unit.verification.display,
    executable: unit.verification.executable,
    args: unit.verification.args,
  },
  status: index === 0 ? "current" : "upcoming",
}));
await writeFile(
  join(root, "src/course/spring-course-practice.js"),
  `export const springCoursePracticeSteps = ${JSON.stringify(practiceSteps, null, 2)};\n`,
);
await writeFile(
  join(root, "electron/terminal/course-approved-commands.ts"),
  `export const COURSE_APPROVED_COMMANDS = ${JSON.stringify(
    practiceManifest.units.map(({ verification }) => ({
      commandId: verification.commandId,
      display: verification.display,
      executable: verification.executable,
      args: verification.args,
    })),
    null,
    2,
  )} as const;\n`,
);
await writeFile(
  join(root, "electron/storage/course-practice.ts"),
  `export const SPRING_PRACTICE_COUNT = ${practiceManifest.units.length} as const;\n` +
    `export const SPRING_PRACTICE_VERIFICATION = new Map<number, "command" | "observation">(${JSON.stringify(
      practiceManifest.units.map((unit) => [unit.id, unit.verification.kind]),
      null,
      2,
    )});\n`,
);
await writeFile(
  join(courseRoot, "content-map.json"),
  `${JSON.stringify({ version: manifest.version, documents: contentMap }, null, 2)}\n`,
);
await mkdir(join(root, "public/course-assets"), { recursive: true });
await copyFile(
  join(courseRoot, "assets/spring-initializr.png"),
  join(root, "public/course-assets/spring-initializr.png"),
);

console.log(
  `Built ${documents.length} Spring course documents with ${documents.reduce((sum, document) => sum + document.blocks.length, 0)} blocks.`,
);
