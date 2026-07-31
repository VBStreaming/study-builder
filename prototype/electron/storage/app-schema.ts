export const APP_SCHEMA_VERSION = 1 as const;
export type Book = {
  readonly id: string;
  readonly title: string;
  readonly goal: string;
  readonly currentPageId: string;
  readonly progress: number;
  readonly kind: "wiki" | "practice";
};

export type WikiBlock = {
  readonly id: string;
  readonly kind: "heading" | "paragraph" | "code" | "table" | "source" | "image";
  readonly content: string;
};

export type WikiDocument = {
  readonly id: string;
  readonly bookId: string;
  readonly title: string;
  readonly blocks: readonly WikiBlock[];
};

export type WikiNote = {
  readonly id: string;
  readonly documentId: string;
  readonly practiceStep: number;
  readonly content: string;
  readonly createdAt: string;
};

export type RecentLearningEntry = {
  readonly id: string;
  readonly bookId: string;
  readonly title: string;
  readonly occurredAt: string;
};

export type NavigationState = {
  readonly currentBookId: string;
  readonly currentPageId: string;
  readonly mode: "home" | "wiki" | "practice";
  readonly practiceStep: number;
};

export type WorkspaceMetadata = {
  readonly name: string;
  readonly canonicalPath: string;
};

export type RunSummary = {
  readonly commandLabel: string;
  readonly status: "passed" | "failed" | "cancelled";
  readonly finishedAt: string;
  readonly summary: string;
  readonly truncated: boolean;
};

export type PanelLayout = {
  readonly navigationWidth: number | null;
  readonly guideWidth: number | null;
  readonly fileTreeWidth: number | null;
  readonly terminalHeight: number | null;
};

export type AppData = {
  readonly schemaVersion: typeof APP_SCHEMA_VERSION;
  readonly books: readonly Book[];
  readonly wikiDocuments: readonly WikiDocument[];
  readonly notes: readonly WikiNote[];
  readonly recentLearning: readonly RecentLearningEntry[];
  readonly navigation: NavigationState;
  readonly workspace: WorkspaceMetadata | null;
  readonly selectedFile: string | null;
  readonly latestRunSummary: RunSummary | null;
  readonly panelLayout: PanelLayout;
};

export class StorageUnavailableError extends Error {
  readonly code = "UNAVAILABLE" as const;

  constructor(readonly schemaVersion: number) {
    super(`지원하지 않는 저장 데이터 버전입니다: ${schemaVersion}`);
    this.name = "StorageUnavailableError";
  }
}

export class StorageCorruptError extends Error {
  readonly code = "IO_ERROR" as const;

  constructor() {
    super("저장 데이터가 손상되었습니다.");
    this.name = "StorageCorruptError";
  }
}

export class StorageIoError extends Error {
  readonly code = "IO_ERROR" as const;

  constructor(readonly operation: string, options?: ErrorOptions) {
    super(`저장소 작업에 실패했습니다: ${operation}`, options);
    this.name = "StorageIoError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(
  value: Readonly<Record<string, unknown>>,
  keys: readonly string[],
): boolean {
  return (
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}

const BOOK_KEYS = ["id", "title", "goal", "currentPageId", "progress", "kind"] as const;
const BLOCK_KEYS = ["id", "kind", "content"] as const;
const DOCUMENT_KEYS = ["id", "bookId", "title", "blocks"] as const;
const NOTE_KEYS = ["id", "documentId", "practiceStep", "content", "createdAt"] as const;
const RECENT_KEYS = ["id", "bookId", "title", "occurredAt"] as const;
const NAVIGATION_KEYS = ["currentBookId", "currentPageId", "mode", "practiceStep"] as const;
const WORKSPACE_KEYS = ["name", "canonicalPath"] as const;
const RUN_KEYS = ["commandLabel", "status", "finishedAt", "summary", "truncated"] as const;
const PANEL_KEYS = ["navigationWidth", "guideWidth", "fileTreeWidth", "terminalHeight"] as const;
const APP_KEYS = ["schemaVersion", "books", "wikiDocuments", "notes", "recentLearning", "navigation", "workspace", "selectedFile", "latestRunSummary", "panelLayout"] as const;

function isText(value: unknown, maximum = 2_000): value is string {
  return typeof value === "string" && value.length <= maximum;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isBook(value: unknown): value is Book {
  return (
    isRecord(value) &&
    hasExactKeys(value, BOOK_KEYS) &&
    isText(value["id"], 100) &&
    isText(value["title"], 300) &&
    isText(value["goal"], 1_000) &&
    isText(value["currentPageId"], 200) &&
    isFiniteNumber(value["progress"]) &&
    value["progress"] >= 0 &&
    value["progress"] <= 100 &&
    (value["kind"] === "wiki" || value["kind"] === "practice")
  );
}

function isWikiBlock(value: unknown): value is WikiBlock {
  return (
    isRecord(value) &&
    hasExactKeys(value, BLOCK_KEYS) &&
    isText(value["id"], 100) &&
    (value["kind"] === "heading" ||
      value["kind"] === "paragraph" ||
      value["kind"] === "code" ||
      value["kind"] === "table" ||
      value["kind"] === "source" ||
      value["kind"] === "image") &&
    isText(value["content"], 20_000)
  );
}

function isWikiDocument(value: unknown): value is WikiDocument {
  return (
    isRecord(value) &&
    hasExactKeys(value, DOCUMENT_KEYS) &&
    isText(value["id"], 100) &&
    isText(value["bookId"], 100) &&
    isText(value["title"], 300) &&
    Array.isArray(value["blocks"]) &&
    value["blocks"].length <= 2_000 &&
    value["blocks"].every(isWikiBlock)
  );
}

function isWikiNote(value: unknown): value is WikiNote {
  return (
    isRecord(value) &&
    hasExactKeys(value, NOTE_KEYS) &&
    isText(value["id"], 100) &&
    isText(value["documentId"], 100) &&
    Number.isInteger(value["practiceStep"]) &&
    isText(value["content"], 20_000) &&
    isText(value["createdAt"], 100)
  );
}

function isRecentLearning(value: unknown): value is RecentLearningEntry {
  return (
    isRecord(value) &&
    hasExactKeys(value, RECENT_KEYS) &&
    isText(value["id"], 100) &&
    isText(value["bookId"], 100) &&
    isText(value["title"], 300) &&
    isText(value["occurredAt"], 100)
  );
}

function isNavigation(value: unknown): value is NavigationState {
  return (
    isRecord(value) &&
    hasExactKeys(value, NAVIGATION_KEYS) &&
    isText(value["currentBookId"], 100) &&
    isText(value["currentPageId"], 200) &&
    (value["mode"] === "home" ||
      value["mode"] === "wiki" ||
      value["mode"] === "practice") &&
    Number.isInteger(value["practiceStep"])
  );
}

function isWorkspace(value: unknown): value is WorkspaceMetadata | null {
  return (
    value === null ||
    (isRecord(value) &&
      hasExactKeys(value, WORKSPACE_KEYS) &&
      isText(value["name"], 300) &&
      isText(value["canonicalPath"], 4_096))
  );
}

function isRunSummary(value: unknown): value is RunSummary | null {
  return (
    value === null ||
    (isRecord(value) &&
      hasExactKeys(value, RUN_KEYS) &&
      isText(value["commandLabel"], 300) &&
      (value["status"] === "passed" ||
        value["status"] === "failed" ||
        value["status"] === "cancelled") &&
      isText(value["finishedAt"], 100) &&
      isText(value["summary"], 64 * 1_024) &&
      typeof value["truncated"] === "boolean")
  );
}

function isPanelLayout(value: unknown): value is PanelLayout {
  if (!isRecord(value)) return false;
  return (
    hasExactKeys(value, PANEL_KEYS) &&
    PANEL_KEYS.every((key) => value[key] === null || isFiniteNumber(value[key]))
  );
}

function isAppData(value: unknown): value is AppData {
  return (
    isRecord(value) &&
    hasExactKeys(value, APP_KEYS) &&
    value["schemaVersion"] === APP_SCHEMA_VERSION &&
    Array.isArray(value["books"]) &&
    value["books"].length <= 100 &&
    value["books"].every(isBook) &&
    Array.isArray(value["wikiDocuments"]) &&
    value["wikiDocuments"].length <= 500 &&
    value["wikiDocuments"].every(isWikiDocument) &&
    Array.isArray(value["notes"]) &&
    value["notes"].length <= 1_000 &&
    value["notes"].every(isWikiNote) &&
    Array.isArray(value["recentLearning"]) &&
    value["recentLearning"].length <= 1_000 &&
    value["recentLearning"].every(isRecentLearning) &&
    isNavigation(value["navigation"]) &&
    isWorkspace(value["workspace"]) &&
    (value["selectedFile"] === null || isText(value["selectedFile"], 4_096)) &&
    isRunSummary(value["latestRunSummary"]) &&
    isPanelLayout(value["panelLayout"])
  );
}

export function parseAppData(value: unknown): AppData {
  if (isAppData(value)) return value;
  if (
    isRecord(value) &&
    typeof value["schemaVersion"] === "number" &&
    value["schemaVersion"] !== APP_SCHEMA_VERSION
  ) {
    throw new StorageUnavailableError(value["schemaVersion"]);
  }
  throw new StorageCorruptError();
}
