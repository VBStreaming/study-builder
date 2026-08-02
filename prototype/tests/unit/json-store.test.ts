import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  parseAppData,
  StorageCorruptError,
} from "../../electron/storage/app-schema.js";
import { JsonStore } from "../../electron/storage/json-store.js";

const roots: string[] = [];
const clock = (): Date => new Date("2026-07-30T01:02:03.456Z");

class InjectedWriteFailure extends Error {}

function withExtra<T extends object>(value: T, key: string): T & Record<string, string> {
  return { ...value, [key]: "must-not-persist" };
}

async function temporaryRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "study-builder-json-store-"));
  roots.push(root);
  return root;
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true })));
});

describe("JsonStore", () => {
  it("seeds schema v1 with the complete hierarchical Studymate course on first load", async () => {
    // Given
    const root = await temporaryRoot();
    const store = new JsonStore({ userDataRoot: root, clock });

    // When
    const data = await store.load();

    // Then
    expect(data.schemaVersion).toBe(1);
    expect(data.books.map((book) => book.id)).toEqual(["spring", "economics"]);
    expect(data.books.find((book) => book.id === "economics")?.kind).toBe("wiki");
    expect(data.wikiDocuments).toHaveLength(31);
    expect(data.wikiDocuments.filter((document) => document.bookId === "economics"))
      .toHaveLength(15);
    expect(data.wikiDocuments.filter((document) => document.bookId === "spring")
      .reduce((sum, document) => sum + document.blocks.length, 0))
      .toBe(1_527);
    expect(data.wikiDocuments.filter((document) => document.bookId === "spring")
      .flatMap((document) => document.blocks)
      .filter((block) => block.kind === "code")).toHaveLength(362);
    expect(data.navigation.currentPageId).toBe("spring-chapter-00");
    expect(store.dataPath.startsWith(root)).toBe(true);
  });

  it("persists atomically and reloads after restart", async () => {
    // Given
    const root = await temporaryRoot();
    const first = new JsonStore({ userDataRoot: root, clock });
    const seeded = await first.load();
    const changed = {
      ...seeded,
      notes: [
        {
          id: "note-restart",
          documentId: "spring-chapter-02",
          practiceStep: 3,
          content: "재시작 뒤에도 남는 노트",
          createdAt: clock().toISOString(),
        },
      ],
      navigation: {
        currentBookId: "spring",
        currentPageId: "spring-chapter-03",
        mode: "practice",
        practiceStep: 4,
      },
      panelLayout: {
        navigationWidth: 210,
        guideWidth: 330,
        fileTreeWidth: 180,
        terminalHeight: 260,
      },
    } as const;

    // When
    await first.save(changed);
    const reloaded = await new JsonStore({
      userDataRoot: root,
      clock,
    }).load();

    // Then
    expect(reloaded.notes).toEqual(changed.notes);
    expect(reloaded.navigation).toEqual(changed.navigation);
    expect(reloaded.panelLayout).toEqual(changed.panelLayout);
    expect((await readdir(first.directory)).filter((name) => name.endsWith(".tmp"))).toEqual([]);
  });

  it("serializes concurrent writes in invocation order", async () => {
    // Given
    const root = await temporaryRoot();
    const store = new JsonStore({ userDataRoot: root, clock });
    const seeded = await store.load();
    const first = {
      ...seeded,
      navigation: { ...seeded.navigation, practiceStep: 2 },
    };
    const second = {
      ...seeded,
      navigation: { ...seeded.navigation, practiceStep: 5 },
    };

    // When
    await Promise.all([store.save(first), store.save(second)]);
    const reloaded = await new JsonStore({ userDataRoot: root, clock }).load();

    // Then
    expect(reloaded.navigation.practiceStep).toBe(5);
  });

  it("recovers the backup and removes temp data when rename is interrupted", async () => {
    // Given
    const root = await temporaryRoot();
    const healthy = new JsonStore({ userDataRoot: root, clock });
    const seeded = await healthy.load();
    const interrupted = new JsonStore({
      userDataRoot: root,
      clock,
      beforeRename: async () => {
        throw new InjectedWriteFailure();
      },
    });

    // When
    const saving = interrupted.save({
      ...seeded,
      navigation: { ...seeded.navigation, practiceStep: 5 },
    });

    // Then
    await expect(saving).rejects.toMatchObject({ code: "IO_ERROR" });
    const recovered = await new JsonStore({ userDataRoot: root, clock }).load();
    expect(recovered).toEqual(seeded);
    expect((await readdir(healthy.directory)).filter((name) => name.endsWith(".tmp"))).toEqual([]);
  });

  it("rotates only the previous valid primary into the backup", async () => {
    // Given
    const root = await temporaryRoot();
    const store = new JsonStore({ userDataRoot: root, clock });
    const seeded = await store.load();
    const changed = {
      ...seeded,
      navigation: { ...seeded.navigation, practiceStep: 4 },
    };

    // When
    await store.save(changed);

    // Then
    expect(JSON.parse(await readFile(store.backupPath, "utf8"))).toEqual(seeded);
    expect(JSON.parse(await readFile(store.dataPath, "utf8"))).toEqual(changed);
  });

  it("preserves corrupt primary and restores last-known-good data", async () => {
    // Given
    const root = await temporaryRoot();
    const store = new JsonStore({ userDataRoot: root, clock });
    const seeded = await store.load();
    const lastKnownGood = {
      ...seeded,
      navigation: { ...seeded.navigation, practiceStep: 4 },
    };
    await store.save(lastKnownGood);
    await store.save({
      ...lastKnownGood,
      navigation: { ...lastKnownGood.navigation, practiceStep: 5 },
    });
    await writeFile(store.dataPath, "{broken-primary", "utf8");

    // When
    const recovered = await new JsonStore({ userDataRoot: root, clock }).load();

    // Then
    expect(recovered).toEqual(lastKnownGood);
    expect(JSON.parse(await readFile(store.dataPath, "utf8"))).toEqual(lastKnownGood);
    const corruptName = (await readdir(store.directory)).find((name) =>
      name.includes(".corrupt-2026-07-30T01-02-03-456Z"),
    );
    expect(corruptName).toBeDefined();
    expect(await readFile(join(store.directory, corruptName ?? ""), "utf8")).toBe(
      "{broken-primary",
    );
  });

  it("preserves corrupt files and seeds when primary and backup are invalid", async () => {
    // Given
    const root = await temporaryRoot();
    const store = new JsonStore({ userDataRoot: root, clock });
    await store.load();
    await writeFile(store.dataPath, "{broken-primary", "utf8");
    await writeFile(store.backupPath, "{broken-backup", "utf8");

    // When
    const recovered = await new JsonStore({ userDataRoot: root, clock }).load();

    // Then
    expect(recovered.schemaVersion).toBe(1);
    const files = await readdir(store.directory);
    const corruptFiles = files.filter((name) => name.includes(".corrupt-"));
    expect(corruptFiles).toHaveLength(2);
    expect(await readFile(store.dataPath, "utf8")).toContain('"schemaVersion": 1');
  });

  it("returns UNAVAILABLE for an unknown schema without overwriting it", async () => {
    // Given
    const root = await temporaryRoot();
    const store = new JsonStore({ userDataRoot: root, clock });
    await store.load();
    const futureDocument = '{"schemaVersion":2,"future":true}\n';
    await writeFile(store.dataPath, futureDocument, "utf8");

    // When
    const loading = new JsonStore({ userDataRoot: root, clock }).load();

    // Then
    await expect(loading).rejects.toMatchObject({
      code: "UNAVAILABLE",
    });
    expect(await readFile(store.dataPath, "utf8")).toBe(futureDocument);
    expect((await readdir(store.directory)).some((name) => name.includes(".corrupt-"))).toBe(false);
  });

  it("rejects unknown keys at every persisted object boundary", async () => {
    // Given
    const root = await temporaryRoot();
    const store = new JsonStore({ userDataRoot: root, clock });
    const seeded = await store.load();
    const complete = {
      ...seeded,
      notes: [
        {
          id: "note-boundary",
          documentId: "spring-chapter-02",
          practiceStep: 3,
          content: "검증용 노트",
          createdAt: clock().toISOString(),
        },
      ],
      workspace: {
        name: "spring-study-board",
        canonicalPath: "/tmp/spring-study-board",
      },
      selectedFile: "src/main/java/com/ducami/studymate/StudymateApplication.java",
      latestRunSummary: {
        commandLabel: "Studymate tests",
        status: "passed",
        finishedAt: clock().toISOString(),
        summary: "BUILD SUCCESSFUL",
        truncated: false,
      },
      recentLearning: [
        {
          id: "recent-boundary",
          bookId: "spring",
          pageId: "spring-chapter-02",
          title: "Chapter 02. Study CRUD와 Validation",
          occurredAt: clock().toISOString(),
        },
      ],
    } as const;
    const candidates: readonly unknown[] = [
      withExtra(complete, "apiKey"),
      {
        ...complete,
        books: complete.books.map((book) => withExtra(book, "Authorization")),
      },
      {
        ...complete,
        wikiDocuments: complete.wikiDocuments.map((document) =>
          withExtra(document, "workspaceContent"),
        ),
      },
      {
        ...complete,
        wikiDocuments: complete.wikiDocuments.map((document) => ({
          ...document,
          blocks: document.blocks.map((block) => withExtra(block, "apiKey")),
        })),
      },
      {
        ...complete,
        notes: complete.notes.map((note) => withExtra(note, "terminalOutput")),
      },
      {
        ...complete,
        recentLearning: complete.recentLearning.map((entry) =>
          withExtra(entry, "apiKey"),
        ),
      },
      { ...complete, navigation: withExtra(complete.navigation, "apiKey") },
      { ...complete, workspace: withExtra(complete.workspace, "workspaceContent") },
      {
        ...complete,
        latestRunSummary: withExtra(complete.latestRunSummary, "terminalOutput"),
      },
      { ...complete, panelLayout: withExtra(complete.panelLayout, "apiKey") },
    ];

    // When / Then
    for (const candidate of candidates) {
      expect(() => parseAppData(candidate)).toThrow(StorageCorruptError);
    }
  });
});
