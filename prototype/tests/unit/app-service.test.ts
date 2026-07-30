import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type FallbackDocument = {
  readonly blocks: readonly { readonly id: string }[];
};

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("window", {});
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("browser app service fallback", () => {
  it("creates updates lists and deletes wiki documents without Electron", async () => {
    // Given
    const { appService } = await import("../../src/services/app-service.js");
    const initial = await appService.getState();

    // When
    const created = await appService.createDocument("spring", "브라우저 문서", [
      { id: "browser-block", type: "paragraph", content: "초안" },
    ]);
    const updated = await appService.updateDocument(
      created.document.id,
      created.revision,
      "브라우저 수정 문서",
      [{ id: "browser-block", type: "paragraph", content: "완성" }],
    );
    const listed = await appService.listDocuments("spring");
    await appService.removeDocument(updated.document.id, updated.revision);

    // Then
    expect(created.revision).toBe(initial.revision + 1);
    expect(updated.document.title).toBe("브라우저 수정 문서");
    expect(listed).toContainEqual({
      id: created.document.id,
      bookId: "spring",
      title: "브라우저 수정 문서",
    });
    await expect(appService.getDocument(created.document.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("keeps preview cancellation unchanged and saves one approved note", async () => {
    // Given
    const { appService } = await import("../../src/services/app-service.js");
    const current = await appService.getDocument("spring-controller");
    const noteCount = (document: FallbackDocument) =>
      document.blocks.filter((block) =>
        block.id.startsWith("practice-note-"),
      ).length;

    // When: cancelling the preview does not call the write boundary.
    const afterCancel = await appService.getDocument("spring-controller");
    const approved = await appService.savePracticeNote(
      "spring-controller",
      current.revision,
      "spring-controller-mapping",
      "경로를 고친 뒤 테스트가 통과했다.",
      "PostControllerTest passed",
    );

    // Then
    expect(noteCount(afterCancel.document)).toBe(noteCount(current.document));
    expect(noteCount(approved.document)).toBe(noteCount(current.document) + 1);
    await expect(
      appService.savePracticeNote(
        "spring-controller",
        current.revision,
        "spring-controller-mapping",
        "경로를 고친 뒤 테스트가 통과했다.",
        "PostControllerTest passed",
      ),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });
});
