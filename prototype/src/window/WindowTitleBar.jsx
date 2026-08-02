import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FlaskConical,
  Home,
  Plus,
  Settings,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

const icons = {
  home: Home,
  wiki: BookOpen,
  practice: FlaskConical,
};

export function WindowTitleBar({
  tabs,
  activeId,
  canGoBack,
  canGoForward,
  onActivate,
  onClose,
  onGoBack,
  onGoForward,
  books = [],
  onOpenBook,
  onOpenSettings,
  onReorder,
}) {
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [query, setQuery] = useState("");
  const libraryRef = useRef(null);
  const tabRefs = useRef(new Map());
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;

  useEffect(() => {
    tabRefs.current.get(activeId)?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  }, [activeId, tabs.length]);

  useEffect(() => {
    if (!libraryOpen) return undefined;
    const close = (event) => {
      if (!libraryRef.current?.contains(event.target)) setLibraryOpen(false);
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [libraryOpen]);

  const normalizedQuery = query.trim().toLowerCase();
  const visibleBooks = normalizedQuery
    ? books.filter((book) => `${book.title} ${book.goal ?? ""}`.toLowerCase().includes(normalizedQuery))
    : books;

  const focusTabAt = (index) => {
    const tab = tabs[index];
    if (tab) tabRefs.current.get(tab.id)?.focus();
  };

  const requestClose = async (tabId, restoreFocus) => {
    const closed = await onClose(tabId);
    if (!closed || !restoreFocus) return;
    requestAnimationFrame(() => tabRefs.current.get(activeIdRef.current)?.focus());
  };

  const handleTabKeyDown = (event, index, tab) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusTabAt(index === 0 ? tabs.length - 1 : index - 1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      focusTabAt(index === tabs.length - 1 ? 0 : index + 1);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      focusTabAt(0);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      focusTabAt(tabs.length - 1);
      return;
    }
    if ((event.key === "Delete" || event.key === "Backspace") && tab.closable) {
      event.preventDefault();
      void requestClose(tab.id, true);
    }
  };

  return (
    <header className="window-titlebar" data-testid="window-titlebar">
      <div className="window-titlebar-leading" aria-hidden="true">
        <span className="preview-traffic-light preview-traffic-light-close" />
        <span className="preview-traffic-light preview-traffic-light-minimize" />
        <span className="preview-traffic-light preview-traffic-light-zoom" />
      </div>

      <nav className="window-history-actions" aria-label="화면 이동 기록">
        <button
          type="button"
          aria-label="이전 화면"
          disabled={!canGoBack}
          onClick={onGoBack}
        >
          <ArrowLeft size={16} />
        </button>
        <button
          type="button"
          aria-label="다음 화면"
          disabled={!canGoForward}
          onClick={onGoForward}
        >
          <ArrowRight size={16} />
        </button>
      </nav>

      <div className="window-tab-viewport">
        <div className="window-tab-list" role="tablist" aria-label="열린 화면">
          {tabs.map((tab, index) => {
            const Icon = icons[tab.kind] ?? BookOpen;
            const active = tab.id === activeId;
            return (
              <div
                className={`window-tab ${active ? "active" : ""}`}
                key={tab.id}
                role="presentation"
                draggable={tab.closable}
                onDragStart={(event) => {
                  if (!tab.closable) return;
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", tab.id);
                }}
                onDragOver={(event) => {
                  if (event.dataTransfer.types.includes("text/plain")) {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  onReorder(event.dataTransfer.getData("text/plain"), tab.id);
                }}
              >
                <button
                  ref={(node) => {
                    if (node) tabRefs.current.set(tab.id, node);
                    else tabRefs.current.delete(tab.id);
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  title={tab.title}
                  onClick={() => void onActivate(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index, tab)}
                >
                  <Icon size={14} aria-hidden="true" />
                  <span>{tab.title}</span>
                </button>
                {tab.closable ? (
                  <button
                    type="button"
                    className="window-tab-close"
                    aria-label={`${tab.title} 탭 닫기`}
                    title="탭 닫기"
                    onMouseDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation();
                      void requestClose(tab.id, true);
                    }}
                  >
                    <X size={13} />
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="window-library-picker" ref={libraryRef}>
        <button
          type="button"
          className="window-new-tab"
          aria-label="학습서 새 탭 열기"
          title="학습서 새 탭 열기"
          aria-expanded={libraryOpen}
          onClick={() => setLibraryOpen((open) => !open)}
        >
          <Plus size={17} />
        </button>
        {libraryOpen ? (
          <div className="window-library-menu" role="dialog" aria-label="학습서 선택">
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="학습서 검색"
              aria-label="학습서 검색"
            />
            <div role="listbox" aria-label="학습서 목록">
              {visibleBooks.map((book) => (
                <button
                  type="button"
                  role="option"
                  aria-selected="false"
                  key={book.id}
                  onClick={() => {
                    setLibraryOpen(false);
                    setQuery("");
                    onOpenBook(book);
                  }}
                >
                  <strong>{book.title}</strong>
                  <small>{book.kind === "practice" ? "실습형 학습서" : "위키형 학습서"}</small>
                </button>
              ))}
              {visibleBooks.length === 0 ? <p>일치하는 학습서가 없습니다.</p> : null}
            </div>
          </div>
        ) : null}
      </div>
      <button
        type="button"
        className="window-settings"
        aria-label="AI 제공자 설정"
        title="AI 제공자 설정"
        onClick={onOpenSettings}
      >
        <Settings size={16} />
      </button>
      <div
        className="window-titlebar-drag-tail"
        aria-hidden="true"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          onReorder(event.dataTransfer.getData("text/plain"), null);
        }}
      />
    </header>
  );
}
