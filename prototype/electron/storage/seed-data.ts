import type { AppData } from "./app-schema.js";

export function createSeedData(): AppData {
  return {
    schemaVersion: 1,
    books: [
      {
        id: "economics",
        title: "경제 뉴스를 읽기 위한 기초 경제학",
        goal: "경제 개념을 이해하고 뉴스에 적용하기",
        currentPageId: "economics-inflation",
        progress: 45,
        kind: "wiki",
      },
      {
        id: "spring",
        title: "Spring Boot로 REST API 만들기",
        goal: "REST API를 직접 설계하고 구현하기",
        currentPageId: "spring-controller",
        progress: 60,
        kind: "practice",
      },
    ],
    wikiDocuments: [
      {
        id: "economics-inflation",
        bookId: "economics",
        title: "03-1. 물가와 인플레이션",
        blocks: [
          {
            id: "economics-inflation-intro",
            kind: "paragraph",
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
            id: "spring-controller-role",
            kind: "paragraph",
            content:
              "Controller는 외부 HTTP 요청을 애플리케이션 동작과 연결합니다.",
          },
          {
            id: "spring-controller-mapping",
            kind: "paragraph",
            content:
              "Spring은 HTTP Method와 요청 경로를 함께 확인해 실행할 메서드를 찾습니다.",
          },
        ],
      },
    ],
    notes: [],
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
    navigation: {
      currentBookId: "spring",
      currentPageId: "spring-controller",
      mode: "home",
      practiceStep: 3,
    },
    workspace: null,
    selectedFile: null,
    latestRunSummary: null,
    panelLayout: {
      navigationWidth: null,
      guideWidth: null,
      fileTreeWidth: null,
      terminalHeight: null,
    },
  };
}
