import { useMemo, useState } from "react";
import { BookOpen, Edit3, FlaskConical } from "lucide-react";
import { HomeHeader } from "./HomeHeader.jsx";
import { HomeSidebar } from "./HomeSidebar.jsx";
import {
  ActionButton,
  StatusLabel,
} from "../ui/UiPrimitives.jsx";
import { practiceSteps } from "../practice/practiceData.js";

function relativeTime(occurredAt) {
  const elapsed = Date.now() - new Date(occurredAt).getTime();
  const minutes = Math.max(0, Math.floor(elapsed / 60_000));
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  return `${Math.floor(hours / 24)}일 전`;
}

function ContinueLearning({ book, state, recent, onOpenWiki, onOpenPractice }) {
  return (
    <section className="continue-section" aria-labelledby="continue-title">
      <h2 id="continue-title">계속 학습하기</h2>
      <div className="continue-row">
        <div className="book-cover book-cover-green">
          <strong>{book.title}</strong>
          <span><FlaskConical size={14} /> 실습형 학습서</span>
        </div>
        <div className="continue-context">
          <div>
            <span>현재 페이지</span>
            <strong>{book.currentPageTitle}</strong>
          </div>
          <div>
            <span>현재 실습 단계</span>
            <strong>{state.step} / {practiceSteps.length} 단계</strong>
          </div>
        </div>
        <div className="continue-actions">
          <ActionButton onClick={onOpenWiki}>위키로 이어보기</ActionButton>
          <ActionButton tone="primary" onClick={onOpenPractice}>
            학습 모드 열기
          </ActionButton>
        </div>
        <div className="continue-progress">
          <span
            role="progressbar"
            aria-label={`${book.title} 진행률`}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={book.progress}
            style={{ "--book-progress": `${book.progress}%` }}
          />
          <small>{book.progress}% 진행</small>
        </div>
        <p>
          <StatusLabel tone={state.workspace ? "success" : "neutral"} compact>
            {state.workspace ? "연결됨" : "폴더 미선택"}
          </StatusLabel>
          {state.workspace?.name ?? "실습 폴더를 선택하세요"}
          {recent ? ` · ${relativeTime(recent.occurredAt)}` : ""}
        </p>
      </div>
    </section>
  );
}

function BookItem({ book, onOpen }) {
  const practiceEnabled = book.kind === "practice";
  return (
    <article className="library-item">
      <button type="button" className="library-main" onClick={(event) => onOpen(book, event)}>
        <span className={`book-cover book-cover-${practiceEnabled ? "green" : "blue"}`}>
          <strong>{book.title}</strong>
          <small>
            {practiceEnabled ? (
              <FlaskConical size={13} aria-hidden="true" />
            ) : (
              <BookOpen size={13} aria-hidden="true" />
            )}
            {practiceEnabled ? "실습형 학습서" : "위키형 학습서"}
          </small>
        </span>
        <span className="book-details">
          <span><small>목표</small>{book.goal}</span>
          <span><small>마지막 페이지</small>{book.currentPageTitle}</span>
          <span className="book-progress">
            <span
              className="book-progress-track"
              role="progressbar"
              aria-label={`${book.title} 진행률`}
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow={book.progress}
            >
              <i style={{ "--book-progress": `${book.progress}%` }} />
            </span>
            <small>{book.progress}%</small>
          </span>
        </span>
      </button>
    </article>
  );
}

function RecentRail({ items, books, onOpenPractice, onOpenWiki }) {
  return (
    <aside className="recent-rail" aria-label="최근 학습 기록">
      <div className="recent-heading">
        <h2>최근 학습 기록</h2>
      </div>
      <div className="recent-list">
        {items.length === 0 ? (
          <p className="recent-empty">아직 학습 기록이 없습니다.</p>
        ) : null}
        {items.map((item) => {
          const book = books.find((candidate) => candidate.id === item.bookId);
          const openWiki = (event) => onOpenWiki(book, event);
          return (
            <button
              key={item.id}
              type="button"
              onClick={book?.kind === "practice" ? onOpenPractice : openWiki}
            >
              <Edit3 size={18} aria-hidden="true" />
              <span>
                <strong>{item.title}</strong>
                <small>{book?.title ?? item.bookId}</small>
                <time dateTime={item.occurredAt}>{relativeTime(item.occurredAt)}</time>
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}

export function HomeScreen({
  library,
  state,
  onOpenSpringWiki,
  onOpenPractice,
  onOpenWiki,
}) {
  const [query, setQuery] = useState("");
  const [navigation, setNavigation] = useState("home");
  const books = library?.books ?? [];
  const recentLearning = library?.recentLearning ?? [];
  const practiceBook = books.find((book) => book.kind === "practice");
  const filteredBooks = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return books;
    return books.filter((book) =>
      `${book.title} ${book.goal} ${book.currentPageTitle}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [query]);

  const openBook = (book, event) => {
    if (book.kind === "practice") onOpenSpringWiki(event);
    else onOpenWiki(book, event);
  };

  return (
    <div className="home-shell">
      <HomeHeader query={query} onQueryChange={setQuery} />
      <HomeSidebar selected={navigation} onSelect={setNavigation} />
      <main className="home-main">
        <div className="home-content">
          <header className="home-greeting">
            <p>로컬 학습 기록을 이어서 확인하세요.</p>
            <h1>{navigation === "books" ? "내 학습서" : "오늘 이어서 배울까요?"}</h1>
          </header>
          {navigation === "home" && practiceBook ? (
            <ContinueLearning
              book={practiceBook}
              state={state}
              recent={recentLearning.find((item) => item.bookId === practiceBook.id)}
              onOpenWiki={onOpenSpringWiki}
              onOpenPractice={onOpenPractice}
            />
          ) : null}
          <section className="library-section" aria-labelledby="library-title">
            <div className="library-heading">
              <h2 id="library-title">내 학습서</h2>
            </div>
            <div className="library-grid">
              {filteredBooks.map((book) => (
                <BookItem key={book.id} book={book} onOpen={openBook} />
              ))}
            </div>
          </section>
        </div>
        <RecentRail
          items={recentLearning}
          books={books}
          onOpenPractice={onOpenPractice}
          onOpenWiki={onOpenWiki}
        />
      </main>
    </div>
  );
}
