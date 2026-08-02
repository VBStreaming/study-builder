import {
  AlignLeft,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Bookmark,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Copy,
  ExternalLink,
  FilePlus2,
  FileText,
  GripVertical,
  History,
  Lightbulb,
  Link2,
  List,
  LoaderCircle,
  MessageCircleQuestion,
  MoreHorizontal,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  Plus,
  Quote,
  Redo2,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Table2,
  Text,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { assistantService } from "./services/assistant-service.js";
import { assistantMarkdownBlocks } from "./practice/assistant-markdown.js";

const selectedSource =
  "기준금리는 중앙은행이 다른 금융기관과 거래할 때 기준이 되는 금리다.";

const exampleQuestion =
  "중앙은행이 일반 사람이나 기업이 아니라 금융기관과 거래한다는 뜻인가요?";

const aiAnswer =
  "대체로 그렇습니다. 중앙은행은 일반 소비자에게 직접 예금이나 대출 서비스를 제공하는 은행이 아닙니다. 주로 시중은행 같은 금융기관과 거래하며, 이 과정에서 정한 금리와 정책이 시장의 대출·예금 금리에 간접적으로 영향을 줍니다.";

const proposedExplanation =
  "쉽게 말하면, 한국은행은 개인에게 직접 돈을 빌려주는 은행이 아니라 ‘은행들의 은행’에 가깝습니다. 한국은행이 시중은행과 거래할 때 기준이 되는 금리가 바뀌면, 시중은행의 자금 조달 비용도 달라지고 그 변화가 예금금리와 대출금리로 이어집니다.";

const chapters = [
  {
    id: "01",
    title: "경제를 바라보는 기본 관점",
    pages: [
      ["01-1", "경제 활동이란 무엇인가"],
      ["01-2", "시장과 가격"],
    ],
  },
  {
    id: "02",
    title: "물가와 인플레이션",
    pages: [
      ["02-1", "물가란 무엇인가"],
      ["02-2", "인플레이션은 왜 발생하는가"],
      ["02-3", "물가가 생활에 미치는 영향"],
    ],
  },
  {
    id: "03",
    title: "금리",
    pages: [
      ["03-1", "금리는 돈의 가격이다"],
      ["03-2", "기준금리"],
      ["03-3", "금리와 소비·투자"],
    ],
  },
  {
    id: "04",
    title: "환율",
    pages: [
      ["04-1", "환율의 의미"],
      ["04-2", "환율과 수출입"],
      ["04-3", "금리, 물가, 환율의 관계"],
    ],
  },
];

const allPages = chapters.flatMap((chapter) =>
  chapter.pages.map(([id, title]) => ({
    id,
    title,
    chapterId: chapter.id,
    chapterTitle: chapter.title,
  })),
);

const blockMenuItems = [
  ["up", ArrowUp, "위로 이동"],
  ["down", ArrowDown, "아래로 이동"],
  ["duplicate", Copy, "복제"],
  ["transform", Redo2, "블록 변환"],
  ["delete", Trash2, "삭제"],
];

const slashItems = [
  ["text", Text, "텍스트"],
  ["heading", AlignLeft, "제목"],
  ["example", Lightbulb, "예시"],
  ["callout", Quote, "콜아웃"],
  ["table", Table2, "표"],
  ["code", FileText, "코드"],
  ["formula", Sparkles, "수식"],
  ["quiz", CircleHelp, "퀴즈"],
  ["note", NotebookPen, "노트"],
  ["source", Link2, "출처"],
];

function IconButton({ label, children, className = "", ...props }) {
  return (
    <button
      className={`icon-button ${className}`}
      aria-label={label}
      title={label}
      type="button"
      {...props}
    >
      {children}
    </button>
  );
}

export function ReadEditControl({ mode, onChange }) {
  return (
    <div className="mode-control" aria-label="읽기 또는 편집 모드">
      <button
        className={mode === "read" ? "active" : ""}
        onClick={() => onChange("read")}
        type="button"
      >
        읽기
      </button>
      <button
        className={mode === "edit" ? "active" : ""}
        onClick={() => onChange("edit")}
        type="button"
      >
        편집
      </button>
    </div>
  );
}

function HeaderBookIdentity({ onHome, bookTitle = "경제 뉴스를 읽기 위한 기초 경제학" }) {
  return (
    <div className="header-book">
      <IconButton label="홈으로" onClick={onHome}>
        <ArrowLeft size={18} />
      </IconButton>
      <BookOpen className="book-mark" size={20} aria-hidden="true" />
      <span className="header-title">{bookTitle}</span>
    </div>
  );
}

function HeaderBookSearch({ value, onChange }) {
  const inputRef = useRef(null);
  useEffect(() => {
    const focusSearch = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);
  return (
    <label className="book-search">
      <Search size={16} aria-hidden="true" />
      <input
        ref={inputRef}
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder="책에서 검색"
        aria-label="책에서 검색"
      />
      <kbd>⌘ K</kbd>
    </label>
  );
}

function HeaderToolButton({ icon: Icon, children, onClick }) {
  return (
    <button type="button" onClick={onClick}>
      <Icon size={16} />
      <span>{children}</span>
    </button>
  );
}

function HeaderToolNavigation({
  onOpenQuestions,
  onOpenSources,
  onOpenHistory,
  showMore,
  setShowMore,
  onMoreAction,
}) {
  return (
    <nav className="header-actions" aria-label="학습서 도구">
      <HeaderToolButton icon={Link2} onClick={onOpenSources}>
        출처
      </HeaderToolButton>
      <HeaderToolButton
        icon={MessageCircleQuestion}
        onClick={onOpenQuestions}
      >
        질문
      </HeaderToolButton>
      <HeaderToolButton icon={History} onClick={onOpenHistory}>
        수정 기록
      </HeaderToolButton>
      <div className="relative">
        <IconButton
          label="더보기"
          onClick={() => setShowMore((value) => !value)}
          aria-expanded={showMore}
        >
          <MoreHorizontal size={19} />
        </IconButton>
        {showMore && (
          <div className="header-popover" role="menu">
            <button type="button" role="menuitem" onClick={() => onMoreAction("info")}>
              학습서 정보
            </button>
            <button type="button" role="menuitem" onClick={() => onMoreAction("print")}>
              인쇄
            </button>
            <button type="button" role="menuitem" onClick={() => onMoreAction("export")}>
              내보내기
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}

export function AppHeader({
  onHome,
  bookTitle,
  query,
  onQueryChange,
  onOpenQuestions,
  onOpenSources,
  onOpenHistory,
  showMore,
  setShowMore,
  onMoreAction,
}) {
  return (
    <header className="app-header">
      <HeaderBookIdentity onHome={onHome} bookTitle={bookTitle} />
      <HeaderBookSearch value={query} onChange={onQueryChange} />
      <HeaderToolNavigation
        onOpenQuestions={onOpenQuestions}
        onOpenSources={onOpenSources}
        onOpenHistory={onOpenHistory}
        showMore={showMore}
        setShowMore={setShowMore}
        onMoreAction={onMoreAction}
      />
    </header>
  );
}

export function PageTreeItem({ page, currentPageId, onNavigate }) {
  const current = currentPageId === page[0];
  return (
    <div className={`page-tree-row ${current ? "current" : ""}`}>
      <button
        type="button"
        className="page-tree-item"
        onClick={(event) => onNavigate(page[0], event)}
        aria-current={current ? "page" : undefined}
      >
        <span>{page[0]}.</span>
        <span>{page[1]}</span>
      </button>
    </div>
  );
}

export function ChapterTreeItem({
  chapter,
  expanded,
  onToggle,
  currentPageId,
  onNavigate,
}) {
  return (
    <section className="chapter-tree-item">
      <div className="chapter-row">
        <button
          className="chapter-toggle"
          type="button"
          aria-expanded={expanded}
          onClick={onToggle}
        >
          {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          <span>{chapter.id}. {chapter.title}</span>
        </button>
      </div>
      {expanded && (
        <div className="page-tree">
          {chapter.pages.map((page) => (
            <PageTreeItem
              key={page[0]}
              page={page}
              currentPageId={currentPageId}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function BookTableOfContents({
  expandedChapters,
  setExpandedChapters,
  currentPageId,
  onNavigate,
  collapsed,
  onToggleCollapsed,
  chaptersData = chapters,
  bookTitle = "경제 뉴스를 읽기 위한 기초 경제학",
}) {
  const [query, setQuery] = useState("");

  if (collapsed) {
    return (
      <aside
        className="book-toc book-toc-collapsed"
        aria-label="접힌 학습서 목차"
      >
        <IconButton
          label="목차 펼치기"
          className="toc-expand"
          onClick={onToggleCollapsed}
          aria-expanded="false"
        >
          <PanelLeftOpen size={18} />
        </IconButton>
        <BookOpen className="toc-collapsed-book" size={19} aria-hidden="true" />
        <nav className="toc-collapsed-chapters" aria-label="접힌 책의 장">
          {chaptersData.map((chapter) => {
            const current = currentPageId.startsWith(chapter.id);
            return (
              <button
                key={chapter.id}
                type="button"
                className={current ? "current" : ""}
                aria-label={`${chapter.id}. ${chapter.title} 목차 펼치기`}
                aria-current={current ? "page" : undefined}
                onClick={onToggleCollapsed}
              >
                {chapter.id}
              </button>
            );
          })}
        </nav>
      </aside>
    );
  }

  return (
    <aside className="book-toc" aria-label="학습서 목차">
      <div className="toc-heading">
        <div>
          <span className="eyebrow">나의 학습서</span>
          <h2>{bookTitle}</h2>
        </div>
        <IconButton
          label="목차 접기"
          onClick={onToggleCollapsed}
          aria-expanded="true"
        >
          <PanelLeftClose size={17} />
        </IconButton>
      </div>
      <label className="toc-search">
        <Search size={15} aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="목차 검색"
          aria-label="목차 검색"
        />
      </label>
      <div className="toc-label">목차</div>
      <nav className="chapter-tree" aria-label="책의 장과 페이지">
        {chaptersData.map((chapter) => {
          const matches =
            !query ||
            `${chapter.id} ${chapter.title} ${chapter.pages.flat().join(" ")}`
              .toLowerCase()
              .includes(query.toLowerCase());
          if (!matches) return null;
          return (
            <ChapterTreeItem
              key={chapter.id}
              chapter={chapter}
              expanded={expandedChapters[chapter.id]}
              onToggle={() =>
                setExpandedChapters((current) => ({
                  ...current,
                  [chapter.id]: !current[chapter.id],
                }))
              }
              currentPageId={currentPageId}
              onNavigate={onNavigate}
            />
          );
        })}
      </nav>
      <div className="toc-footer">
        <div>
          <span>대상 학습자</span>
          <strong>경제 용어를 거의 모르는 고등학생</strong>
        </div>
        <div>
          <span>학습 목표</span>
          <p>금리·물가·환율의 의미와 관계 이해하기</p>
        </div>
      </div>
    </aside>
  );
}

export function InlineSelectionToolbar({ onAsk, onAction, readOnly = false }) {
  const actions = [
    [MessageCircleQuestion, "질문하기", "ask"],
    [Lightbulb, "쉽게 설명", "easy"],
    [Plus, "예시 추가", "example"],
    [PenLine, "수정 요청", "revise"],
    [Link2, "출처 확인", "source"],
    [NotebookPen, "메모", "memo"],
  ].slice(0, readOnly ? 2 : undefined);

  return (
    <div
      className="selection-toolbar"
      data-testid="selection-toolbar"
      role="toolbar"
      aria-label="선택한 문장 도구"
    >
      {actions.map(([Icon, label, key]) => (
        <button
          type="button"
          key={key}
          onClick={key === "ask" ? onAsk : () => onAction(label)}
        >
          <Icon size={15} />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

export function QuestionAnchorMarker({ onClick }) {
  return (
    <button
      type="button"
      className="question-anchor"
      onClick={onClick}
      aria-label="이 문장의 질문 다시 열기"
      title="질문 다시 열기"
      data-testid="question-anchor"
    >
      <MessageCircleQuestion size={16} />
    </button>
  );
}

function BlockMenu({ onAction }) {
  return (
    <div className="block-menu" role="menu">
      {blockMenuItems.map(([key, Icon, label]) => (
        <button
          key={key}
          type="button"
          role="menuitem"
          onClick={() => onAction(key)}
          className={key === "delete" ? "danger" : ""}
        >
          <Icon size={15} />
          {label}
        </button>
      ))}
    </div>
  );
}

export function ContentBlock({
  block,
  mode,
  isSource,
  selected,
  toolbarVisible,
  anchored,
  onSelectSource,
  onAskQuestion,
  onMouseUpSource,
  onReopenThread,
  menuOpen,
  onMenuToggle,
  onMenuAction,
  onUpdate,
  dragging,
  dropPosition,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}) {
  if (mode === "edit") {
    return (
      <div
        className={`content-block edit-block type-${block.type} ${
          dragging ? "dragging" : ""
        } ${dropPosition ? `drop-${dropPosition}` : ""}`}
        onDragOver={onDragOver}
        onDrop={onDrop}
      >
        <button
          className="block-handle"
          type="button"
          draggable
          aria-label="블록 드래그 및 메뉴"
          title="드래그하여 문단 순서 변경 · 클릭하여 메뉴 열기"
          onClick={onMenuToggle}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
        >
          <GripVertical size={18} />
        </button>
        <div
          className="editable-content"
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-label="학습서 블록 편집"
          onBlur={(event) => onUpdate(event.currentTarget.textContent || "")}
        >
          {block.text}
        </div>
        <IconButton
          label="AI로 블록 편집"
          className="ai-edit-button"
          onClick={() => onSelectSource()}
        >
          <Bot size={15} />
        </IconButton>
        {menuOpen && <BlockMenu onAction={onMenuAction} />}
      </div>
    );
  }

  if (!isSource) {
    return (
      <p className={`content-block reading-block type-${block.type}`}>
        {block.text}
      </p>
    );
  }

  const [before, after] = block.text.split(selectedSource);
  return (
    <div
      className={`content-block source-paragraph ${
        anchored ? "has-anchor" : ""
      }`}
      id="source-paragraph"
      tabIndex={-1}
    >
      {toolbarVisible && (
        <InlineSelectionToolbar
          onAsk={onAskQuestion}
          onAction={onSelectSource}
        />
      )}
      <p onMouseUp={onMouseUpSource}>
        {before}
        <button
          className={`selectable-sentence ${
            selected ? "selected" : anchored ? "anchored" : ""
          }`}
          type="button"
          onClick={onSelectSource}
          aria-label="질문할 문장 선택"
        >
          {selectedSource}
        </button>
        {after}
      </p>
      {anchored && <QuestionAnchorMarker onClick={onReopenThread} />}
    </div>
  );
}

export function SelectedTextQuote({ onReturn }) {
  return (
    <section className="selected-quote">
      <div className="panel-label">선택한 원문</div>
      <blockquote>{selectedSource}</blockquote>
      <button type="button" onClick={onReturn}>
        <ArrowLeft size={15} />
        원문으로 돌아가기
      </button>
    </section>
  );
}

export function AIExplanation() {
  return (
    <section className="ai-explanation" data-testid="ai-explanation">
      <div className="answer-heading">
        <BookOpen size={16} />
        <strong>문맥 설명</strong>
      </div>
      <p>{aiAnswer}</p>
      <div className="answer-note">
        <Lightbulb size={15} />
        <span>
          핵심은 중앙은행의 결정이 개인에게 직접 적용되는 것이 아니라 금융기관을
          거쳐 시장 금리로 전달된다는 점입니다.
        </span>
      </div>
    </section>
  );
}

export function AnswerActionBar({ onAddToBook }) {
  return (
    <div className="answer-action-bar">
      <button className="primary-panel-action" type="button" onClick={onAddToBook}>
        <Plus size={16} />
        본문에 추가
      </button>
    </div>
  );
}

export function ContextPanel({
  question,
  setQuestion,
  phase,
  onSubmit,
  onClose,
  onReturn,
  onAddToBook,
}) {
  return (
    <aside className="context-panel" aria-label="선택 문장 질문 패널">
      <header className="context-header">
        <div>
          <span>현재 페이지</span>
          <strong>03-2. 기준금리</strong>
        </div>
        <IconButton label="질문 패널 닫기" onClick={onClose}>
          <X size={19} />
        </IconButton>
      </header>
      <div className="context-scroll">
        <SelectedTextQuote onReturn={onReturn} />
        <section className="question-composer">
          <label htmlFor="question-input">이 문장에서 질문하기</label>
          <textarea
            id="question-input"
            data-testid="question-input"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="선택한 내용에서 이해되지 않는 부분을 질문하세요."
            rows={4}
          />
          <div className="composer-footer">
            <button
              type="button"
              className="example-question"
              onClick={() => setQuestion(exampleQuestion)}
            >
              예시 질문 사용
            </button>
            <button
              type="button"
              className="submit-question"
              onClick={onSubmit}
              disabled={!question.trim()}
            >
              예시 답변 보기
              <ArrowRight size={15} />
            </button>
          </div>
        </section>
        {phase === "answer" && (
          <>
            <div className="user-question">
              <span>내 질문</span>
              <p>{question}</p>
            </div>
            <AIExplanation />
            <AnswerActionBar onAddToBook={onAddToBook} />
          </>
        )}
      </div>
    </aside>
  );
}

export function InlineProposal({
  editing,
  text,
  setText,
  onApply,
  onEdit,
  onCancel,
}) {
  return (
    <section className="inline-proposal" data-testid="inline-proposal">
      <div className="proposal-location">
        <ArrowDown size={14} />
        이 단락 다음에 추가
      </div>
      <div className="proposal-heading">
        <span>추가할 설명 미리보기</span>
        <span className="pending-label">적용 전</span>
      </div>
      {editing ? (
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-label="추가할 설명 직접 수정"
          autoFocus
        />
      ) : (
        <p>{text}</p>
      )}
      <div className="proposal-actions">
        <button type="button" className="apply" onClick={onApply}>
          <Check size={15} />
          적용
        </button>
        <button type="button" onClick={onEdit}>
          <PenLine size={15} />
          직접 수정
        </button>
        <button type="button" onClick={onCancel}>
          취소
        </button>
      </div>
    </section>
  );
}

export function SourceReference() {
  return (
    <li className="source-reference">
      <span>1</span>
      <div>
        <strong>한국은행 「통화정책 운영체계」</strong>
        <p>기준금리의 결정과 파급 경로 · 2025</p>
      </div>
      <ExternalLink size={14} aria-hidden="true" />
    </li>
  );
}

export function PageNavigation({ previous, next, onNavigate }) {
  return (
    <nav className="page-navigation" aria-label="이전 및 다음 페이지">
      <button
        type="button"
        disabled={!previous}
        onClick={(event) => previous && onNavigate(previous.id, event)}
      >
        <ArrowLeft size={18} />
        <span>
          <small>이전 페이지</small>
          <strong>{previous ? `${previous.id}. ${previous.title}` : "없음"}</strong>
        </span>
      </button>
      <button
        type="button"
        disabled={!next}
        onClick={(event) => next && onNavigate(next.id, event)}
      >
        <span>
          <small>다음 페이지</small>
          <strong>{next ? `${next.id}. ${next.title}` : "없음"}</strong>
        </span>
        <ArrowRight size={18} />
      </button>
    </nav>
  );
}

export function RevisionIndicator({ notice }) {
  if (!notice) return null;
  return (
    <div className="revision-indicator" role="status">
      <CheckCircle2 size={17} />
      {notice.message}
      <span>{notice.detail}</span>
    </div>
  );
}

const primaryPageOutline = [
  { id: "definition-title", label: "기준금리란 무엇인가" },
  { id: "decision-title", label: "기준금리는 어떻게 결정될까" },
  { id: "transmission-title", label: "기준금리 변화가 전달되는 길" },
];

function PageOutline({ items }) {
  return (
    <nav className="page-outline" aria-label="이 페이지의 목차">
      <div className="page-outline-heading">
        <List size={16} />
        <strong>목차</strong>
      </div>
      <ol>
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`}>{item.label}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function SlashMenu({ onAdd, onClose }) {
  return (
    <div className="slash-menu" role="menu">
      <div className="slash-menu-title">
        <span>블록 추가</span>
        <IconButton label="블록 메뉴 닫기" onClick={onClose}>
          <X size={15} />
        </IconButton>
      </div>
      <div className="slash-grid">
        {slashItems.map(([type, Icon, label]) => (
          <button
            key={type}
            type="button"
            role="menuitem"
            onClick={() => onAdd(type, label)}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function LearningPage({
  page,
  mode,
  selected,
  toolbarVisible,
  onSelectSource,
  onAskQuestion,
  onMouseUpSource,
  anchored,
  onReopenThread,
  proposal,
  proposalEditing,
  proposalText,
  setProposalText,
  onApplyProposal,
  onEditProposal,
  onCancelProposal,
  applied,
  blocks,
  setBlocks,
  onNavigate,
}) {
  const sourceRef = useRef(null);
  const [openBlockMenu, setOpenBlockMenu] = useState(null);
  const [slashOpen, setSlashOpen] = useState(false);
  const [draggedBlockId, setDraggedBlockId] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);

  const pageIndex = allPages.findIndex((item) => item.id === page.id);
  const previous = allPages[pageIndex - 1] || null;
  const next = allPages[pageIndex + 1] || null;

  const updateBlock = (id, text) => {
    setBlocks((current) =>
      current.map((block) => (block.id === id ? { ...block, text } : block)),
    );
  };

  const moveBlock = (id, direction) => {
    setBlocks((current) => {
      const index = current.findIndex((block) => block.id === id);
      const target = direction === "up" ? index - 1 : index + 1;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const nextBlocks = [...current];
      [nextBlocks[index], nextBlocks[target]] = [
        nextBlocks[target],
        nextBlocks[index],
      ];
      return nextBlocks;
    });
  };

  const reorderBlock = (sourceId, targetId, position) => {
    if (!sourceId || sourceId === targetId) return;
    setBlocks((current) => {
      const sourceIndex = current.findIndex((block) => block.id === sourceId);
      if (sourceIndex < 0) return current;
      const nextBlocks = [...current];
      const [moved] = nextBlocks.splice(sourceIndex, 1);
      const targetIndex = nextBlocks.findIndex((block) => block.id === targetId);
      if (targetIndex < 0) return current;
      const insertionIndex = position === "after" ? targetIndex + 1 : targetIndex;
      nextBlocks.splice(insertionIndex, 0, moved);
      return nextBlocks;
    });
  };

  const handleMenuAction = (id, action) => {
    if (action === "up" || action === "down") {
      moveBlock(id, action);
    } else if (action === "duplicate") {
      setBlocks((current) => {
        const index = current.findIndex((block) => block.id === id);
        const copyBlock = {
          ...current[index],
          id: `${current[index].id}-copy-${Date.now()}`,
        };
        return [
          ...current.slice(0, index + 1),
          copyBlock,
          ...current.slice(index + 1),
        ];
      });
    } else if (action === "transform") {
      setBlocks((current) =>
        current.map((block) =>
          block.id === id
            ? {
                ...block,
                type: block.type === "paragraph" ? "callout" : "paragraph",
              }
            : block,
        ),
      );
    } else if (action === "delete") {
      setBlocks((current) => current.filter((block) => block.id !== id));
    }
    setOpenBlockMenu(null);
  };

  const addBlock = (type, label) => {
    setBlocks((current) => [
      ...current,
      {
        id: `${type}-${Date.now()}`,
        type,
        text:
          type === "quiz"
            ? "새로운 확인 문제를 입력하세요."
            : `${label} 내용을 입력하세요.`,
      },
    ]);
    setSlashOpen(false);
  };

  const isPrimaryPage = page.id === "03-2";

  if (!isPrimaryPage) {
    return (
      <article className="learning-page simple-page">
        <div className="chapter-label">
          {page.chapterId}장 · {page.chapterTitle}
        </div>
        <h1>{page.id}. {page.title}</h1>
        <p className="learning-objective">
          <Lightbulb size={17} />
          이 페이지의 핵심 개념을 뉴스 속 사례와 연결해 이해한다.
        </p>
        <h2>{page.title}의 핵심</h2>
        <p>
          이 페이지는 학습서 안에서 실제로 이동할 수 있는 샘플 페이지입니다.
          핵심 질문과 본문 반영 상태는 다른 페이지를 다녀와도 그대로 유지됩니다.
        </p>
        <p>
          개념을 하나씩 읽고 이전·다음 페이지를 오가며 장 전체의 흐름을 확인해
          보세요. 현재 프로토타입에서는 기준금리 페이지에 문장 단위 AI 상호작용이
          구현되어 있습니다.
        </p>
        <PageNavigation
          previous={previous}
          next={next}
          onNavigate={onNavigate}
        />
      </article>
    );
  }

  return (
    <article className={`learning-page ${mode === "edit" ? "editing" : ""}`}>
      <header className="page-header">
        <div className="chapter-label">03장 · 금리</div>
        <div className="title-row">
          <h1>03-2. 기준금리</h1>
          <span className="page-meta">
            <Clock3 size={14} />
            약 8분
          </span>
        </div>
        <p className="learning-objective">
          <Lightbulb size={17} />
          <span>
            <strong>학습 목표</strong>
            기준금리의 의미와 결정 과정을 이해하고, 시장 금리에 미치는 영향을
            설명할 수 있다.
          </span>
        </p>
        <PageOutline items={primaryPageOutline} />
      </header>

      <section className="book-section" aria-labelledby="definition-title">
        <h2 id="definition-title">기준금리란 무엇인가</h2>
        <div ref={sourceRef}>
          {blocks.map((block) => {
            const isSource = block.id === "definition";
            return (
              <div key={block.id}>
                <ContentBlock
                  block={block}
                  mode={mode}
                  isSource={isSource}
                  selected={selected && isSource}
                  toolbarVisible={toolbarVisible && isSource}
                  anchored={anchored && isSource}
                  onSelectSource={onSelectSource}
                  onAskQuestion={onAskQuestion}
                  onMouseUpSource={onMouseUpSource}
                  onReopenThread={onReopenThread}
                  menuOpen={openBlockMenu === block.id}
                  onMenuToggle={() =>
                    setOpenBlockMenu((current) =>
                      current === block.id ? null : block.id,
                    )
                  }
                  onMenuAction={(action) => handleMenuAction(block.id, action)}
                  onUpdate={(text) => updateBlock(block.id, text)}
                  dragging={draggedBlockId === block.id}
                  dropPosition={
                    dropTarget?.id === block.id ? dropTarget.position : null
                  }
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", block.id);
                    setDraggedBlockId(block.id);
                    setOpenBlockMenu(null);
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (!draggedBlockId || draggedBlockId === block.id) return;
                    const bounds = event.currentTarget.getBoundingClientRect();
                    const position =
                      event.clientY < bounds.top + bounds.height / 2
                        ? "before"
                        : "after";
                    setDropTarget({ id: block.id, position });
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    const sourceId =
                      event.dataTransfer.getData("text/plain") || draggedBlockId;
                    reorderBlock(
                      sourceId,
                      block.id,
                      dropTarget?.position || "before",
                    );
                    setDraggedBlockId(null);
                    setDropTarget(null);
                  }}
                  onDragEnd={() => {
                    setDraggedBlockId(null);
                    setDropTarget(null);
                  }}
                />
                {isSource && proposal && (
                  <InlineProposal
                    editing={proposalEditing}
                    text={proposalText}
                    setText={setProposalText}
                    onApply={onApplyProposal}
                    onEdit={onEditProposal}
                    onCancel={onCancelProposal}
                  />
                )}
                {isSource && applied && (
                  <aside className="integrated-explanation">
                    <strong>조금 더 알아보기</strong>
                    <p
                      contentEditable={mode === "edit"}
                      suppressContentEditableWarning
                      onBlur={(event) =>
                        setProposalText(event.currentTarget.textContent || "")
                      }
                    >
                      {proposalText}
                    </p>
                  </aside>
                )}
              </div>
            );
          })}
        </div>
        {mode === "edit" && (
          <div className="add-block-wrap">
            <button
              type="button"
              className="add-block-button"
              onClick={() => setSlashOpen((value) => !value)}
              aria-expanded={slashOpen}
            >
              <Plus size={16} />
              블록 추가
              <span>/</span>
            </button>
            {slashOpen && (
              <SlashMenu
                onAdd={addBlock}
                onClose={() => setSlashOpen(false)}
              />
            )}
          </div>
        )}
      </section>

      <aside className="example-block">
        <div className="block-kicker">
          <Lightbulb size={16} />
          예시
        </div>
        <p>
          한국은행이 기준금리를 올리면 시중은행이 자금을 마련하는 비용도 대체로
          높아진다. 이후 대출금리가 오르면 가계는 큰 소비를 미루고, 기업은 새로운
          투자를 더 신중하게 검토할 수 있다.
        </p>
      </aside>

      <section className="book-section">
        <h2 id="decision-title">기준금리는 어떻게 결정될까</h2>
        <p>
          한국은행 금융통화위원회는 물가, 성장, 고용, 금융 안정과 같은 여러
          지표를 함께 살핀다. 한 지표만 보고 기계적으로 결정하는 것이 아니라,
          현재의 경기 상황과 앞으로의 위험을 비교해 기준금리를 정한다.
        </p>
        <aside className="callout">
          <Quote size={18} />
          <div>
            <strong>핵심 포인트</strong>
            <p>
              기준금리는 경제를 즉시 움직이는 스위치가 아니라, 여러 금융기관과
              시장을 거쳐 서서히 영향을 전달하는 출발점에 가깝다.
            </p>
          </div>
        </aside>
      </section>

      <section className="book-section">
        <h2 id="transmission-title">기준금리 변화가 전달되는 길</h2>
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead>
              <tr>
                <th scope="col">비교</th>
                <th scope="col">기준금리 인상</th>
                <th scope="col">기준금리 인하</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">대출</th>
                <td>이자 부담이 커질 수 있다</td>
                <td>자금 이용 부담이 줄 수 있다</td>
              </tr>
              <tr>
                <th scope="row">예금</th>
                <td>예금 이자가 높아질 수 있다</td>
                <td>예금 이자가 낮아질 수 있다</td>
              </tr>
              <tr>
                <th scope="row">소비·투자</th>
                <td>줄어드는 방향의 압력</td>
                <td>늘어나는 방향의 압력</td>
              </tr>
              <tr>
                <th scope="row">물가</th>
                <td>상승 압력을 낮추는 데 도움</td>
                <td>경기 회복과 함께 오를 수 있다</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="self-check">
        <div>
          <CheckCircle2 size={19} />
          <span>
            <strong>스스로 확인하기</strong>
            기준금리가 오를 때 가계의 소비가 줄어들 수 있는 이유는 무엇일까?
          </span>
        </div>
        <details>
          <summary>정답 확인</summary>
          <p>
            대출 이자 부담이 커지고 저축의 매력이 높아지면서 지금 소비하는 것보다
            지출을 미루려는 사람이 늘 수 있기 때문이다.
          </p>
        </details>
      </section>

      <section className="sources-section" id="page-sources">
        <h2>이 페이지의 출처</h2>
        <ul>
          <SourceReference />
          <li className="source-reference">
            <span>2</span>
            <div>
              <strong>한국은행 경제교육 「금리와 생활경제」</strong>
              <p>청소년을 위한 경제 개념 자료 · 2024</p>
            </div>
            <ExternalLink size={14} aria-hidden="true" />
          </li>
        </ul>
      </section>

      <PageNavigation
        previous={previous}
        next={next}
        onNavigate={onNavigate}
      />
    </article>
  );
}

function economicsToc(documents, query = "") {
  const normalized = query.trim().toLowerCase();
  const entries = documents
    .map((document) => {
      const match = /^(\d{2})(?:-(\d+))?\.\s*(.+)$/u.exec(document.title);
      return match
        ? { document, chapterId: match[1], pageId: match[2], label: match[3] }
        : null;
    })
    .filter(Boolean)
    .filter((entry) =>
      !normalized || `${entry.document.title} ${entry.document.searchText ?? ""}`
        .toLowerCase()
        .includes(normalized),
    );
  return entries
    .filter((entry) => !entry.pageId)
    .map((entry) => ({
      id: entry.chapterId,
      title: entry.label,
      pages: entries
        .filter((page) => page.chapterId === entry.chapterId && page.pageId)
        .map((page) => [`${page.chapterId}-${page.pageId}`, page.label]),
    }));
}

function WikiAssistantMarkdown({ content }) {
  if (!content) return <p>응답을 기다리고 있습니다…</p>;
  const inline = (value) => String(value).split(/(\*\*[^*]+\*\*|`[^`]+`)/gu).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={index}>{part.slice(1, -1)}</code>;
    return part;
  });
  return (
    <div className="assistant-markdown">
      {assistantMarkdownBlocks(content).map((block, index) => {
        if (block.type === "code") return <pre key={index}><code>{block.content}</code></pre>;
        if (block.type === "heading") return <h3 key={index}>{inline(block.content)}</h3>;
        if (block.type === "ordered-list" || block.type === "unordered-list") {
          const ListTag = block.type === "ordered-list" ? "ol" : "ul";
          return <ListTag key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}>{inline(item)}</li>)}</ListTag>;
        }
        return <p key={index}>{inline(block.content)}</p>;
      })}
    </div>
  );
}

export function WikiQuestionPanel({
  document,
  selection,
  question,
  onQuestionChange,
  preview,
  status,
  answer,
  onPreview,
  onSend,
  onCancel,
  onClose,
}) {
  return (
    <aside className="context-panel wiki-question-panel" aria-label="선택 문장 질문 패널">
      <header className="context-header">
        <div><span>현재 페이지</span><strong>{document.title}</strong></div>
        <IconButton label="질문 패널 닫기" onClick={onClose}><X size={19} /></IconButton>
      </header>
      <div className="context-scroll">
        <section className="selected-quote">
          <div className="panel-label">선택한 원문</div>
          <blockquote>{selection.text}</blockquote>
        </section>
        <section className="question-composer">
          <label htmlFor="wiki-question-input">이 문장에서 질문하기</label>
          <textarea
            id="wiki-question-input"
            value={question}
            onChange={(event) => onQuestionChange(event.target.value)}
            placeholder="선택한 내용에서 이해되지 않는 부분을 질문하세요."
            rows={4}
          />
          {preview ? (
            <details className="wiki-context-preview" open>
              <summary>AI Provider로 전송할 문맥</summary>
              <dl>
                <div><dt>페이지</dt><dd>{preview.manifest.page}</dd></div>
                <div><dt>선택 문장</dt><dd>{selection.text.length.toLocaleString()}자</dd></div>
                <div><dt>전체 전송량</dt><dd>{preview.byteCount.toLocaleString()} bytes</dd></div>
              </dl>
            </details>
          ) : null}
          <div className="composer-footer">
            {status === "streaming" ? (
              <button type="button" className="submit-question" onClick={onCancel}>응답 취소</button>
            ) : preview ? (
              <button type="button" className="submit-question" onClick={onSend} disabled={!question.trim()}>
                질문 보내기 <Send size={15} />
              </button>
            ) : (
              <button type="button" className="submit-question" onClick={onPreview} disabled={!question.trim()}>
                전송 문맥 확인 <ArrowRight size={15} />
              </button>
            )}
          </div>
        </section>
        {status === "preparing" ? <p role="status"><LoaderCircle className="spin" size={16} /> 문맥을 확인하고 있습니다…</p> : null}
        {status === "error" ? <p role="alert">{answer}</p> : null}
        {status === "streaming" || status === "completed" ? (
          <section className="ai-explanation" aria-live="polite">
            <div className="answer-heading"><BookOpen size={16} /><strong>AI 설명</strong></div>
            <WikiAssistantMarkdown content={answer} />
          </section>
        ) : null}
      </div>
    </aside>
  );
}

function PersistedEconomicsPage({ document, documents, onNavigate, selection, onSelectText, onAsk }) {
  const ordered = documents
    .filter((candidate) => /^\d{2}(?:-\d+)?\./u.test(candidate.title))
    .sort((left, right) => left.title.localeCompare(right.title, "ko", { numeric: true }));
  const index = ordered.findIndex((candidate) => candidate.id === document.id);
  const outline = document.blocks
    .filter((block) => block.type === "heading")
    .map((block) => ({ id: block.id, label: block.content.replace(/^#+\s*/u, "") }));

  return (
    <article className="learning-page economics-learning-page">
      <header className="page-header">
        <div className="chapter-label">읽기 전용 위키형 학습서</div>
        <div className="title-row"><h1>{document.title}</h1></div>
        {outline.length ? (
          <details className="page-outline economics-page-outline" open>
            <summary><List size={16} /> 이 페이지의 목차</summary>
            <ol>{outline.map((item) => <li key={item.id}><a href={`#${item.id}`}>{item.label}</a></li>)}</ol>
          </details>
        ) : null}
      </header>
      {document.blocks.map((block) => {
        if (block.type === "heading") {
          return <section className="book-section" key={block.id}><h2 id={block.id}>{block.content.replace(/^#+\s*/u, "")}</h2></section>;
        }
        if (block.type === "code") return <pre key={block.id}><code>{block.content}</code></pre>;
        if (block.type === "table") {
          const rows = block.content.split("\n").filter(Boolean).map((row) => row.split("\t"));
          return (
            <div className="comparison-table-wrap" key={block.id}>
              <table className="comparison-table"><tbody>{rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => rowIndex === 0 ? <th key={cellIndex}>{cell}</th> : <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table>
            </div>
          );
        }
        if (block.type === "source") return <p className="source-reference" key={block.id}>{block.content}</p>;
        return (
          <div className={`persisted-reading-block ${selection?.blockId === block.id ? "selected" : ""}`} key={block.id}>
            {selection?.blockId === block.id ? (
              <InlineSelectionToolbar onAsk={onAsk} onAction={onAsk} readOnly />
            ) : null}
            <p
              className="content-block reading-block"
              onMouseUp={(event) => onSelectText(block, event)}
            >
              {block.content}
            </p>
          </div>
        );
      })}
      <PageNavigation
        previous={ordered[index - 1] ? { id: ordered[index - 1].id, title: ordered[index - 1].title } : null}
        next={ordered[index + 1] ? { id: ordered[index + 1].id, title: ordered[index + 1].title } : null}
        onNavigate={onNavigate}
      />
    </article>
  );
}

function PersistedEconomicsWiki({
  document,
  documents,
  bookTitle,
  onSelectDocument,
  onHome,
}) {
  const [query, setQuery] = useState("");
  const [tocCollapsed, setTocCollapsed] = useState(false);
  const [expandedChapters, setExpandedChapters] = useState({});
  const [showMore, setShowMore] = useState(false);
  const [selection, setSelection] = useState(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [preview, setPreview] = useState(null);
  const [assistantStatus, setAssistantStatus] = useState("idle");
  const [answer, setAnswer] = useState("");
  const requestIdRef = useRef(null);
  const toc = economicsToc(documents, query);
  const displayId = /^(\d{2}(?:-\d+)?)\./u.exec(document?.title ?? "")?.[1] ?? "";
  useEffect(() => {
    setExpandedChapters((current) => ({
      ...Object.fromEntries(toc.map((chapter) => [chapter.id, true])),
      ...current,
    }));
  }, [documents.length]);

  useEffect(() => {
    const offChunk = assistantService.onChunk((event) => {
      if (event.requestId === requestIdRef.current) setAnswer((current) => current + event.text);
    });
    const offEnd = assistantService.onEnd((event) => {
      if (event.requestId !== requestIdRef.current) return;
      requestIdRef.current = null;
      setAssistantStatus(event.outcome === "completed" ? "completed" : event.outcome === "cancelled" ? "idle" : "error");
      if (event.outcome === "failed") setAnswer((current) => current || "AI 응답을 생성하지 못했습니다. 제공자 설정과 연결 상태를 확인해 주세요.");
    });
    return () => { offChunk(); offEnd(); };
  }, []);

  useEffect(() => {
    setSelection(null);
    setPanelOpen(false);
    setPreview(null);
    setAnswer("");
    setAssistantStatus("idle");
  }, [document?.id]);

  const selectText = (block, event) => {
    const range = window.getSelection();
    const text = range?.toString().trim() ?? "";
    if (!text || text.length > 8_192 || !event.currentTarget.contains(range?.anchorNode)) {
      setSelection(null);
      return;
    }
    setSelection({ blockId: block.id, text });
    setPreview(null);
  };

  const openQuestion = () => {
    if (!selection) {
      window.alert("본문에서 궁금한 문장을 먼저 드래그해 선택해 주세요.");
      return;
    }
    setPanelOpen(true);
    window.setTimeout(() => globalThis.document.getElementById("wiki-question-input")?.focus(), 0);
  };

  const previewQuestion = async () => {
    if (!selection || !question.trim()) return;
    setAssistantStatus("preparing");
    setAnswer("");
    try {
      setPreview(await assistantService.previewWiki({
        documentId: document.id,
        blockId: selection.blockId,
        selectedText: selection.text,
        question: question.trim(),
      }));
      setAssistantStatus("idle");
    } catch (error) {
      setAssistantStatus("error");
      setAnswer(error instanceof Error ? error.message : "전송 문맥을 확인하지 못했습니다.");
    }
  };

  const sendQuestion = async () => {
    if (!preview) return;
    const requestId = crypto.randomUUID();
    requestIdRef.current = requestId;
    setAssistantStatus("streaming");
    setAnswer("");
    try {
      await assistantService.start(preview.previewToken, requestId);
    } catch (error) {
      requestIdRef.current = null;
      setAssistantStatus("error");
      setAnswer(error instanceof Error ? error.message : "질문을 보내지 못했습니다.");
    }
  };

  const cancelQuestion = async () => {
    if (!requestIdRef.current) return;
    await assistantService.cancel(requestIdRef.current);
  };

  const navigate = (targetId) => {
    const target = documents.find((candidate) =>
      candidate.id === targetId || candidate.title.startsWith(`${targetId}.`),
    );
    if (target) void onSelectDocument(target.id);
  };

  const more = (action) => {
    if (action === "print") return window.print();
    if (action === "export") {
      const text = `${document.title}\n\n${document.blocks.map((block) => block.content).join("\n\n")}`;
      const link = globalThis.document.createElement("a");
      link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
      link.download = `${document.title.replaceAll(/[\\/:*?"<>|]/gu, "-")}.txt`;
      link.click();
      URL.revokeObjectURL(link.href);
      return undefined;
    }
    window.alert(`${bookTitle} · 읽기 전용 · ${documents.length}개 문서`);
    return undefined;
  };

  return (
    <div className={`app-shell ${tocCollapsed ? "toc-collapsed" : ""} ${panelOpen ? "panel-open" : ""}`}>
      <AppHeader
        onHome={onHome}
        bookTitle={bookTitle}
        query={query}
        onQueryChange={setQuery}
        onOpenQuestions={openQuestion}
        onOpenSources={() => globalThis.document.querySelector(".source-reference")?.scrollIntoView({ behavior: "smooth" })}
        onOpenHistory={() => window.alert("읽기 전용 학습서는 수정 기록이 없습니다.")}
        showMore={showMore}
        setShowMore={setShowMore}
        onMoreAction={more}
      />
      <div className="workspace">
        <BookTableOfContents
          expandedChapters={expandedChapters}
          setExpandedChapters={setExpandedChapters}
          currentPageId={displayId}
          onNavigate={navigate}
          collapsed={tocCollapsed}
          onToggleCollapsed={() => setTocCollapsed((value) => !value)}
          chaptersData={toc}
          bookTitle={bookTitle}
        />
        <main className="reading-canvas">
          {document ? (
            <PersistedEconomicsPage
              document={document}
              documents={documents}
              onNavigate={navigate}
              selection={selection}
              onSelectText={selectText}
              onAsk={openQuestion}
            />
          ) : <p>표시할 학습 문서가 없습니다.</p>}
        </main>
        {panelOpen && selection ? (
          <WikiQuestionPanel
            document={document}
            selection={selection}
            question={question}
            onQuestionChange={(value) => { setQuestion(value); setPreview(null); }}
            preview={preview}
            status={assistantStatus}
            answer={answer}
            onPreview={previewQuestion}
            onSend={sendQuestion}
            onCancel={cancelQuestion}
            onClose={() => setPanelOpen(false)}
          />
        ) : null}
      </div>
    </div>
  );
}

function LegacyPrototypeApp({ onHome = () => {} }) {
  const initialState = useMemo(
    () => new URLSearchParams(window.location.search).get("state") || "default",
    [],
  );
  const initialThreadState = ["answer", "proposal", "approved"].includes(
    initialState,
  );
  const [currentPageId, setCurrentPageId] = useState("03-2");
  const [tocCollapsed, setTocCollapsed] = useState(
    () => new URLSearchParams(window.location.search).get("toc") === "collapsed",
  );
  const [expandedChapters, setExpandedChapters] = useState({
    "01": true,
    "02": true,
    "03": true,
    "04": true,
  });
  const [selected, setSelected] = useState(
    initialState === "selected" || initialThreadState,
  );
  const [panelOpen, setPanelOpen] = useState(initialThreadState);
  const [question, setQuestion] = useState(
    initialThreadState ? exampleQuestion : "",
  );
  const [phase, setPhase] = useState(
    initialThreadState ? "answer" : "compose",
  );
  const [threadCreated, setThreadCreated] = useState(initialThreadState);
  const [proposal, setProposal] = useState(initialState === "proposal");
  const [proposalEditing, setProposalEditing] = useState(false);
  const [proposalText, setProposalText] = useState(proposedExplanation);
  const [applied, setApplied] = useState(initialState === "approved");
  const [revisionNotice, setRevisionNotice] = useState(null);
  const [showMore, setShowMore] = useState(false);
  const [blocks, setBlocks] = useState([
    {
      id: "definition",
      type: "paragraph",
      text: `뉴스에서 “기준금리를 올렸다”는 표현을 자주 볼 수 있다. ${selectedSource} 한국에서는 한국은행 금융통화위원회가 기준금리를 정하며, 이 금리는 여러 시장 금리의 출발점 역할을 한다.`,
    },
    {
      id: "transmission",
      type: "paragraph",
      text: "한국은행이 개인에게 직접 대출금리를 명령하는 것은 아니다. 하지만 기준금리가 바뀌면 금융기관이 돈을 빌리고 맡기는 조건이 달라지고, 그 영향이 예금금리와 대출금리, 채권금리로 차례로 퍼진다.",
    },
  ]);

  const page = useMemo(
    () => allPages.find((item) => item.id === currentPageId) || allPages[0],
    [currentPageId],
  );

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (panelOpen) {
          setPanelOpen(false);
          setSelected(false);
          window.setTimeout(
            () => document.getElementById("source-paragraph")?.focus(),
            0,
          );
        } else {
          setSelected(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [panelOpen]);

  useEffect(() => {
    if (!revisionNotice) return undefined;
    const timer = window.setTimeout(() => setRevisionNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [revisionNotice]);

  const navigate = (id) => {
    setCurrentPageId(id);
    setPanelOpen(false);
    setSelected(false);
    setProposal(false);
    setProposalEditing(false);
    window.setTimeout(() => {
      document.querySelector(".reading-canvas")?.scrollTo({ top: 0 });
    }, 0);
  };

  const selectSource = () => {
    if (currentPageId !== "03-2") setCurrentPageId("03-2");
    setSelected(true);
  };

  const handleTextMouseUp = () => {
    const text = window.getSelection()?.toString().trim() || "";
    if (text && selectedSource.includes(text)) setSelected(true);
  };

  const openQuestion = () => {
    setSelected(true);
    setPanelOpen(true);
    window.setTimeout(
      () => document.getElementById("question-input")?.focus(),
      0,
    );
  };

  const submitQuestion = () => {
    if (!question.trim()) return;
    // The legacy wiki keeps a static reference answer for visual review. It must
    // not imitate a live provider request or synthetic runtime delay.
    setThreadCreated(true);
    setPhase("answer");
  };

  const reopenThread = () => {
    setSelected(true);
    setPanelOpen(true);
    setPhase("answer");
    if (!question) setQuestion(exampleQuestion);
  };

  const returnToSource = () => {
    document.getElementById("source-paragraph")?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    document.getElementById("source-paragraph")?.focus({ preventScroll: true });
  };

  const openPanelAction = (kind) => {
    if (currentPageId !== "03-2") setCurrentPageId("03-2");
    if (kind === "question") {
      if (threadCreated) {
        reopenThread();
      } else {
        selectSource();
        openQuestion();
      }
    } else if (kind === "source") {
      setPanelOpen(false);
      window.setTimeout(
        () =>
          document
            .getElementById("page-sources")
            ?.scrollIntoView({ behavior: "smooth", block: "start" }),
        0,
      );
    } else if (kind === "history") {
      setRevisionNotice(
        applied
          ? {
              message: "이 세션에서 본문 설명을 추가했습니다.",
              detail: "가장 최근 수정 기록",
            }
          : {
              message: "아직 수정 기록이 없습니다.",
              detail: "본문 변경을 적용하면 여기에 표시됩니다.",
            },
      );
    }
  };

  return (
    <div
      className={`app-shell ${panelOpen ? "panel-open" : ""} ${tocCollapsed ? "toc-collapsed" : ""}`}
    >
      <AppHeader
        onHome={onHome}
        onOpenQuestions={() => openPanelAction("question")}
        onOpenSources={() => openPanelAction("source")}
        onOpenHistory={() => openPanelAction("history")}
        showMore={showMore}
        setShowMore={setShowMore}
        onMoreAction={(action) => {
          setShowMore(false);
          if (action === "print") {
            window.print();
            return;
          }
          if (action === "export") {
            const blob = new Blob([document.querySelector(".learning-page")?.innerText ?? ""], {
              type: "text/plain;charset=utf-8",
            });
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = "03-2-기준금리.txt";
            link.click();
            URL.revokeObjectURL(link.href);
            return;
          }
          window.alert("위키형 학습서 · 읽기 전용 · 로컬 저장 콘텐츠");
        }}
      />
      <div className="workspace">
        <BookTableOfContents
          expandedChapters={expandedChapters}
          setExpandedChapters={setExpandedChapters}
          currentPageId={currentPageId}
          onNavigate={navigate}
          collapsed={tocCollapsed}
          onToggleCollapsed={() => setTocCollapsed((value) => !value)}
        />
        <main className="reading-canvas">
          <LearningPage
            page={page}
            mode="read"
            selected={selected}
            toolbarVisible={selected && phase === "compose"}
            onSelectSource={selectSource}
            onAskQuestion={openQuestion}
            onMouseUpSource={handleTextMouseUp}
            anchored={threadCreated}
            onReopenThread={reopenThread}
            proposal={proposal}
            proposalEditing={proposalEditing}
            proposalText={proposalText}
            setProposalText={setProposalText}
            onApplyProposal={() => {
              setApplied(true);
              setProposal(false);
              setProposalEditing(false);
              setRevisionNotice({
                message: "설명이 학습서에 반영되었습니다.",
                detail: "수정 기록에 저장됨",
              });
            }}
            onEditProposal={() => setProposalEditing(true)}
            onCancelProposal={() => {
              setProposal(false);
              setProposalEditing(false);
            }}
            applied={applied}
            blocks={blocks}
            setBlocks={setBlocks}
            onNavigate={navigate}
          />
        </main>
        {panelOpen && (
          <ContextPanel
            question={question}
            setQuestion={setQuestion}
            phase={phase}
            onSubmit={submitQuestion}
            onClose={() => {
              setPanelOpen(false);
              setSelected(false);
            }}
            onReturn={returnToSource}
            onAddToBook={() => {
              setProposal(true);
              setProposalEditing(false);
              setPanelOpen(false);
              setSelected(false);
              window.setTimeout(
                () =>
                  document
                    .querySelector("[data-testid='inline-proposal']")
                    ?.scrollIntoView({ behavior: "smooth", block: "center" }),
                0,
              );
            }}
          />
        )}
      </div>
      <RevisionIndicator notice={revisionNotice} />
    </div>
  );
}

export function App(props) {
  return props.document
    ? <PersistedEconomicsWiki {...props} />
    : <LegacyPrototypeApp {...props} />;
}
