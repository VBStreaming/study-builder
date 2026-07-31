import type { AppData } from "./app-schema.js";
import { SPRING_COURSE_WIKI_DOCUMENTS } from "./spring-course-seed.js";

export function createSeedData(): AppData {
  return {
    schemaVersion: 1,
    books: [
      {
        id: "spring",
        title: "SpringBoot를 이용한 백엔드 서비스 만들기",
        goal: "Studymate의 Study·Todo·인증 API를 직접 구현하기",
        currentPageId: "spring-chapter-00",
        progress: 0,
        kind: "practice",
      },
    ],
    wikiDocuments: SPRING_COURSE_WIKI_DOCUMENTS,
    notes: [],
    recentLearning: [],
    navigation: {
      currentBookId: "spring",
      currentPageId: "spring-chapter-00",
      mode: "home",
      practiceStep: 1,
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
