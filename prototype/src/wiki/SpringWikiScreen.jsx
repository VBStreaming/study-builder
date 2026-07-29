import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  History,
  Link2,
  MoreHorizontal,
  Search,
} from "lucide-react";
import { savedNoteText } from "../practice/practiceData.js";
import {
  BookIdentity,
  IconAction,
  SearchField,
  SegmentedControl,
} from "../ui/UiPrimitives.jsx";

const chapters = [
  ["01", "웹 요청과 응답", ["01-1. HTTP의 기본", "01-2. REST API"]],
  ["02", "Spring 프로젝트 준비", ["02-1. 프로젝트 구조", "02-2. 의존성"]],
  ["03", "도메인과 서비스", ["03-1. 게시글 모델", "03-2. 서비스 계층"]],
  [
    "04",
    "Controller 만들기",
    ["04-1. Controller의 역할", "04-2. Controller에서 요청 받기"],
  ],
];

function WikiHeader({ onHome, onOpenPractice }) {
  return (
    <header className="spring-wiki-header">
      <div className="spring-wiki-identity">
        <IconAction label="홈으로" onClick={onHome}>
          <ArrowLeft size={18} />
        </IconAction>
        <BookIdentity title="Spring Boot로 REST API 만들기" compact />
      </div>
      <SegmentedControl
        value="wiki"
        onChange={(value) => value === "practice" && onOpenPractice()}
        label="작업공간 모드"
        options={[
          { value: "wiki", label: "위키" },
          { value: "practice", label: "학습" },
        ]}
      />
      <SearchField
        value=""
        onChange={() => {}}
        label="책에서 검색"
        placeholder="책에서 검색"
        shortcut="⌘ K"
      />
      <nav className="spring-wiki-actions" aria-label="학습서 도구">
        <IconAction label="출처"><Link2 size={17} /></IconAction>
        <IconAction label="질문"><CircleHelp size={17} /></IconAction>
        <IconAction label="수정 기록"><History size={17} /></IconAction>
        <SegmentedControl
          value="read"
          onChange={() => {}}
          label="문서 상태"
          options={[
            { value: "read", label: "읽기" },
            { value: "edit", label: "편집" },
          ]}
        />
        <IconAction label="더보기"><MoreHorizontal size={18} /></IconAction>
      </nav>
    </header>
  );
}

function WikiToc() {
  return (
    <aside className="spring-wiki-toc" aria-label="학습서 목차">
      <div className="spring-toc-heading">
        <span>나의 학습서</span>
        <strong>Spring Boot로 REST API 만들기</strong>
      </div>
      <label className="spring-toc-search">
        <Search size={15} />
        <input aria-label="목차 검색" placeholder="목차 검색" />
      </label>
      <span className="spring-toc-label">목차</span>
      <nav>
        {chapters.map(([number, title, pages]) => (
          <section key={number}>
            <button type="button" className="chapter">
              {number === "04" ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              <span>{number}. {title}</span>
            </button>
            {number === "04" ? (
              <div className="spring-page-list">
                {pages.map((page) => (
                  <button
                    key={page}
                    type="button"
                    className={page.startsWith("04-2") ? "current" : ""}
                  >
                    {page}
                  </button>
                ))}
              </div>
            ) : null}
          </section>
        ))}
      </nav>
    </aside>
  );
}

export function SpringWikiScreen({
  savedNote,
  onHome,
  onOpenPractice,
}) {
  return (
    <div className="spring-wiki-shell">
      <WikiHeader onHome={onHome} onOpenPractice={onOpenPractice} />
      <WikiToc />
      <main className="spring-wiki-canvas">
        <article className="spring-learning-page">
          <header>
            <span>04 · Controller 만들기</span>
            <h1>Controller에서 요청 받기</h1>
            <div className="spring-objective">
              <BookOpen size={18} />
              <p>
                <strong>학습 목표</strong>
                HTTP 요청이 Controller 메서드에 연결되는 원리와 요청 경로를
                선언하는 방법을 이해합니다.
              </p>
            </div>
            <nav className="spring-outline" aria-label="이 페이지의 목차">
              <span>목차</span>
              <a href="#role">01 Controller의 역할</a>
              <a href="#mapping">02 요청 경로와 매핑</a>
              <a href="#response">03 응답 상태 만들기</a>
            </nav>
          </header>
          <section id="role">
            <h2>Controller의 역할</h2>
            <p>
              Controller는 외부에서 들어온 HTTP 요청을 애플리케이션의 동작과
              연결합니다. 요청 본문을 읽고 Service에 필요한 작업을 요청한 뒤,
              처리 결과를 HTTP 응답으로 바꾸어 반환합니다.
            </p>
          </section>
          <section id="mapping">
            <h2>요청 경로와 매핑</h2>
            <p>
              Spring은 HTTP Method와 요청 경로를 함께 확인해 실행할 Controller
              메서드를 찾습니다. 따라서 테스트가 보내는 경로와
              <code>@PostMapping</code>에 선언한 경로가 정확히 같아야 합니다.
            </p>
            <pre><code>{`@PostMapping("/posts")
public ResponseEntity<PostResponse> create(
    @RequestBody PostCreateRequest request
) { ... }`}</code></pre>
            {savedNote ? (
              <aside className="saved-practice-note">
                <span><CheckCircle2 size={15} /> 실습에서 확인한 내용</span>
                <p>{savedNoteText}</p>
                <small>실습 단계 3 · PostControllerTest · 오늘 저장</small>
              </aside>
            ) : null}
          </section>
          <section id="response">
            <h2>응답 상태 만들기</h2>
            <p>
              새 게시글이 만들어지면 HTTP 201 Created를 반환합니다. 경로가
              맞아도 상태 코드나 응답 본문이 테스트 조건과 다르면 테스트는
              실패하므로 세 조건을 함께 확인해야 합니다.
            </p>
          </section>
          <footer className="spring-wiki-page-footer">
            <button type="button">← 04-1. Controller의 역할</button>
            <button type="button" onClick={onOpenPractice}>
              학습 모드에서 실습하기 →
            </button>
          </footer>
        </article>
      </main>
    </div>
  );
}
