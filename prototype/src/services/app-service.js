import { savedNoteText } from "../practice/practiceData.js";

export class AppServiceError extends Error {
  constructor(error) {
    super(error.message);
    this.name = "AppServiceError";
    this.code = error.code;
    this.retryable = error.retryable;
  }
}

const memory = {
  revision: 0,
  state: {
    screen: "home",
    book: "spring",
    page: "spring-controller",
    mode: "home",
    step: 3,
    workspace: null,
    file: null,
    run: null,
    layout: {
      navigationWidth: null,
      guideWidth: null,
      fileTreeWidth: null,
      terminalHeight: null,
    },
    library: {
      books: [
        {
          id: "economics",
          title: "경제 뉴스를 읽기 위한 기초 경제학",
          goal: "경제 개념을 이해하고 뉴스에 적용하기",
          currentPageId: "economics-inflation",
          currentPageTitle: "03-1. 물가와 인플레이션",
          progress: 45,
          kind: "wiki",
        },
        {
          id: "spring",
          title: "Spring Boot로 REST API 만들기",
          goal: "REST API를 직접 설계하고 구현하기",
          currentPageId: "spring-controller",
          currentPageTitle: "04-2. Controller에서 요청 받기",
          progress: 60,
          kind: "practice",
        },
      ],
      recentLearning: [
        {
          id: "spring-answer",
          bookId: "spring",
          title: "질문 답변을 본문에 추가",
          occurredAt: "2026-07-30T00:50:00.000Z",
        },
        {
          id: "economics-edit",
          bookId: "economics",
          title: "기준금리 페이지 편집",
          occurredAt: "2026-07-29T00:00:00.000Z",
        },
      ],
    },
  },
  documents: [
    {
      id: "economics-inflation",
      bookId: "economics",
      title: "03-1. 물가와 인플레이션",
      blocks: [
        {
          id: "economics-inflation-intro",
          type: "paragraph",
          content: "물가의 변화가 가계와 경제 뉴스에 어떤 영향을 주는지 학습합니다.",
        },
      ],
    },
    {
      id: "spring-controller",
      bookId: "spring",
      title: "04-2. Controller에서 요청 받기",
      blocks: [
        {
          id: "spring-controller-role-heading",
          type: "heading",
          content: "Controller의 역할",
        },
        {
          id: "spring-controller-role",
          type: "paragraph",
          content: "Controller는 외부 HTTP 요청을 애플리케이션 동작과 연결합니다.",
        },
        {
          id: "spring-controller-mapping-heading",
          type: "heading",
          content: "요청 경로와 매핑",
        },
        {
          id: "spring-controller-mapping",
          type: "paragraph",
          content: "Spring은 HTTP Method와 요청 경로를 함께 확인해 실행할 메서드를 찾습니다.",
        },
        {
          id: "spring-controller-example",
          type: "code",
          content:
            '@PostMapping("/posts")\npublic ResponseEntity<PostResponse> create(\n    @RequestBody PostCreateRequest request\n) { ... }',
        },
        {
          id: "spring-controller-response-heading",
          type: "heading",
          content: "응답 상태 만들기",
        },
        {
          id: "spring-controller-response",
          type: "paragraph",
          content:
            "새 게시글이 만들어지면 HTTP 201 Created를 반환합니다. 경로, 상태 코드, 응답 본문을 함께 확인합니다.",
        },
      ],
    },
  ],
};

const success = (value) => Promise.resolve({ ok: true, value });
const failure = (code, message) =>
  Promise.resolve({
    ok: false,
    error: { code, message, retryable: code === "CONFLICT" },
  });
const copy = (value) => structuredClone(value);

function memoryApi() {
  const revisionedDocument = (document) => ({
    revision: memory.revision,
    document: copy(document),
  });
  const find = (documentId) =>
    memory.documents.find((document) => document.id === documentId);
  const checkRevision = (expectedRevision) =>
    expectedRevision === memory.revision;

  return {
    appState: {
      get: () =>
        success({ revision: memory.revision, state: copy(memory.state) }),
      update: ({ expectedRevision, patch }) => {
        if (!checkRevision(expectedRevision)) {
          return failure("CONFLICT", "다른 변경과 충돌했습니다.");
        }
        memory.state = {
          ...memory.state,
          ...copy(patch),
          layout: { ...memory.state.layout, ...copy(patch.layout ?? {}) },
        };
        memory.revision += 1;
        return success({ revision: memory.revision, state: copy(memory.state) });
      },
    },
    wiki: {
      list: ({ bookId }) =>
        success(
          memory.documents
            .filter((document) => document.bookId === bookId)
            .map(({ id, title }) => ({ id, bookId, title })),
        ),
      get: ({ documentId }) => {
        const document = find(documentId);
        return document
          ? success(revisionedDocument(document))
          : failure("NOT_FOUND", "요청한 문서를 찾을 수 없습니다.");
      },
      create: ({ bookId, title, blocks }) => {
        const document = {
          id: crypto.randomUUID(),
          bookId,
          title,
          blocks: copy(blocks),
        };
        memory.documents.push(document);
        memory.revision += 1;
        return success(revisionedDocument(document));
      },
      update: ({ documentId, expectedRevision, title, blocks }) => {
        const index = memory.documents.findIndex(
          (document) => document.id === documentId,
        );
        if (index < 0) return failure("NOT_FOUND", "요청한 문서를 찾을 수 없습니다.");
        if (!checkRevision(expectedRevision)) {
          return failure("CONFLICT", "다른 변경과 충돌했습니다.");
        }
        memory.documents[index] = {
          ...memory.documents[index],
          title,
          blocks: copy(blocks),
        };
        memory.revision += 1;
        return success(revisionedDocument(memory.documents[index]));
      },
      remove: ({ documentId, expectedRevision }) => {
        const index = memory.documents.findIndex(
          (document) => document.id === documentId,
        );
        if (index < 0) return failure("NOT_FOUND", "요청한 문서를 찾을 수 없습니다.");
        if (!checkRevision(expectedRevision)) {
          return failure("CONFLICT", "다른 변경과 충돌했습니다.");
        }
        memory.documents.splice(index, 1);
        memory.revision += 1;
        return success({ documentId });
      },
      savePracticeNote: ({
        documentId,
        expectedRevision,
        anchorId,
        note,
      }) => {
        const document = find(documentId);
        if (!document) return failure("NOT_FOUND", "요청한 문서를 찾을 수 없습니다.");
        if (!checkRevision(expectedRevision)) {
          return failure("CONFLICT", "다른 변경과 충돌했습니다.");
        }
        const anchor = document.blocks.findIndex((block) => block.id === anchorId);
        if (anchor < 0) return failure("NOT_FOUND", "삽입 위치를 찾을 수 없습니다.");
        document.blocks.splice(anchor + 1, 0, {
          id: `practice-note-${crypto.randomUUID()}`,
          type: "paragraph",
          content: note,
        });
        memory.revision += 1;
        return success(revisionedDocument(document));
      },
    },
  };
}

function unwrap(result) {
  if (result.ok) return result.value;
  throw new AppServiceError(result.error);
}

const api = window.studyBuilder ?? memoryApi();

export const appService = {
  getState: () => api.appState.get().then(unwrap),
  updateState: (expectedRevision, patch) =>
    api.appState.update({ expectedRevision, patch }).then(unwrap),
  listDocuments: (bookId) => api.wiki.list({ bookId }).then(unwrap),
  getDocument: (documentId) => api.wiki.get({ documentId }).then(unwrap),
  createDocument: (bookId, title, blocks) =>
    api.wiki.create({ bookId, title, blocks }).then(unwrap),
  updateDocument: (documentId, expectedRevision, title, blocks) =>
    api.wiki
      .update({ documentId, expectedRevision, title, blocks })
      .then(unwrap),
  removeDocument: (documentId, expectedRevision) =>
    api.wiki
      .remove({ documentId, expectedRevision, confirmed: true })
      .then(unwrap),
  savePracticeNote: (documentId, expectedRevision, anchorId, runSummary) =>
    api.wiki
      .savePracticeNote({
        documentId,
        expectedRevision,
        anchorId,
        note: savedNoteText,
        runSummary,
      })
      .then(unwrap),
};
