import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Copy,
  ExternalLink,
  FilePlus2,
  FileUp,
  GripVertical,
  Lightbulb,
  Link2,
  List,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  ActionButton,
  BookIdentity,
  IconAction,
  SearchField,
  SegmentedControl,
} from "../ui/UiPrimitives.jsx";
import { parseMarkdownDocument } from "./markdown.js";
import {
  parseSourceContent,
  parseTableContent,
  serializeSource,
  serializeTable,
  WIKI_BLOCK_TYPES,
} from "./wiki-blocks.js";
import {
  codeDetails,
  CourseParagraph,
  headingDetails,
} from "./CourseContent.jsx";
import { practiceSteps } from "../practice/practiceData.js";
import { appService } from "../services/app-service.js";

const MAX_MARKDOWN_BYTES = 1024 * 1024;

function compareDocumentOrder(left, right) {
  const orderDifference = (left.order ?? 0) - (right.order ?? 0);
  return orderDifference !== 0
    ? orderDifference
    : left.title.localeCompare(right.title, "ko");
}

function courseChildren(documents, parentId) {
  const normalizedParentId = parentId ?? null;
  return documents
    .filter(
      (document) =>
        document.kind === "course" &&
        (document.parentId ?? null) === normalizedParentId,
    )
    .sort(compareDocumentOrder);
}

function orderedCourseDocuments(documents) {
  const ordered = [];
  const visit = (document) => {
    ordered.push(document);
    courseChildren(documents, document.id).forEach(visit);
  };
  courseChildren(documents, null).forEach(visit);
  return ordered;
}

function ancestorDocumentIds(documents, documentId) {
  if (!documentId) return [];
  const documentsById = new Map(
    documents.map((document) => [document.id, document]),
  );
  const ancestors = [];
  let current = documentsById.get(documentId);
  while (current?.parentId) {
    ancestors.push(current.parentId);
    current = documentsById.get(current.parentId);
  }
  return ancestors;
}

function documentMatchesQuery(document, normalizedQuery) {
  if (!normalizedQuery) return true;
  const haystack = `${document.title} ${document.searchText ?? ""}`.toLowerCase();
  return normalizedQuery
    .split(/\s+/u)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

function documentOutline(document) {
  return (
    document?.blocks
      .filter((block) => block.type === "heading")
      .map((block) => ({ block, details: headingDetails(block.content) }))
      .filter(({ details }) => details.level === 2)
      .map(({ block, details }) => ({ id: block.id, label: details.text })) ?? []
  );
}

function compactDocumentLabel(document, index) {
  const match = /(?:chapter\s*)?(\d{1,2})/iu.exec(document.title);
  return match?.[1]?.padStart(2, "0") ?? String(index + 1).padStart(2, "0");
}

function WikiReadEditControl({
  editMode,
  readOnly,
  onEditModeChange,
  onClone,
}) {
  return (
    <div className="spring-read-edit-control" role="tablist" aria-label="문서 상태">
      <button
        type="button"
        role="tab"
        className={!editMode ? "active" : ""}
        aria-selected={!editMode}
        onClick={() => onEditModeChange(false)}
      >
        읽기
      </button>
      <button
        type="button"
        role="tab"
        className={editMode ? "active" : ""}
        aria-selected={editMode}
        aria-label={readOnly ? "내 문서로 복사" : "편집"}
        title={readOnly ? "내 문서로 복사하여 편집" : "편집"}
        onClick={() => {
          if (readOnly) void onClone();
          else onEditModeChange(true);
        }}
      >
        편집
      </button>
    </div>
  );
}

function WikiHeader({
  editMode,
  query,
  onQueryChange,
  onEditModeChange,
  bookTitle,
  onHome,
  onOpenPractice,
  sourceCount,
  onOpenSources,
  readOnly,
  onClone,
  hasPractice,
}) {
  return (
    <header className="spring-wiki-header">
      <div className="spring-wiki-identity">
        <IconAction label="홈으로" onClick={onHome}>
          <ArrowLeft size={18} />
        </IconAction>
        <BookIdentity title={bookTitle ?? "위키"} compact />
      </div>
      <div className="spring-wiki-mode">
        {hasPractice ? (
          <SegmentedControl
            value="wiki"
            onChange={(value) => value === "practice" && onOpenPractice()}
            label="작업공간 모드"
            options={[
              { value: "wiki", label: "위키" },
              { value: "practice", label: "학습" },
            ]}
          />
        ) : null}
      </div>
      <SearchField
        value={query}
        onChange={onQueryChange}
        label="책에서 검색"
        placeholder="책에서 검색"
        shortcut="⌘ K"
      />
      <nav className="spring-wiki-actions" aria-label="학습서 도구">
        <button
          type="button"
          className="spring-wiki-tool-button"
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
        <WikiReadEditControl
          editMode={editMode}
          readOnly={readOnly}
          onEditModeChange={onEditModeChange}
          onClone={onClone}
        />
      </nav>
    </header>
  );
}

function WikiToc({
  documents,
  bookTitle,
  documentId,
  onSelect,
  onCreate,
  onImport,
  importMessage,
  query,
  collapsed,
  onToggleCollapsed,
  hasPractice,
}) {
  const importInput = useRef(null);
  const [expanded, setExpanded] = useState(
    () =>
      new Set([
        "spring-course-overview",
        ...ancestorDocumentIds(documents, documentId),
      ]),
  );
  const [tocQuery, setTocQuery] = useState("");
  const normalizedQuery = [query, tocQuery]
    .filter((value) => value.trim())
    .join(" ")
    .trim()
    .toLowerCase();
  const filtered = documents
    .filter((document) => documentMatchesQuery(document, normalizedQuery))
    .sort(compareDocumentOrder);
  const courseDocuments = documents.filter(
    (document) => document.kind === "course",
  );
  const userDocuments = documents
    .filter((document) => document.kind !== "course")
    .sort(compareDocumentOrder);
  const rootDocuments = courseChildren(documents, null);
  const compactDocuments =
    rootDocuments.length === 1
      ? courseChildren(documents, rootDocuments[0].id)
      : rootDocuments;
  const compactItems = compactDocuments.length > 0 ? compactDocuments : rootDocuments;

  useEffect(() => {
    const ancestors = ancestorDocumentIds(courseDocuments, documentId);
    if (ancestors.length === 0) return;
    setExpanded((currentExpanded) => {
      const next = new Set(currentExpanded);
      let changed = false;
      ancestors.forEach((id) => {
        if (!next.has(id)) {
          next.add(id);
          changed = true;
        }
      });
      return changed ? next : currentExpanded;
    });
  }, [documentId, documents]);

  const renderTree = (document, depth = 0) => {
    const children = courseChildren(documents, document.id);
    const open = expanded.has(document.id);
    const current = document.id === documentId;
    return (
      <div className="spring-course-tree-item" key={document.id}>
        <div
          className={`spring-course-tree-row ${current ? "current" : ""}`}
          style={{ "--tree-depth": depth }}
        >
          {children.length > 0 ? (
            <button
              type="button"
              className="spring-course-toggle"
              aria-label={`${document.title} ${open ? "접기" : "펼치기"}`}
              aria-expanded={open}
              onClick={() =>
                setExpanded((value) => {
                  const next = new Set(value);
                  if (next.has(document.id)) next.delete(document.id);
                  else next.add(document.id);
                  return next;
                })
              }
            >
              {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            </button>
          ) : (
            <span className="spring-course-toggle-spacer" />
          )}
          <button
            type="button"
            className={current ? "current" : ""}
            aria-current={current ? "page" : undefined}
            onClick={() => onSelect(document.id)}
          >
            {document.title}
          </button>
        </div>
        {open ? children.map((child) => renderTree(child, depth + 1)) : null}
      </div>
    );
  };

  if (collapsed) {
    return (
      <aside
        className="spring-wiki-toc spring-wiki-toc-collapsed"
        aria-label="접힌 학습서 목차"
      >
        <IconAction
          label="목차 펼치기"
          className="spring-toc-expand"
          aria-expanded="false"
          onClick={onToggleCollapsed}
        >
          <PanelLeftOpen size={18} />
        </IconAction>
        <BookOpen className="spring-toc-collapsed-book" size={19} aria-hidden="true" />
        <nav className="spring-toc-collapsed-chapters" aria-label="접힌 책의 장">
          {compactItems.map((document, index) => {
            const current =
              document.id === documentId ||
              ancestorDocumentIds(documents, documentId).includes(document.id);
            return (
              <button
                key={document.id}
                type="button"
                className={current ? "current" : ""}
                aria-label={`${document.title} 열기`}
                aria-current={current ? "page" : undefined}
                onClick={() => {
                  onToggleCollapsed();
                  void onSelect(document.id);
                }}
              >
                {compactDocumentLabel(document, index)}
              </button>
            );
          })}
        </nav>
      </aside>
    );
  }

  return (
    <aside className="spring-wiki-toc" aria-label="학습서 목차">
      <div className="spring-toc-heading">
        <div>
          <span>나의 학습서</span>
          <strong>{bookTitle ?? "위키"}</strong>
        </div>
        <IconAction
          label="목차 접기"
          aria-expanded="true"
          onClick={onToggleCollapsed}
        >
          <PanelLeftClose size={17} />
        </IconAction>
      </div>
      <label className="spring-toc-search">
        <Search size={15} aria-hidden="true" />
        <input
          value={tocQuery}
          onChange={(event) => setTocQuery(event.target.value)}
          placeholder="목차 검색"
          aria-label="목차 검색"
        />
      </label>
      <div className="spring-toc-label">
        <span>목차</span>
        <IconAction
          label="Markdown 가져오기"
          onClick={() => importInput.current?.click()}
        >
          <FileUp size={15} />
        </IconAction>
        <input
          ref={importInput}
          hidden
          type="file"
          accept=".md,text/markdown"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void onImport(file);
          }}
        />
      </div>
      {importMessage ? (
        <p className="spring-toc-status" role="status">
          {importMessage}
        </p>
      ) : null}
      <nav className="spring-document-list" aria-label="책의 장과 페이지">
        {normalizedQuery
          ? filtered.map((document) => (
              <button
                type="button"
                key={document.id}
                className={`spring-document-search-result ${
                  document.id === documentId ? "current" : ""
                }`}
                aria-current={document.id === documentId ? "page" : undefined}
                onClick={() => onSelect(document.id)}
              >
                {document.title}
              </button>
            ))
          : rootDocuments.map((document) => renderTree(document))}
        {!normalizedQuery && userDocuments.length > 0 ? (
          <div className="spring-personal-documents">
            <span>내 문서</span>
            {userDocuments.map((document) => (
              <button
                type="button"
                key={document.id}
                className={document.id === documentId ? "current" : ""}
                aria-current={document.id === documentId ? "page" : undefined}
                onClick={() => onSelect(document.id)}
              >
                {document.title}
              </button>
            ))}
          </div>
        ) : null}
        {normalizedQuery && filtered.length === 0 ? (
          <p>제목과 본문에서 일치하는 내용이 없습니다.</p>
        ) : null}
      </nav>
      <button className="spring-add-page" type="button" onClick={onCreate}>
        <FilePlus2 size={16} aria-hidden="true" />
        페이지 추가
      </button>
      <div className="spring-toc-footer">
        <div>
          <span>학습 구성</span>
          <strong>{courseDocuments.length}개 학습 페이지</strong>
        </div>
        <div>
          <span>학습 방식</span>
          <p>
            {hasPractice
              ? "위키를 읽고 실습 환경에서 바로 확인"
              : "위키를 순서대로 읽으며 개념 정리"}
          </p>
        </div>
      </div>
    </aside>
  );
}

function TableBlockEditor({ content, onChange }) {
  const rows = parseTableContent(content);
  const columnCount = Math.max(rows[0]?.length ?? 1, 1);
  const updateCell = (rowIndex, columnIndex, value) => {
    const next = rows.map((row) => [...row]);
    next[rowIndex][columnIndex] = value;
    onChange(serializeTable(next));
  };

  return (
    <div className="wiki-table-editor">
      <div
        className="wiki-table-grid"
        style={{ "--table-columns": columnCount }}
      >
        {rows.map((row, rowIndex) =>
          row.map((cell, columnIndex) => (
            <input
              key={`${rowIndex}-${columnIndex}`}
              aria-label={`표 ${rowIndex + 1}행 ${columnIndex + 1}열`}
              value={cell}
              onChange={(event) =>
                updateCell(rowIndex, columnIndex, event.target.value)
              }
            />
          )),
        )}
      </div>
      <div className="wiki-table-actions">
        <button
          type="button"
          onClick={() =>
            onChange(
              serializeTable([...rows, Array.from({ length: columnCount }, () => "")]),
            )
          }
        >
          행 추가
        </button>
        <button
          type="button"
          onClick={() =>
            onChange(serializeTable(rows.map((row) => [...row, ""])))
          }
        >
          열 추가
        </button>
      </div>
    </div>
  );
}

function SourceBlockEditor({ content, onChange }) {
  const source = parseSourceContent(content);
  return (
    <div className="wiki-source-editor">
      <input
        aria-label="출처 제목"
        placeholder="출처 제목"
        value={source.title}
        onChange={(event) =>
          onChange(serializeSource({ ...source, title: event.target.value }))
        }
      />
      <input
        aria-label="출처 URL"
        placeholder="https://"
        value={source.url}
        onChange={(event) =>
          onChange(serializeSource({ ...source, url: event.target.value }))
        }
      />
    </div>
  );
}

function EditableDocument({
  title,
  blocks,
  saveState,
  onTitleChange,
  onBlocksChange,
  onSave,
  onDelete,
}) {
  const [draggedId, setDraggedId] = useState(null);
  const [newBlockType, setNewBlockType] = useState("paragraph");

  const updateBlock = (id, content) =>
    onBlocksChange(
      blocks.map((block) => (block.id === id ? { ...block, content } : block)),
    );

  const changeBlockType = (id, type) => {
    onBlocksChange(
      blocks.map((block) => {
        if (block.id !== id) return block;
        return {
          ...block,
          type,
          content:
            type === "table"
              ? "제목 1\t제목 2\n내용 1\t내용 2"
              : type === "source"
                ? "\nhttps://"
                : block.content,
        };
      }),
    );
  };

  const reorder = (targetId) => {
    if (!draggedId || draggedId === targetId) return;
    const sourceIndex = blocks.findIndex((block) => block.id === draggedId);
    const targetIndex = blocks.findIndex((block) => block.id === targetId);
    if (sourceIndex < 0 || targetIndex < 0) return;
    const next = [...blocks];
    const [moved] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, moved);
    onBlocksChange(next);
    setDraggedId(null);
  };

  const initialContentFor = (type) => {
    if (type === "table") return "제목 1\t제목 2\n내용 1\t내용 2";
    if (type === "source") return "\nhttps://";
    if (type === "heading") return "## 새 제목";
    if (type === "code") return "[text]\n";
    return "";
  };

  return (
    <article className="spring-learning-page spring-wiki-editor">
      <header className="spring-page-header spring-editor-header">
        <span className="spring-chapter-label">내 위키 문서</span>
        <input
          className="wiki-title-input"
          aria-label="문서 제목"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
        />
      </header>
      <div className="wiki-block-editor">
        {blocks.map((block) => (
          <div
            key={block.id}
            className={`wiki-edit-block ${
              draggedId === block.id ? "dragging" : ""
            }`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => reorder(block.id)}
          >
            <button
              type="button"
              draggable
              className="wiki-block-handle"
              aria-label="블록 이동"
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", block.id);
                setDraggedId(block.id);
              }}
              onDragEnd={() => setDraggedId(null)}
            >
              <GripVertical size={17} />
            </button>
            <div className="wiki-block-fields">
              <select
                aria-label="블록 유형"
                value={block.type}
                onChange={(event) =>
                  changeBlockType(block.id, event.target.value)
                }
              >
                {WIKI_BLOCK_TYPES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              {block.type === "table" ? (
                <TableBlockEditor
                  content={block.content}
                  onChange={(content) => updateBlock(block.id, content)}
                />
              ) : block.type === "source" ? (
                <SourceBlockEditor
                  content={block.content}
                  onChange={(content) => updateBlock(block.id, content)}
                />
              ) : (
                <textarea
                  aria-label="블록 내용"
                  value={typeof block.content === "string" ? block.content : ""}
                  onChange={(event) => updateBlock(block.id, event.target.value)}
                />
              )}
            </div>
            <IconAction
              label="블록 삭제"
              className="wiki-block-delete"
              onClick={() =>
                onBlocksChange(
                  blocks.filter((candidate) => candidate.id !== block.id),
                )
              }
            >
              <Trash2 size={15} />
            </IconAction>
          </div>
        ))}
      </div>
      <div className="wiki-add-block">
        <select
          aria-label="새 블록 유형"
          value={newBlockType}
          onChange={(event) => setNewBlockType(event.target.value)}
        >
          {WIKI_BLOCK_TYPES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <ActionButton
          icon={Plus}
          onClick={() =>
            onBlocksChange([
              ...blocks,
              {
                id: crypto.randomUUID(),
                type: newBlockType,
                content: initialContentFor(newBlockType),
              },
            ])
          }
        >
          블록 추가
        </ActionButton>
      </div>
      <footer className="wiki-edit-actions">
        <IconAction label="문서 삭제" onClick={onDelete}>
          <Trash2 size={17} />
        </IconAction>
        <span role="status">
          {saveState === "pending"
            ? "저장 중…"
            : saveState === "success"
              ? "저장되었습니다."
              : saveState === "failure"
                ? "저장하지 못했습니다. 편집 내용은 그대로 남아 있습니다."
                : "변경 내용은 저장 전까지 이 화면에만 유지됩니다."}
        </span>
        <ActionButton
          tone="primary"
          disabled={saveState === "pending"}
          onClick={onSave}
        >
          저장
        </ActionButton>
      </footer>
    </article>
  );
}

function PageOutline({ items }) {
  if (items.length === 0) return null;
  return (
    <nav className="spring-page-outline" aria-label="이 페이지의 목차">
      <div className="spring-page-outline-heading">
        <List size={16} aria-hidden="true" />
        <strong>목차</strong>
      </div>
      <ol style={{ "--outline-columns": Math.min(items.length, 4) }}>
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`}>{item.label}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function SourceSection({ sources, onOpen, onCopy }) {
  if (sources.length === 0) return null;
  return (
    <section className="spring-sources-section" id="wiki-sources">
      <h2>이 페이지의 출처</h2>
      <ol>
        {sources.map((block, index) => {
          const source = parseSourceContent(block.content);
          return (
            <li key={block.id} className="spring-source-reference">
              <span>{index + 1}</span>
              <div>
                <strong>{source.title || "출처"}</strong>
                <p>{source.url || "URL이 등록되지 않았습니다."}</p>
              </div>
              <div className="spring-source-actions">
                <IconAction
                  label={`${source.title || "출처"} URL 복사`}
                  disabled={!source.url}
                  onClick={() => onCopy(source.url)}
                >
                  <Copy size={14} />
                </IconAction>
                <IconAction
                  label={`${source.title || "출처"} 열기`}
                  disabled={!source.url}
                  onClick={() => onOpen(source.url)}
                >
                  <ExternalLink size={14} />
                </IconAction>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function PageNavigation({ previous, next, onSelectDocument }) {
  if (!previous && !next) return null;
  return (
    <nav className="spring-wiki-page-footer" aria-label="이전 및 다음 페이지">
      {previous ? (
        <button
          type="button"
          className="previous"
          onClick={() => onSelectDocument(previous.id)}
        >
          <ArrowLeft size={18} aria-hidden="true" />
          <span>
            <small>이전 페이지</small>
            <strong>{previous.title}</strong>
          </span>
        </button>
      ) : (
        <span aria-hidden="true" />
      )}
      {next ? (
        <button
          type="button"
          className="next"
          onClick={() => onSelectDocument(next.id)}
        >
          <span>
            <small>다음 페이지</small>
            <strong>{next.title}</strong>
          </span>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      ) : (
        <span aria-hidden="true" />
      )}
    </nav>
  );
}

function ReadDocument({
  document,
  documents,
  onSelectDocument,
  onOpenPractice,
}) {
  const [sourceMessage, setSourceMessage] = useState("");
  const courseDocuments = orderedCourseDocuments(documents);
  const currentIndex = courseDocuments.findIndex(
    (candidate) => candidate.id === document.id,
  );
  const previous = currentIndex > 0 ? courseDocuments[currentIndex - 1] : null;
  const next =
    currentIndex >= 0 && currentIndex < courseDocuments.length - 1
      ? courseDocuments[currentIndex + 1]
      : null;
  const documentPractices = practiceSteps.filter(
    (step) => step.pageId === document.id,
  );
  const outlineItems = documentOutline(document).slice(0, 4);
  const sourceBlocks = document.blocks.filter((block) => block.type === "source");
  const contentBlocks = document.blocks.filter((block) => block.type !== "source");

  const openExternal = async (url) => {
    try {
      await appService.openExternal(url);
    } catch {
      setSourceMessage(
        "외부 링크를 열지 못했습니다. URL을 복사해 다시 시도해 주세요.",
      );
    }
  };

  const copySource = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      setSourceMessage("출처 URL을 복사했습니다.");
    } catch {
      setSourceMessage("출처 URL을 복사하지 못했습니다.");
    }
  };

  return (
    <article className="spring-learning-page">
      <header className="spring-page-header">
        <span className="spring-chapter-label">
          {document.chapterLabel ??
            (document.readOnly ? "Spring Boot 실습 코스" : "내 위키 문서")}
        </span>
        <div className="spring-page-title-row">
          <h1>{document.title}</h1>
          {document.readingMinutes ? (
            <small className="course-reading-time">
              <Clock3 size={14} aria-hidden="true" />약 {document.readingMinutes}분
            </small>
          ) : null}
        </div>
        {document.objective ? (
          <aside className="spring-objective">
            <Lightbulb size={18} aria-hidden="true" />
            <p>
              <strong>학습 목표</strong>
              {document.objective}
            </p>
          </aside>
        ) : null}
        <PageOutline items={outlineItems} />
      </header>
      {contentBlocks.map((block) => {
        if (block.id.startsWith("practice-note-")) {
          return (
            <aside className="saved-practice-note" key={block.id}>
              <span>
                <CheckCircle2 size={15} /> 실습에서 확인한 내용
              </span>
              <p>{block.content}</p>
              <small>실습에서 저장됨</small>
            </aside>
          );
        }
        if (block.type === "table") {
          const rows = parseTableContent(block.content);
          return (
            <section key={block.id} className="wiki-table-block">
              <table>
                <thead>
                  <tr>
                    {rows[0].map((cell, index) => (
                      <th scope="col" key={index}>
                        {cell}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(1).map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, columnIndex) => (
                        <td key={columnIndex}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          );
        }
        if (block.type === "image") {
          return (
            <figure key={block.id} className="course-image">
              <img
                src={block.content}
                alt={`${document.title} 관련 학습 이미지`}
                loading="lazy"
              />
              <figcaption>{document.title}에서 사용하는 학습 화면</figcaption>
            </figure>
          );
        }
        const heading =
          block.type === "heading" ? headingDetails(block.content) : null;
        const matchingPractices = heading
          ? documentPractices.filter(
              (step) =>
                heading.text.includes(step.sectionHeading) ||
                step.sectionHeading.includes(heading.text),
            )
          : [];
        return (
          <section
            key={block.id}
            id={block.type === "heading" ? block.id : undefined}
            className={
              heading ? "course-heading-section" : "course-content-section"
            }
          >
            {heading ? (
              <>
                {heading.level === 2 ? (
                  <h2>{heading.text}</h2>
                ) : heading.level === 3 ? (
                  <h3>{heading.text}</h3>
                ) : (
                  <h4>{heading.text}</h4>
                )}
                {matchingPractices.map((step) => (
                  <button
                    type="button"
                    className="course-practice-link"
                    key={step.id}
                    onClick={() => onOpenPractice(step.id)}
                  >
                    이 섹션 실습하기 · {step.title} →
                  </button>
                ))}
              </>
            ) : block.type === "code" ? (
              (() => {
                const code = codeDetails(block.content);
                return (
                  <div className="course-code-block">
                    <span>{code.language}</span>
                    <pre>
                      <code>{code.source}</code>
                    </pre>
                  </div>
                );
              })()
            ) : (
              <CourseParagraph
                content={block.content}
                onSelectDocument={onSelectDocument}
                onOpenExternal={openExternal}
              />
            )}
          </section>
        );
      })}
      <SourceSection
        sources={sourceBlocks}
        onOpen={openExternal}
        onCopy={copySource}
      />
      {sourceMessage ? (
        <p className="spring-source-status" role="status">
          {sourceMessage}
        </p>
      ) : null}
      <PageNavigation
        previous={previous}
        next={next}
        onSelectDocument={onSelectDocument}
      />
    </article>
  );
}

export function SpringWikiScreen({
  document,
  documents,
  bookTitle,
  onDirtyChange,
  onSelectDocument,
  onCreateDocument,
  onSaveDocument,
  onRemoveDocument,
  onHome,
  onOpenPractice,
  documentMode,
  onDocumentModeChange,
  registerCleanup,
}) {
  const [title, setTitle] = useState(document?.title ?? "");
  const [blocks, setBlocks] = useState(document?.blocks ?? []);
  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState("idle");
  const [importMessage, setImportMessage] = useState("");
  const [query, setQuery] = useState("");
  const [tocCollapsed, setTocCollapsed] = useState(false);
  const editMode = documentMode === "edit";
  const readOnly = document?.readOnly === true;
  const hasPractice = documents.some(
    (candidate) => (candidate.practiceUnitIds?.length ?? 0) > 0,
  );
  const sourceCount = editMode
    ? 0
    : (document?.blocks.filter((block) => block.type === "source").length ?? 0);

  useEffect(() => {
    setTitle(document?.title ?? "");
    setBlocks(document?.blocks ?? []);
    setDirty(false);
    setSaveState("idle");
  }, [document?.id]);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(
    () =>
      registerCleanup(() => {
        setTitle(document?.title ?? "");
        setBlocks(document?.blocks ?? []);
        setDirty(false);
      }),
    [document, registerCleanup],
  );

  const confirmDiscard = () =>
    !dirty ||
    window.confirm("저장하지 않은 변경사항이 있습니다. 변경 내용을 버릴까요?");

  const scrollReadingCanvasToTop = () => {
    window.setTimeout(() => {
      globalThis.document
        .querySelector(".spring-wiki-canvas")
        ?.scrollTo({ top: 0, behavior: "auto" });
    }, 0);
  };

  const select = async (documentId) => {
    if (documentId === document?.id) return true;
    if (!confirmDiscard()) return false;
    const selected = await onSelectDocument(documentId);
    if (selected) {
      onDocumentModeChange("read");
      scrollReadingCanvasToTop();
    }
    return Boolean(selected);
  };

  const create = async () => {
    if (!confirmDiscard()) return false;
    const created = await onCreateDocument();
    if (created) onDocumentModeChange("edit");
    return Boolean(created);
  };

  const importMarkdown = async (file) => {
    if (!confirmDiscard()) return;
    if (
      !file.name.toLowerCase().endsWith(".md") ||
      file.size > MAX_MARKDOWN_BYTES
    ) {
      setImportMessage("1MB 이하의 Markdown(.md) 파일만 가져올 수 있습니다.");
      return;
    }
    try {
      const source = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      const parsed = parseMarkdownDocument(file.name, source);
      if (parsed.blocks.length === 0) {
        setImportMessage("가져올 내용이 없는 Markdown 파일입니다.");
        return;
      }
      const created = await onCreateDocument(parsed.title, parsed.blocks);
      setImportMessage(
        created
          ? "Markdown 문서를 가져왔습니다."
          : "Markdown 문서를 저장하지 못했습니다. 파일 내용을 확인해 주세요.",
      );
      if (created) onDocumentModeChange("read");
    } catch {
      setImportMessage("Markdown 파일을 읽지 못했습니다.");
    }
  };

  const save = async () => {
    if (!title.trim()) return;
    setSaveState("pending");
    const saved = await onSaveDocument(title.trim(), blocks);
    if (saved) {
      setDirty(false);
      setSaveState("success");
    } else {
      setSaveState("failure");
    }
  };

  const remove = async () => {
    if (
      !document ||
      !window.confirm(
        `“${document.title}” 문서를 삭제할까요? 이 작업은 되돌릴 수 없습니다.`,
      )
    ) {
      return;
    }
    const removed = await onRemoveDocument();
    if (removed) onDocumentModeChange("read");
  };

  const changeEditMode = (next) => {
    if (readOnly && next) return;
    if (!next && !confirmDiscard()) return;
    if (!next) {
      setTitle(document?.title ?? "");
      setBlocks(document?.blocks ?? []);
      setDirty(false);
    }
    onDocumentModeChange(next ? "edit" : "read");
  };

  const changeTitle = (value) => {
    setTitle(value);
    setDirty(true);
    setSaveState("idle");
  };

  const changeBlocks = (value) => {
    setBlocks(value);
    setDirty(true);
    setSaveState("idle");
  };

  const cloneDocument = async () => {
    if (!document || !confirmDiscard()) return false;
    const clonedBlocks = document.blocks
      .filter((block) => !block.id.startsWith("practice-note-"))
      .map((block) => ({
        id: crypto.randomUUID(),
        type: block.type === "image" ? "source" : block.type,
        content:
          block.type === "image"
            ? `강의 이미지\n${block.content}`
            : block.content,
      }));
    const created = await onCreateDocument(
      `${document.title} · 내 문서`,
      clonedBlocks,
    );
    if (created) onDocumentModeChange("edit");
    return Boolean(created);
  };

  const openSources = () => {
    globalThis.document.getElementById("wiki-sources")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div
      className={`spring-wiki-shell unified-wiki-shell ${
        tocCollapsed ? "toc-collapsed" : ""
      }`}
    >
      <WikiHeader
        editMode={editMode}
        query={query}
        bookTitle={bookTitle}
        onQueryChange={setQuery}
        onEditModeChange={changeEditMode}
        onHome={onHome}
        onOpenPractice={onOpenPractice}
        readOnly={readOnly}
        onClone={cloneDocument}
        hasPractice={hasPractice}
        sourceCount={sourceCount}
        onOpenSources={openSources}
      />
      <WikiToc
        documents={documents}
        bookTitle={bookTitle}
        documentId={document?.id}
        onSelect={select}
        onCreate={create}
        onImport={importMarkdown}
        importMessage={importMessage}
        query={query}
        collapsed={tocCollapsed}
        onToggleCollapsed={() => setTocCollapsed((value) => !value)}
        hasPractice={hasPractice}
      />
      <main className="spring-wiki-canvas">
        {!document ? (
          <div className="wiki-empty-state">
            <h1>아직 문서가 없습니다.</h1>
            <p>첫 위키 문서를 만들어 학습 내용을 기록해 보세요.</p>
            <ActionButton tone="primary" icon={Plus} onClick={create}>
              문서 만들기
            </ActionButton>
          </div>
        ) : editMode && !readOnly ? (
          <EditableDocument
            title={title}
            blocks={blocks}
            saveState={saveState}
            onTitleChange={changeTitle}
            onBlocksChange={changeBlocks}
            onSave={save}
            onDelete={remove}
          />
        ) : (
          <ReadDocument
            document={document}
            documents={documents}
            onSelectDocument={select}
            onOpenPractice={onOpenPractice}
          />
        )}
      </main>
    </div>
  );
}
