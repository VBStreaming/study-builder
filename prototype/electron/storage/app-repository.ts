import { randomUUID } from "node:crypto";
import { IpcContractError } from "../ipc/errors.js";
import type {
  AppData,
  PanelLayout,
  RunSummary,
  WikiBlock as StoredWikiBlock,
  WikiDocument as StoredWikiDocument,
  WorkspaceMetadata,
} from "./app-schema.js";
import {
  StorageIoError,
  StorageUnavailableError,
} from "./app-schema.js";
import type { JsonStore } from "./json-store.js";
import { LEGACY_SPRING_COURSE_WIKI_DOCUMENTS } from "./legacy-spring-course-seed.js";
import {
  SPRING_COURSE_DOCUMENT_IDS,
  SPRING_COURSE_METADATA,
  SPRING_COURSE_WIKI_DOCUMENTS,
} from "./spring-course-seed.js";
import { createSeedData } from "./seed-data.js";
import {
  SPRING_PRACTICE_COUNT,
  SPRING_PRACTICE_VERIFICATION,
} from "./course-practice.js";

export type WikiBlock = {
  readonly id: string;
  readonly type: string;
  readonly content: unknown;
};

export type WikiDocument = {
  readonly id: string;
  readonly bookId: string;
  readonly title: string;
  readonly blocks: readonly WikiBlock[];
  readonly kind: "course" | "user";
  readonly readOnly: boolean;
  readonly parentId: string | null;
  readonly order: number;
  readonly chapterLabel: string | null;
  readonly objective: string | null;
  readonly readingMinutes: number | null;
  readonly practiceUnitIds: readonly string[];
};

export type AppState = {
  readonly screen: string;
  readonly book: string;
  readonly page: string;
  readonly mode: "home" | "wiki" | "practice";
  readonly step: number;
  readonly workspace: WorkspaceMetadata | null;
  readonly file: string | null;
  readonly run: RunSummary | null;
  readonly layout: PanelLayout;
  readonly library: {
    readonly books: readonly {
      readonly id: string;
      readonly title: string;
      readonly goal: string;
      readonly currentPageId: string;
      readonly currentPageTitle: string;
      readonly progress: number;
      readonly kind: "wiki" | "practice";
    }[];
    readonly recentLearning: AppData["recentLearning"];
  };
};

export type AppStatePatch = {
  readonly screen?: string;
  readonly book?: string;
  readonly page?: string;
  readonly mode?: AppState["mode"];
  readonly step?: number;
  readonly workspace?: WorkspaceMetadata | null;
  readonly file?: string | null;
  readonly run?: RunSummary | null;
  readonly layout?: Partial<PanelLayout>;
};

export type RevisionedState = {
  readonly revision: number;
  readonly state: AppState;
};

export type RevisionedDocument = {
  readonly revision: number;
  readonly document: WikiDocument;
};

type WikiWrite = {
  readonly documentId: string;
  readonly expectedRevision: number;
  readonly title: string;
  readonly blocks: readonly WikiBlock[];
};

type PracticeNoteWrite = {
  readonly documentId: string;
  readonly expectedRevision: number;
  readonly anchorId: string;
  readonly note: string;
  readonly runSummary: string;
};

function publicStorageError(error: unknown): never {
  if (error instanceof StorageIoError) {
    throw new IpcContractError("IO_ERROR", error.operation, { cause: error });
  }
  if (error instanceof StorageUnavailableError) {
    throw new IpcContractError("UNAVAILABLE", undefined, { cause: error });
  }
  throw error;
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validOptional(
  value: Readonly<Record<string, unknown>>,
  key: string,
  predicate: (item: unknown) => boolean,
): boolean {
  return !Object.hasOwn(value, key) || predicate(value[key]);
}

function isLayoutPatch(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const keys = ["navigationWidth", "guideWidth", "fileTreeWidth", "terminalHeight"];
  return (
    Object.keys(value).every((key) => keys.includes(key)) &&
    Object.values(value).every(
      (item) => item === null || (typeof item === "number" && Number.isFinite(item)),
    )
  );
}

function isWorkspace(value: unknown): boolean {
  return (
    value === null ||
    (isRecord(value) &&
      Object.keys(value).length === 2 &&
      typeof value["name"] === "string" &&
      typeof value["canonicalPath"] === "string")
  );
}

function isRunSummary(value: unknown): boolean {
  return (
    value === null ||
    (isRecord(value) &&
      Object.keys(value).length === 5 &&
      typeof value["commandLabel"] === "string" &&
      (value["status"] === "passed" ||
        value["status"] === "failed" ||
        value["status"] === "cancelled") &&
      typeof value["finishedAt"] === "string" &&
      typeof value["summary"] === "string" &&
      value["summary"].length <= 64 * 1_024 &&
      typeof value["truncated"] === "boolean")
  );
}

export function isAppStatePatch(value: unknown): value is AppStatePatch {
  if (!isRecord(value)) return false;
  return (
    validOptional(value, "screen", (item) =>
      item === "home" ||
      item === "legacy" ||
      item === "spring-wiki" ||
      item === "practice") &&
    validOptional(value, "book", (item) => typeof item === "string") &&
    validOptional(value, "page", (item) => typeof item === "string") &&
    validOptional(value, "mode", (item) =>
      item === "home" || item === "wiki" || item === "practice") &&
    validOptional(value, "step", (item) =>
      typeof item === "number" && Number.isInteger(item)) &&
    validOptional(value, "workspace", isWorkspace) &&
    validOptional(value, "file", (item) => item === null || typeof item === "string") &&
    validOptional(value, "run", isRunSummary) &&
    validOptional(value, "layout", isLayoutPatch)
  );
}

function screenFor(data: AppData): string {
  if (data.navigation.mode === "home") return "home";
  if (data.navigation.mode === "practice") return "practice";
  return data.navigation.currentBookId === "spring" ? "spring-wiki" : "legacy";
}

function appState(data: AppData): AppState {
  return {
    screen: screenFor(data),
    book: data.navigation.currentBookId,
    page: data.navigation.currentPageId,
    mode: data.navigation.mode,
    step: data.navigation.practiceStep,
    workspace: data.workspace,
    file: data.selectedFile,
    run: data.latestRunSummary,
    layout: data.panelLayout,
    library: {
      books: data.books.map((book) => ({
        ...book,
        currentPageTitle:
          data.wikiDocuments.find((document) => document.id === book.currentPageId)
            ?.title ?? book.currentPageId,
      })),
      recentLearning: data.recentLearning,
    },
  };
}

function metadataFor(documentId: string) {
  return SPRING_COURSE_METADATA.find((document) => document.id === documentId);
}

function sameDocument(
  left: StoredWikiDocument,
  right: StoredWikiDocument,
): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function withoutPracticeNotes(document: StoredWikiDocument): StoredWikiDocument {
  return {
    ...document,
    blocks: document.blocks.filter((block) => !block.id.startsWith("practice-note-")),
  };
}

function normalizeSpringCourse(data: AppData): AppData {
  const storedById = new Map<string, StoredWikiDocument>(
    data.wikiDocuments.map((document) => [document.id, document]),
  );
  const legacyById = new Map<string, StoredWikiDocument>(
    LEGACY_SPRING_COURSE_WIKI_DOCUMENTS.map((document) => [document.id, document]),
  );
  const consumedIds = new Set<string>();
  const wikiDocuments: StoredWikiDocument[] = [];

  for (const canonical of SPRING_COURSE_WIKI_DOCUMENTS) {
    const current = storedById.get(canonical.id);
    const priorCopyId = `legacy-copy-${canonical.id}`;
    const priorCopy = storedById.get(priorCopyId);
    const legacySeed = legacyById.get(canonical.id);
    const currentContent =
      current === undefined ? undefined : withoutPracticeNotes(current);
    const currentMatchesSeed =
      currentContent !== undefined &&
      (sameDocument(currentContent, canonical) ||
        (legacySeed !== undefined && sameDocument(currentContent, legacySeed)));
    const selected =
      priorCopy !== undefined && (current === undefined || currentMatchesSeed)
        ? {
            ...priorCopy,
            id: canonical.id,
            bookId: canonical.bookId,
            title: priorCopy.title.replace(/ \(이전 편집본\)$/u, ""),
          }
        : current === undefined || currentMatchesSeed
          ? canonical
          : current;

    wikiDocuments.push(selected);
    consumedIds.add(canonical.id);
    consumedIds.add(priorCopyId);
  }

  for (const document of data.wikiDocuments) {
    if (
      consumedIds.has(document.id) ||
      SPRING_COURSE_DOCUMENT_IDS.has(document.id)
    ) {
      continue;
    }
    wikiDocuments.push(document);
  }

  const withSeededSpring = {
    ...data,
    wikiDocuments,
  };
  const seed = createSeedData();
  const economicsBook = seed.books.find((book) => book.id === "economics");
  const economicsDocuments = seed.wikiDocuments.filter(
    (document) => document.bookId === "economics",
  );
  if (economicsBook === undefined || economicsDocuments.length === 0) {
    return withSeededSpring;
  }
  const hasEconomics = withSeededSpring.books.some((book) => book.id === "economics");
  const withEconomics = hasEconomics
    ? {
        ...withSeededSpring,
        books: withSeededSpring.books.map((book) =>
          book.id === "economics"
            ? { ...economicsBook, progress: book.progress }
            : book),
      }
    : {
        ...withSeededSpring,
        books: [...withSeededSpring.books, economicsBook],
      };
  const existingIds = new Set(withEconomics.wikiDocuments.map((document) => document.id));
  const withEconomicsDocument = {
    ...withEconomics,
    wikiDocuments: [
      ...withEconomics.wikiDocuments.map((document) =>
        document.id === "economics-inflation" && document.blocks.length === 0
          ? economicsDocuments.find((seeded) => seeded.id === document.id) ?? document
          : document,
      ),
      ...economicsDocuments.filter((document) => !existingIds.has(document.id)),
    ],
  };

  return JSON.stringify(withEconomicsDocument) === JSON.stringify(data)
    ? data
    : withEconomicsDocument;
}

function externalDocument(
  document: StoredWikiDocument,
  data: AppData,
): WikiDocument {
  const metadata = metadataFor(document.id);
  const noteBlocks =
    metadata === undefined
      ? []
      : data.notes
          .filter((note) => note.documentId === document.id)
          .map((note) => ({
            id: note.id,
            type: "paragraph",
            content: note.content,
          }));
  return {
    id: document.id,
    bookId: document.bookId,
    title: document.title,
    blocks: [
      ...document.blocks.map((block) => ({
        id: block.id,
        type: block.kind,
        content: block.content,
      })),
      ...noteBlocks,
    ],
    kind: metadata === undefined ? "user" : "course",
    readOnly: metadata !== undefined,
    parentId: metadata?.parentId ?? null,
    order: metadata?.order ?? Number.MAX_SAFE_INTEGER,
    chapterLabel: metadata?.chapterLabel ?? null,
    objective: metadata?.objective ?? null,
    readingMinutes: metadata?.readingMinutes ?? null,
    practiceUnitIds: metadata?.practiceUnitIds ?? [],
  };
}

function storedBlocks(blocks: readonly WikiBlock[]): readonly StoredWikiBlock[] {
  return blocks.map((block) => {
    if (
      typeof block.content !== "string" ||
      (block.type !== "heading" &&
        block.type !== "paragraph" &&
        block.type !== "code" &&
        block.type !== "table" &&
        block.type !== "source" &&
        block.type !== "image")
    ) {
      throw new IpcContractError("INVALID_INPUT");
    }
    return { id: block.id, kind: block.type, content: block.content };
  });
}

export class AppRepository {
  private data: AppData | null = null;
  private revision = 0;
  private queue: Promise<void> = Promise.resolve();

  constructor(
    private readonly store: JsonStore,
    private readonly clock: () => Date,
  ) {}

  getAppState(): Promise<RevisionedState> {
    return this.serialized(async () => ({
      revision: this.revision,
      state: appState(await this.load()),
    }));
  }

  updateAppState(
    expectedRevision: number,
    patch: AppStatePatch,
  ): Promise<RevisionedState> {
    return this.write(expectedRevision, (current) => {
      const bookId = patch.book ?? current.navigation.currentBookId;
      const pageId = patch.page ?? current.navigation.currentPageId;
      const practiceStep = patch.step ?? current.navigation.practiceStep;
      const mode =
        patch.mode ??
        (patch.screen === "practice"
          ? "practice"
          : patch.screen === "home"
            ? "home"
            : patch.screen === "legacy" || patch.screen === "spring-wiki"
              ? "wiki"
              : current.navigation.mode);
      const completionId = `practice-step-${practiceStep}`;
      const recentLearning =
        patch.run?.status === "passed" &&
        bookId === "spring" &&
        SPRING_PRACTICE_VERIFICATION.get(practiceStep) !== "observation"
          ? [
              {
                id: completionId,
                bookId,
                title:
                  current.wikiDocuments.find((document) => document.id === pageId)
                    ?.title ?? `실습 ${practiceStep}단계`,
                occurredAt: patch.run.finishedAt,
              },
              ...current.recentLearning.filter((entry) => entry.id !== completionId),
            ]
          : current.recentLearning;
      const completedCount = recentLearning.filter((entry) =>
        /^practice-step-(?:[1-9]|1[0-8])$/u.test(entry.id),
      ).length;
      return {
        ...current,
        books: current.books.map((book) =>
          book.id === bookId && book.kind === "practice"
            ? {
                ...book,
                currentPageId: pageId,
                progress: Math.round((completedCount / SPRING_PRACTICE_COUNT) * 100),
              }
            : book,
        ),
        recentLearning,
        navigation: {
          currentBookId: bookId,
          currentPageId: pageId,
          mode,
          practiceStep,
        },
        workspace: Object.hasOwn(patch, "workspace")
          ? patch.workspace ?? null
          : current.workspace,
        selectedFile: Object.hasOwn(patch, "file")
          ? patch.file ?? null
          : current.selectedFile,
        latestRunSummary: Object.hasOwn(patch, "run")
          ? patch.run ?? null
          : current.latestRunSummary,
        panelLayout: { ...current.panelLayout, ...patch.layout },
      };
    }).then(({ revision, data }) => ({ revision, state: appState(data) }));
  }

  listWikiDocuments(
    bookId: string,
  ): Promise<readonly {
    readonly id: string;
    readonly bookId: string;
    readonly title: string;
    readonly kind: "course" | "user";
    readonly readOnly: boolean;
    readonly parentId: string | null;
    readonly order: number;
    readonly chapterLabel: string | null;
    readonly objective: string | null;
    readonly readingMinutes: number | null;
    readonly practiceUnitIds: readonly string[];
    readonly searchText: string;
  }[]> {
    return this.serialized(async () => {
      const data = await this.load();
      if (!data.books.some((book) => book.id === bookId)) {
        throw new IpcContractError("NOT_FOUND");
      }
      return data.wikiDocuments
        .filter((document) => document.bookId === bookId)
        .map((document) => {
          const { id, title } = document;
          const metadata = metadataFor(id);
          return {
            id,
            bookId,
            title,
            kind: metadata === undefined ? "user" as const : "course" as const,
            readOnly: metadata !== undefined,
            parentId: metadata?.parentId ?? null,
            order: metadata?.order ?? Number.MAX_SAFE_INTEGER,
            chapterLabel: metadata?.chapterLabel ?? null,
            objective: metadata?.objective ?? null,
            readingMinutes: metadata?.readingMinutes ?? null,
            practiceUnitIds: metadata?.practiceUnitIds ?? [],
            searchText: `${metadata?.searchText ?? ""}\n${title}\n${document.blocks
              .map((block) => block.content)
              .join("\n")}`.toLowerCase(),
          };
        })
        .sort((left, right) => left.order - right.order);
    });
  }

  getWikiDocument(documentId: string): Promise<RevisionedDocument> {
    return this.serialized(async () => {
      const data = await this.load();
      return {
        revision: this.revision,
        document: externalDocument(this.findDocument(data, documentId), data),
      };
    });
  }

  createWikiDocument(input: {
    readonly bookId: string;
    readonly title: string;
    readonly blocks: readonly WikiBlock[];
  }): Promise<RevisionedDocument> {
    return this.write(null, (current) => {
      if (!current.books.some((book) => book.id === input.bookId)) {
        throw new IpcContractError("NOT_FOUND");
      }
      const document = {
        id: randomUUID(),
        bookId: input.bookId,
        title: input.title,
        blocks: storedBlocks(input.blocks),
      };
      return { ...current, wikiDocuments: [...current.wikiDocuments, document] };
    }).then(({ revision, data }) => ({
      revision,
      document: externalDocument(
        data.wikiDocuments.at(-1) ?? this.unreachable(),
        data,
      ),
    }));
  }

  updateWikiDocument(input: WikiWrite): Promise<RevisionedDocument> {
    return this.write(input.expectedRevision, (current) => {
      this.findDocument(current, input.documentId);
      if (SPRING_COURSE_DOCUMENT_IDS.has(input.documentId)) {
        throw new IpcContractError("PERMISSION_DENIED");
      }
      return {
        ...current,
        wikiDocuments: current.wikiDocuments.map((document) =>
          document.id === input.documentId
            ? { ...document, title: input.title, blocks: storedBlocks(input.blocks) }
            : document,
        ),
      };
    }).then(({ revision, data }) => ({
      revision,
      document: externalDocument(this.findDocument(data, input.documentId), data),
    }));
  }

  removeWikiDocument(input: {
    readonly documentId: string;
    readonly expectedRevision: number;
  }): Promise<{ readonly documentId: string }> {
    return this.write(input.expectedRevision, (current) => {
      if (SPRING_COURSE_DOCUMENT_IDS.has(input.documentId)) {
        throw new IpcContractError("PERMISSION_DENIED");
      }
      this.findDocument(current, input.documentId);
      return {
        ...current,
        wikiDocuments: current.wikiDocuments.filter(
          (document) => document.id !== input.documentId,
        ),
        notes: current.notes.filter((note) => note.documentId !== input.documentId),
      };
    }).then(() => ({ documentId: input.documentId }));
  }

  savePracticeNote(input: PracticeNoteWrite): Promise<RevisionedDocument> {
    const blockId = `practice-note-${randomUUID()}`;
    return this.write(input.expectedRevision, (current) => {
      const document = this.findDocument(current, input.documentId);
      const anchorIndex = document.blocks.findIndex(
        (block) => block.id === input.anchorId,
      );
      if (anchorIndex < 0) throw new IpcContractError("NOT_FOUND");
      const courseDocument = SPRING_COURSE_DOCUMENT_IDS.has(document.id);
      const blocks = [...document.blocks];
      if (!courseDocument) {
        blocks.splice(anchorIndex + 1, 0, {
          id: blockId,
          kind: "paragraph",
          content: input.note,
        });
      }
      const practiceStep = current.navigation.practiceStep;
      const observationCompleted =
        SPRING_PRACTICE_VERIFICATION.get(practiceStep) === "observation" &&
        current.latestRunSummary?.status === "passed" &&
        input.note.trim().length > 0;
      const completionId = `practice-step-${practiceStep}`;
      const recentLearning = observationCompleted
        ? [
            {
              id: completionId,
              bookId: current.navigation.currentBookId,
              title: document.title,
              occurredAt: this.clock().toISOString(),
            },
            ...current.recentLearning.filter((entry) => entry.id !== completionId),
          ]
        : current.recentLearning;
      const completedCount = recentLearning.filter((entry) =>
        /^practice-step-(?:[1-9]|1[0-8])$/u.test(entry.id),
      ).length;
      return {
        ...current,
        books: current.books.map((book) =>
          book.id === "spring"
            ? {
                ...book,
                progress: Math.round(
                  (completedCount / SPRING_PRACTICE_COUNT) * 100,
                ),
              }
            : book,
        ),
        recentLearning,
        wikiDocuments: courseDocument
          ? current.wikiDocuments
          : current.wikiDocuments.map((candidate) =>
              candidate.id === document.id ? { ...candidate, blocks } : candidate,
            ),
        notes: [
          ...current.notes,
          {
            id: blockId,
            documentId: document.id,
            practiceStep: current.navigation.practiceStep,
            content: input.note,
            createdAt: this.clock().toISOString(),
          },
        ],
        latestRunSummary: {
          commandLabel: "Studymate tests",
          status: "passed",
          finishedAt: this.clock().toISOString(),
          summary: input.runSummary,
          truncated: current.latestRunSummary?.truncated ?? false,
        },
      };
    }).then(({ revision, data }) => ({
      revision,
      document: externalDocument(this.findDocument(data, input.documentId), data),
    }));
  }

  private findDocument(data: AppData, documentId: string): StoredWikiDocument {
    const document = data.wikiDocuments.find((item) => item.id === documentId);
    if (document === undefined) throw new IpcContractError("NOT_FOUND");
    return document;
  }

  private unreachable(): never {
    throw new IpcContractError("UNAVAILABLE");
  }

  private async load(): Promise<AppData> {
    if (this.data !== null) return this.data;
    try {
      const loaded = await this.store.load();
      const normalized = normalizeSpringCourse(loaded);
      if (normalized !== loaded) await this.store.save(normalized);
      this.data = normalized;
      return this.data;
    } catch (error) {
      return publicStorageError(error);
    }
  }

  private write(
    expectedRevision: number | null,
    change: (data: AppData) => AppData,
  ): Promise<{ readonly revision: number; readonly data: AppData }> {
    return this.serialized(async () => {
      const current = await this.load();
      if (expectedRevision !== null && expectedRevision !== this.revision) {
        throw new IpcContractError("CONFLICT");
      }
      const next = change(current);
      try {
        await this.store.save(next);
      } catch (error) {
        return publicStorageError(error);
      }
      this.data = next;
      this.revision += 1;
      return { revision: this.revision, data: next };
    });
  }

  private serialized<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.queue.then(operation);
    this.queue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
}
