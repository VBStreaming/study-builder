export class AppServiceError extends Error {
  constructor(error) {
    super(error.message);
    this.name = "AppServiceError";
    this.code = error.code;
    this.retryable = error.retryable;
  }
}

const coursePages = [
  ["spring-chapter-00", "Chapter 00. Spring Boot 시작과 프로젝트 생성", "Spring Boot 프로젝트와 패키지 구조를 만들고 실행합니다."],
  ["spring-chapter-01", "Chapter 01. Study 조회 API", "Study 목록·상세 조회 요청의 Controller → Service → Repository 흐름을 확인합니다."],
  ["spring-chapter-02", "Chapter 02. Study CRUD와 Validation", "Study 생성·수정·삭제와 Bean Validation을 구현합니다."],
  ["spring-chapter-03", "Chapter 03. Study와 Todo 관계", "JPA 연관관계로 Study별 Todo를 구현합니다."],
  ["spring-chapter-04", "Chapter 04. 공통 응답과 예외 처리", "ApiResponse와 전역 예외 처리를 적용합니다."],
  ["spring-chapter-05", "Chapter 05. 회원가입과 로그인", "BCrypt 기반 회원가입과 로그인 검증을 구현합니다."],
  ["spring-chapter-06", "Chapter 06. JWT와 Spring Security", "JWT 인증과 Spring Security 인가 흐름을 구현합니다."],
].map(([id, title, content]) => ({
  id,
  bookId: "spring",
  title,
  blocks: [
    { id: `${id}-objective`, type: "heading", content: "학습 목표" },
    { id: `${id}-content`, type: "paragraph", content },
    {
      id: `${id}-source`,
      type: "source",
      content:
        "DUCAMI Spring Boot 강의 원문\nhttps://app.notion.com/p/SpringBoot-3aa6e559a65080b8ace0f98e381cd264",
    },
  ],
}));

const memory = {
  revision: 0,
  state: {
    screen: "home",
    book: "spring",
    page: "spring-chapter-00",
    mode: "home",
    step: 1,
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
          id: "spring",
          title: "SpringBoot를 이용한 백엔드 서비스 만들기",
          goal: "Studymate의 Study·Todo·인증 API를 직접 구현하기",
          currentPageId: "spring-chapter-00",
          currentPageTitle: "Chapter 00. Spring Boot 시작과 프로젝트 생성",
          progress: 0,
          kind: "practice",
        },
      ],
      recentLearning: [],
    },
  },
  documents: coursePages,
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
  savePracticeNote: (documentId, expectedRevision, anchorId, note, runSummary) =>
    api.wiki
      .savePracticeNote({
        documentId,
        expectedRevision,
        anchorId,
        note,
        runSummary,
      })
      .then(unwrap),
};
