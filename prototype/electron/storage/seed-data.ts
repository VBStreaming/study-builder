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
            id: "spring-controller-role-heading",
            kind: "heading",
            content: "Controller의 역할",
          },
          {
            id: "spring-controller-role",
            kind: "paragraph",
            content:
              "Controller는 외부 HTTP 요청을 애플리케이션 동작과 연결합니다.",
          },
          {
            id: "spring-controller-mapping-heading",
            kind: "heading",
            content: "요청 경로와 매핑",
          },
          {
            id: "spring-controller-mapping",
            kind: "paragraph",
            content:
              "Spring은 HTTP Method와 요청 경로를 함께 확인해 실행할 메서드를 찾습니다.",
          },
          {
            id: "spring-controller-example",
            kind: "code",
            content:
              '@PostMapping("/posts")\npublic ResponseEntity<PostResponse> create(\n    @RequestBody PostCreateRequest request\n) { ... }',
          },
          {
            id: "spring-controller-response-heading",
            kind: "heading",
            content: "응답 상태 만들기",
          },
          {
            id: "spring-controller-response",
            kind: "paragraph",
            content:
              "새 게시글이 만들어지면 HTTP 201 Created를 반환합니다. 경로, 상태 코드, 응답 본문을 함께 확인합니다.",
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
