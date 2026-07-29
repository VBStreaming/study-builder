import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Edit3,
  FileQuestion,
  Filter,
  FlaskConical,
  MoreHorizontal,
} from "lucide-react";
import { books, recentLearning } from "./homeData.js";
import { HomeHeader } from "./HomeHeader.jsx";
import { HomeSidebar } from "./HomeSidebar.jsx";
import {
  ActionButton,
  IconAction,
  SelectButton,
  StatusLabel,
} from "../ui/UiPrimitives.jsx";

const activityIcons = {
  answer: FileQuestion,
  test: FlaskConical,
  edit: Edit3,
};

function ContinueLearning({ onOpenWiki, onOpenPractice }) {
  return (
    <section className="continue-section" aria-labelledby="continue-title">
      <h2 id="continue-title">계속 학습하기</h2>
      <div className="continue-row">
        <div className="book-cover book-cover-green">
          <strong>Spring Boot로<br />REST API<br />만들기</strong>
          <span><FlaskConical size={14} /> 실습형 학습서</span>
        </div>
        <div className="continue-context">
          <div>
            <span>현재 페이지</span>
            <strong>04-2. Controller에서 요청 받기</strong>
          </div>
          <div>
            <span>현재 실습 단계</span>
            <strong>POST /posts 구현 · 3/5</strong>
          </div>
        </div>
        <div className="continue-actions">
          <ActionButton onClick={onOpenWiki}>위키로 이어보기</ActionButton>
          <ActionButton tone="primary" onClick={onOpenPractice}>
            학습 모드 열기
          </ActionButton>
        </div>
        <div className="continue-progress">
          <span style={{ "--book-progress": "60%" }} />
          <small>60% 진행</small>
        </div>
        <p>
          <StatusLabel tone="success" compact>연결됨</StatusLabel>
          spring-study-board · 12분 전
        </p>
      </div>
    </section>
  );
}

function BookItem({ book, onOpen }) {
  return (
    <article className="library-item">
      <button type="button" className="library-main" onClick={() => onOpen(book)}>
        <span className={`book-cover book-cover-${book.tone}`}>
          <strong>{book.title}</strong>
          <small>
            {book.practiceEnabled ? (
              <FlaskConical size={13} aria-hidden="true" />
            ) : (
              <BookOpen size={13} aria-hidden="true" />
            )}
            {book.typeLabel}
          </small>
        </span>
        <span className="book-details">
          <span><small>목표</small>{book.goal}</span>
          <span><small>마지막 페이지</small>{book.page}</span>
          <span><small>최근 학습</small>{book.recent}</span>
          <span className="book-progress">
            <i style={{ "--book-progress": `${book.progress}%` }} />
            <small>{book.progress}%</small>
          </span>
        </span>
      </button>
      <IconAction label={`${book.title} 메뉴`} className="library-menu">
        <MoreHorizontal size={17} />
      </IconAction>
    </article>
  );
}

function RecentRail({ onOpenPractice, onOpenWiki }) {
  return (
    <aside className="recent-rail" aria-label="최근 학습 기록">
      <div className="recent-heading">
        <h2>최근 학습 기록</h2>
        <button type="button">모두 보기</button>
      </div>
      <div className="recent-list">
        {recentLearning.map((item) => {
          const Icon = activityIcons[item.id];
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.id === "edit" ? onOpenWiki : onOpenPractice}
            >
              <Icon size={18} aria-hidden="true" />
              <span>
                <strong>{item.title}</strong>
                <small>{item.book}</small>
                <time>{item.time}</time>
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}

export function HomeScreen({ onOpenLegacyWiki, onOpenSpringWiki, onOpenPractice }) {
  const [query, setQuery] = useState("");
  const [navigation, setNavigation] = useState("home");
  const filteredBooks = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return books;
    return books.filter((book) =>
      `${book.title} ${book.goal} ${book.page} ${book.typeLabel}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [query]);

  const openBook = (book) => {
    if (book.id === "economics") onOpenLegacyWiki();
    else if (book.id === "spring") onOpenSpringWiki();
  };

  return (
    <div className="home-shell">
      <HomeHeader query={query} onQueryChange={setQuery} />
      <HomeSidebar selected={navigation} onSelect={setNavigation} />
      <main className="home-main">
        <div className="home-content">
          <header className="home-greeting">
            <p>좋은 오후예요, 승민님.</p>
            <h1>{navigation === "books" ? "내 학습서" : "오늘 이어서 배울까요?"}</h1>
          </header>
          {navigation === "home" ? (
            <ContinueLearning
              onOpenWiki={onOpenSpringWiki}
              onOpenPractice={onOpenPractice}
            />
          ) : null}
          <section className="library-section" aria-labelledby="library-title">
            <div className="library-heading">
              <h2 id="library-title">내 학습서</h2>
              <div>
                <SelectButton>최근 학습 순</SelectButton>
                <ActionButton icon={Filter}>필터</ActionButton>
              </div>
            </div>
            <div className="library-grid">
              {filteredBooks.map((book) => (
                <BookItem key={book.id} book={book} onOpen={openBook} />
              ))}
            </div>
            <button type="button" className="all-books-button">
              내 학습서 모두 보기 <ArrowRight size={15} />
            </button>
          </section>
        </div>
        <RecentRail
          onOpenPractice={onOpenPractice}
          onOpenWiki={onOpenLegacyWiki}
        />
      </main>
    </div>
  );
}
