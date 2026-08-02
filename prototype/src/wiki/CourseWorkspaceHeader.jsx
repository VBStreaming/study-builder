import { ArrowLeft, BookOpen, Link2, MessageCircleQuestion, Search } from "lucide-react";
import { useEffect, useRef } from "react";
import { ReadEditControl } from "../App.jsx";

function WorkspaceModeControl({ mode, onChange }) {
  return (
    <div className="mode-control course-workspace-mode" role="tablist" aria-label="작업공간 모드">
      <button
        type="button"
        role="tab"
        className={mode === "wiki" ? "active" : ""}
        aria-selected={mode === "wiki"}
        onClick={(event) => onChange("wiki", event)}
      >
        위키
      </button>
      <button
        type="button"
        role="tab"
        className={mode === "practice" ? "active" : ""}
        aria-selected={mode === "practice"}
        onClick={(event) => onChange("practice", event)}
      >
        학습
      </button>
    </div>
  );
}

export function CourseWorkspaceHeader({
  className = "",
  bookTitle,
  mode,
  onModeChange,
  showModeControl = true,
  query,
  onQueryChange,
  searchPlaceholder = "책에서 검색",
  searchLabel = "책에서 검색",
  searchDisabled = false,
  documentMode = null,
  onDocumentModeChange,
  sourceCount = 0,
  onOpenSources,
  onOpenQuestions,
  onHome,
  children,
  overlay = null,
}) {
  const searchRef = useRef(null);

  useEffect(() => {
    if (searchDisabled) return undefined;
    const focusSearch = (event) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k" &&
        searchRef.current?.offsetParent !== null
      ) {
        event.preventDefault();
        searchRef.current.focus();
      }
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, [searchDisabled]);

  return (
    <header className={`app-header course-workspace-header ${className}`.trim()}>
      <div className="header-book">
        <button
          className="icon-button"
          aria-label="홈으로"
          title="홈으로"
          type="button"
          onClick={onHome}
        >
          <ArrowLeft size={18} />
        </button>
        <BookOpen className="book-mark" size={20} aria-hidden="true" />
        <span className="header-title">{bookTitle ?? "학습서"}</span>
      </div>

      <label className="book-search">
        <Search size={16} aria-hidden="true" />
        <span className="sr-only">{searchLabel}</span>
        <input
          ref={searchRef}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchLabel}
          disabled={searchDisabled}
        />
        {!searchDisabled ? <kbd>⌘ K</kbd> : null}
      </label>

      <nav className="header-actions course-workspace-actions" aria-label="학습서 도구">
        {showModeControl ? <WorkspaceModeControl mode={mode} onChange={onModeChange} /> : null}
        {onOpenQuestions ? (
          <button type="button" onClick={onOpenQuestions}>
            <MessageCircleQuestion size={16} aria-hidden="true" />
            <span>질문</span>
          </button>
        ) : null}
        {onOpenSources ? (
          <button
            type="button"
            aria-label={
              sourceCount > 0
                ? `출처 ${sourceCount}개 열기`
                : "이 문서에 등록된 출처가 없습니다"
            }
            disabled={sourceCount === 0}
            onClick={onOpenSources}
          >
            <Link2 size={16} aria-hidden="true" />
            <span>출처</span>
            {sourceCount > 0 ? <small>{sourceCount}</small> : null}
          </button>
        ) : null}
        {documentMode && onDocumentModeChange ? (
          <ReadEditControl mode={documentMode} onChange={onDocumentModeChange} />
        ) : null}
        {children}
      </nav>
      {overlay}
    </header>
  );
}
