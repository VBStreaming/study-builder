import type { AppData } from "./app-schema.js";
import { SPRING_COURSE_WIKI_DOCUMENTS } from "./spring-course-seed.js";

const WIKI_SAMPLE_BOOK = {
  id: "economics",
  title: "경제 뉴스를 읽기 위한 기초 경제학",
  goal: "금리·물가·환율의 의미와 관계 이해하기",
  currentPageId: "economics-inflation",
  progress: 0,
  kind: "wiki" as const,
} satisfies AppData["books"][number];

const WIKI_SAMPLE_DOCUMENTS: AppData["wikiDocuments"] = [
  {
    id: "economics-inflation",
    bookId: "economics",
    title: "03-2. 기준금리",
    blocks: [],
  },
];

const SPRING_COURSE_WIKI = SPRING_COURSE_WIKI_DOCUMENTS as AppData["wikiDocuments"];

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
      WIKI_SAMPLE_BOOK,
    ],
    wikiDocuments: [...SPRING_COURSE_WIKI, ...WIKI_SAMPLE_DOCUMENTS],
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
