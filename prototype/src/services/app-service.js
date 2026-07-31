import { springCourseContent } from "../course/spring-course-content.js";

export class AppServiceError extends Error {
  constructor(error) {
    super(error.message);
    this.name = "AppServiceError";
    this.code = error.code;
    this.retryable = error.retryable;
  }
}

const coursePages = springCourseContent;
const economicsPage = {
  id: "economics-inflation",
  bookId: "economics",
  title: "03-2. 기준금리",
  kind: "user",
  readOnly: false,
  parentId: null,
  order: Number.MAX_SAFE_INTEGER,
  chapterLabel: null,
  objective: null,
  readingMinutes: null,
  practiceUnitIds: [],
  blocks: [],
};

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
          currentPageTitle: "Chapter 00. Spring Boot 프로젝트 생성",
          progress: 0,
          kind: "practice",
        },
        {
          id: "economics",
          title: "경제 뉴스를 읽기 위한 기초 경제학",
          goal: "금리·물가·환율의 의미와 관계 이해하기",
          currentPageId: "economics-inflation",
          currentPageTitle: "03-2. 기준금리",
          progress: 0,
          kind: "wiki",
        },
      ],
      recentLearning: [],
    },
  },
  documents: [...coursePages, economicsPage],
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
    navigation: {
      openExternal: ({ url }) => {
        window.open(url, "_blank", "noopener,noreferrer");
        return success({ opened: true });
      },
    },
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
            .map(({ blocks: _blocks, ...document }) => ({
              ...document,
              bookId,
              searchText:
                document.searchText ??
                `${document.title}\n${_blocks.map((block) => block.content).join("\n")}`.toLowerCase(),
            })),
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
          kind: "user",
          readOnly: false,
          parentId: null,
          order: Number.MAX_SAFE_INTEGER,
          chapterLabel: null,
          objective: null,
          readingMinutes: null,
          practiceUnitIds: [],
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
        if (memory.documents[index].readOnly) {
          return failure("PERMISSION_DENIED", "기본 강의는 직접 수정할 수 없습니다.");
        }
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
        if (memory.documents[index].readOnly) {
          return failure("PERMISSION_DENIED", "기본 강의는 삭제할 수 없습니다.");
        }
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
  openExternal: (url) => api.navigation.openExternal({ url }).then(unwrap),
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
