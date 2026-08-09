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
  it("keeps bundled course pages read-only while exposing personal pages as editable", async () => {
    const { repository: subject } = await repository();

    expect((await subject.getWikiDocument("spring-chapter-00")).document.readOnly)
      .toBe(true);
    expect((await subject.getWikiDocument("economics-inflation")).document.readOnly)
      .toBe(false);
  });

  it("persists app position and restores it from a new repository", async () => {
    // Given
    const { root, repository: first } = await repository();
    const loaded = await first.getAppState();

    // When
    await first.updateAppState(loaded.revision, {
      screen: "practice",
      book: "spring",
      page: "spring-chapter-03",
      mode: "practice",
      step: 4,
      layout: { navigationWidth: 208, terminalHeight: 260 },
      run: {
        commandLabel: "Studymate tests",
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
      page: "spring-chapter-03",
      mode: "practice",
      step: 4,
      layout: { navigationWidth: 208, terminalHeight: 260 },
      run: { summary: "1 test passed" },
    });
  });

  it("records progress only after a successful run for that exact step", async () => {
    // Given: a new course with no completion history.
    const { repository: subject } = await repository();
    const initial = await subject.getAppState();

    // When: the learner jumps directly to step 7 without running it.
    const jumped = await subject.updateAppState(initial.revision, {
      page: "spring-chapter-06",
      step: 7,
      run: null,
    });

    // Then: navigation alone changes neither completion history nor progress.
    expect(jumped.state.library.books[0]?.progress).toBe(0);
    expect(jumped.state.library.recentLearning).toEqual([]);

    // When: that step's test passes twice.
    const passed = await subject.updateAppState(jumped.revision, {
      run: {
        commandLabel: "Studymate tests",
        status: "passed",
        finishedAt: clock().toISOString(),
        summary: "BUILD SUCCESSFUL",
        truncated: false,
      },
    });
    const repeated = await subject.updateAppState(passed.revision, {
      run: {
        commandLabel: "Studymate tests",
        status: "passed",
        finishedAt: clock().toISOString(),
        summary: "BUILD SUCCESSFUL",
        truncated: false,
      },
    });

    // Then: only step 7 is recorded and a repeat run does not inflate progress.
    expect(repeated.state.library.recentLearning.map((entry) => entry.id))
      .toEqual(["practice-step-7"]);
    expect(repeated.state.library.books[0]?.progress).toBe(6);
  });

  it("completes an observation practice only after its checklist result is saved", async () => {
    // Given: the observation-based Gradle practice is open.
    const { repository: subject } = await repository();
    const initial = await subject.getAppState();
    const opened = await subject.updateAppState(initial.revision, {
      page: "spring-chapter-00-gradle",
      step: 2,
      run: null,
    });

    // When: the approved observation command succeeds but no note is saved yet.
    const passed = await subject.updateAppState(opened.revision, {
      run: {
        commandLabel: "./gradlew tasks",
        status: "passed",
        finishedAt: clock().toISOString(),
        summary: "Build tasks\nVerification tasks",
        truncated: false,
      },
    });

    // Then: command success alone is not completion.
    expect(passed.state.library.recentLearning).toEqual([]);
    expect(passed.state.library.books[0]?.progress).toBe(0);

    // When: the learner saves the non-empty observation result.
    const document = await subject.getWikiDocument("spring-chapter-00-gradle");
    await subject.savePracticeNote({
      documentId: document.document.id,
      expectedRevision: document.revision,
      anchorId: document.document.blocks[0]!.id,
      note: "tasks 결과에서 build와 test 작업을 확인했습니다.",
      runSummary: "Build tasks\nVerification tasks",
    });
    const completed = await subject.getAppState();

    // Then: the note closes only that observation unit.
    expect(completed.state.library.recentLearning.map((entry) => entry.id))
      .toEqual(["practice-step-2"]);
    expect(completed.state.library.books[0]?.progress).toBe(6);
  });

  it("protects built-in course documents from writes and preserves them after restart", async () => {
    const { root, repository: subject } = await repository();
    const course = await subject.getWikiDocument("spring-chapter-01");
    const blocks = course.document.blocks.map((block, index) =>
      index === 0
        ? { ...block, content: `${block.content}\n직접 편집한 설명` }
        : block,
    );

    await expect(subject.updateWikiDocument({
      documentId: course.document.id,
      expectedRevision: course.revision,
      title: "Chapter 01. 직접 편집한 조회 API",
      blocks,
    })).rejects.toMatchObject({ code: "PERMISSION_DENIED" });
    await expect(subject.removeWikiDocument({
      documentId: course.document.id,
      expectedRevision: course.revision,
    })).rejects.toMatchObject({ code: "PERMISSION_DENIED" });

    const restored = new AppRepository(
      new JsonStore({ userDataRoot: root, clock }),
      clock,
    );
    expect((await restored.getWikiDocument(course.document.id)).document)
      .toMatchObject({
        title: course.document.title,
        readOnly: true,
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
    expect(listed).toContainEqual(expect.objectContaining({
      id: created.document.id,
      bookId: "spring",
      title: "수정한 문서",
      kind: "user",
      readOnly: false,
    }));
    await expect(subject.getWikiDocument(created.document.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("rejects stale writes without changing the current document", async () => {
    // Given
    const { repository: subject } = await repository();
    const current = await subject.getWikiDocument("spring-chapter-00");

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
    const current = await subject.getWikiDocument("spring-chapter-00");
    const anchorId = current.document.blocks[0]!.id;

    // When
    const saved = await subject.savePracticeNote({
      documentId: current.document.id,
      expectedRevision: current.revision,
      anchorId,
      note: "경로를 고친 뒤 테스트가 통과했다.",
      runSummary: "BUILD SUCCESSFUL",
    });
    const duplicate = subject.savePracticeNote({
      documentId: current.document.id,
      expectedRevision: current.revision,
      anchorId,
      note: "경로를 고친 뒤 테스트가 통과했다.",
      runSummary: "BUILD SUCCESSFUL",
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
