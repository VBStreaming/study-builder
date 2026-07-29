import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { AppRepository } from "../../electron/storage/app-repository.js";
import { JsonStore } from "../../electron/storage/json-store.js";

const roots: string[] = [];
const clock = (): Date => new Date("2026-07-30T01:02:03.456Z");

class InjectedWriteFailure extends Error {}

async function repository(
  beforeRename?: () => Promise<void>,
): Promise<{ readonly root: string; readonly repository: AppRepository }> {
  const root = await mkdtemp(join(tmpdir(), "study-builder-repository-"));
  roots.push(root);
  const options = beforeRename === undefined
    ? { userDataRoot: root, clock }
    : { userDataRoot: root, clock, beforeRename };
  return {
    root,
    repository: new AppRepository(
      new JsonStore(options),
      clock,
    ),
  };
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true })));
});

describe("AppRepository", () => {
  it("persists app position and restores it from a new repository", async () => {
    // Given
    const { root, repository: first } = await repository();
    const loaded = await first.getAppState();

    // When
    await first.updateAppState(loaded.revision, {
      screen: "practice",
      book: "spring",
      page: "spring-controller",
      mode: "practice",
      step: 4,
      layout: { navigationWidth: 208, terminalHeight: 260 },
      run: {
        commandLabel: "PostControllerTest",
        status: "passed",
        finishedAt: clock().toISOString(),
        summary: "1 test passed",
        truncated: false,
      },
    });
    const restored = await new AppRepository(
      new JsonStore({ userDataRoot: root, clock }),
      clock,
    ).getAppState();

    // Then
    expect(restored.state).toMatchObject({
      screen: "practice",
      book: "spring",
      page: "spring-controller",
      mode: "practice",
      step: 4,
      layout: { navigationWidth: 208, terminalHeight: 260 },
      run: { summary: "1 test passed" },
    });
  });

  it("creates, updates, lists, and deletes a revisioned wiki document", async () => {
    // Given
    const { repository: subject } = await repository();
    const initial = await subject.getAppState();

    // When
    const created = await subject.createWikiDocument({
      bookId: "spring",
      title: "새 문서",
      blocks: [{ id: "first", type: "paragraph", content: "초안" }],
    });
    const updated = await subject.updateWikiDocument({
      documentId: created.document.id,
      expectedRevision: created.revision,
      title: "수정한 문서",
      blocks: [{ id: "first", type: "paragraph", content: "완성" }],
    });
    const listed = await subject.listWikiDocuments("spring");
    await subject.removeWikiDocument({
      documentId: created.document.id,
      expectedRevision: updated.revision,
    });

    // Then
    expect(created.revision).toBe(initial.revision + 1);
    expect(updated.document.title).toBe("수정한 문서");
    expect(listed).toContainEqual({
      id: created.document.id,
      bookId: "spring",
      title: "수정한 문서",
    });
    await expect(subject.getWikiDocument(created.document.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("rejects stale writes without changing the current document", async () => {
    // Given
    const { repository: subject } = await repository();
    const current = await subject.getWikiDocument("spring-controller");

    // When
    const staleWrite = subject.updateWikiDocument({
      documentId: current.document.id,
      expectedRevision: current.revision + 1,
      title: "덮어쓰면 안 됨",
      blocks: current.document.blocks,
    });

    // Then
    await expect(staleWrite).rejects.toMatchObject({ code: "CONFLICT" });
    expect((await subject.getWikiDocument(current.document.id)).document).toEqual(
      current.document,
    );
  });

  it("saves one linked practice note after its anchor", async () => {
    // Given
    const { repository: subject } = await repository();
    const current = await subject.getWikiDocument("spring-controller");

    // When
    const saved = await subject.savePracticeNote({
      documentId: current.document.id,
      expectedRevision: current.revision,
      anchorId: "spring-controller-mapping",
      note: "경로를 고친 뒤 테스트가 통과했다.",
      runSummary: "PostControllerTest passed",
    });
    const duplicate = subject.savePracticeNote({
      documentId: current.document.id,
      expectedRevision: current.revision,
      anchorId: "spring-controller-mapping",
      note: "경로를 고친 뒤 테스트가 통과했다.",
      runSummary: "PostControllerTest passed",
    });

    // Then
    expect(
      saved.document.blocks.filter((block) =>
        block.id.startsWith("practice-note-"),
      ),
    ).toHaveLength(1);
    await expect(duplicate).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("keeps the prior state when the atomic write fails", async () => {
    // Given
    const healthy = await repository();
    const seeded = await healthy.repository.getAppState();
    const failing = new AppRepository(
      new JsonStore({
        userDataRoot: healthy.root,
        clock,
        beforeRename: async () => {
          throw new InjectedWriteFailure();
        },
      }),
      clock,
    );
    const loaded = await failing.getAppState();

    // When
    const update = failing.updateAppState(loaded.revision, { step: 5 });

    // Then
    await expect(update).rejects.toMatchObject({ code: "IO_ERROR" });
    expect((await failing.getAppState()).state).toEqual(seeded.state);
  });
});
