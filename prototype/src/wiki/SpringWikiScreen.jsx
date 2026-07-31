import {
  BookOpen,
  CheckCircle2,
  Clock3,
  Copy,
  ExternalLink,
  FilePlus2,
  FileUp,
  FlaskConical,
  GripVertical,
  Lightbulb,
  List,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChapterTreeItem,
  PageNavigation,
  PageTreeItem,
} from "../App.jsx";
import {
  ActionButton,
  IconAction,
} from "../ui/UiPrimitives.jsx";
import { CourseWorkspaceHeader } from "./CourseWorkspaceHeader.jsx";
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
  InlineCourseText,
} from "./CourseContent.jsx";
import { SyntaxHighlightedCode } from "./SyntaxHighlightedCode.jsx";
import { practiceSteps } from "../practice/practiceData.js";
import { appService } from "../services/app-service.js";

const MAX_MARKDOWN_BYTES = 1024 * 1024;

function navigationOptions(event) {
  return { newTab: Boolean(event?.metaKey || event?.ctrlKey) };
}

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

function chapterLabel(document, index) {
  const title = String(document.title).trim();
  const match = /^Chapter\s+(\d{1,2})[.:\s-]*(.*)$/iu.exec(title);
  if (match) {
    return {
      id: match[1].padStart(2, "0"),
      title: match[2].trim() || title,
    };
  }
  return {
    id: String(index + 1).padStart(2, "0"),
    title,
  };
}

function pageLabel(document, chapterId, index) {
  const title = String(document.title).trim();
  const match = /^(\d+(?:-\d+)?)[.:\s-]+(.+)$/u.exec(title);
  return {
    id: match?.[1] ?? `${chapterId}-${index + 1}`,
    title: match?.[2]?.trim() ?? title,
  };
}

function courseTocModel(documents) {
  const courseDocuments = documents.filter((document) => document.kind === "course");
  const roots = courseChildren(courseDocuments, null);
  const overview = roots.length === 1 && courseChildren(courseDocuments, roots[0].id).length > 0
    ? roots[0]
    : null;
  const chapterDocuments = overview
    ? courseChildren(courseDocuments, overview.id)
    : roots;
  const documentByDisplayId = new Map();
  const displayIdByDocumentId = new Map();

  const chapters = chapterDocuments.map((chapterDocument, chapterIndex) => {
    const chapter = chapterLabel(chapterDocument, chapterIndex);
    const overviewPageId = `${chapter.id}-0`;
    const pages = [[overviewPageId, "개요"]];
    documentByDisplayId.set(overviewPageId, chapterDocument.id);
    displayIdByDocumentId.set(chapterDocument.id, overviewPageId);
    courseChildren(courseDocuments, chapterDocument.id).forEach((pageDocument, pageIndex) => {
      const page = pageLabel(pageDocument, chapter.id, pageIndex);
      let displayId = page.id;
      while (documentByDisplayId.has(displayId)) displayId = `${page.id}-${pageIndex + 1}`;
      pages.push([displayId, page.title]);
      documentByDisplayId.set(displayId, pageDocument.id);
      displayIdByDocumentId.set(pageDocument.id, displayId);
    });
    return { ...chapter, pages, documentId: chapterDocument.id };
  });

  return {
    overview,
    chapters,
    courseDocuments,
    documentByDisplayId,
    displayIdByDocumentId,
  };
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
  const [tocQuery, setTocQuery] = useState("");
  const model = useMemo(() => courseTocModel(documents), [documents]);
  const [expandedChapters, setExpandedChapters] = useState(() =>
    Object.fromEntries(model.chapters.map((chapter) => [chapter.id, true])),
  );
  const normalizedQuery = [query, tocQuery]
    .filter((value) => value.trim())
    .join(" ")
    .trim()
    .toLowerCase();
  const filtered = documents
    .filter((document) => documentMatchesQuery(document, normalizedQuery))
    .sort(compareDocumentOrder);
  const userDocuments = documents
    .filter((document) => document.kind !== "course")
    .sort(compareDocumentOrder);
  const currentDisplayId = model.displayIdByDocumentId.get(documentId) ?? "";

  useEffect(() => {
    setExpandedChapters((current) => {
      const next = { ...current };
      let changed = false;
      model.chapters.forEach((chapter) => {
        if (!(chapter.id in next)) {
          next[chapter.id] = true;
          changed = true;
        }
      });
      return changed ? next : current;
    });
  }, [model.chapters]);

  const navigateDisplayPage = (displayId, event) => {
    const target = model.documentByDisplayId.get(displayId);
    if (target) void onSelect(target, event);
  };

  if (collapsed) {
    return (
      <aside
        className="book-toc book-toc-collapsed spring-wiki-toc spring-wiki-toc-collapsed"
        aria-label="접힌 학습서 목차"
      >
        <IconAction
          label="목차 펼치기"
          className="toc-expand spring-toc-expand"
          aria-expanded="false"
          onClick={onToggleCollapsed}
        >
          <PanelLeftOpen size={18} />
        </IconAction>
        <BookOpen className="toc-collapsed-book" size={19} aria-hidden="true" />
        <nav className="toc-collapsed-chapters" aria-label="접힌 책의 장">
          {model.chapters.map((chapter) => {
            const current = currentDisplayId.startsWith(chapter.id);
            return (
              <button
                key={chapter.id}
                type="button"
                className={current ? "current" : ""}
                aria-label={`${chapter.id}. ${chapter.title} 열기`}
                aria-current={current ? "page" : undefined}
                onClick={(event) => {
                  onToggleCollapsed();
                  void onSelect(chapter.documentId, event);
                }}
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
    <aside className="book-toc spring-wiki-toc" aria-label="학습서 목차">
      <div className="toc-heading spring-toc-heading">
        <div>
          <span className="eyebrow">나의 학습서</span>
          <h2>{bookTitle ?? "위키"}</h2>
        </div>
        <IconAction
          label="목차 접기"
          aria-expanded="true"
          onClick={onToggleCollapsed}
        >
          <PanelLeftClose size={17} />
        </IconAction>
      </div>
      <label className="toc-search spring-toc-search">
        <Search size={15} aria-hidden="true" />
        <input
          value={tocQuery}
          onChange={(event) => setTocQuery(event.target.value)}
          placeholder="목차 검색"
          aria-label="목차 검색"
        />
      </label>
      <div className="toc-label spring-toc-label">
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
        <p className="spring-toc-status" role="status">{importMessage}</p>
      ) : null}
      <nav className="chapter-tree spring-document-list" aria-label="책의 장과 페이지">
        {normalizedQuery ? (
          filtered.map((document) => (
            <button
              type="button"
              key={document.id}
              className={`spring-document-search-result ${
                document.id === documentId ? "current" : ""
              }`}
              aria-current={document.id === documentId ? "page" : undefined}
              onClick={(event) => onSelect(document.id, event)}
            >
              {document.title}
            </button>
          ))
        ) : (
          <>
            {model.overview ? (
              <button
                type="button"
                className={`spring-course-overview-link ${
                  model.overview.id === documentId ? "current" : ""
                }`}
                aria-current={model.overview.id === documentId ? "page" : undefined}
                onClick={(event) => onSelect(model.overview.id, event)}
              >
                {model.overview.title}
              </button>
            ) : null}
            {model.chapters.map((chapter) => (
              <ChapterTreeItem
                key={chapter.id}
                chapter={chapter}
                expanded={expandedChapters[chapter.id] !== false}
                onToggle={(event) => {
                  setExpandedChapters((current) => ({
                    ...current,
                    [chapter.id]: current[chapter.id] === false,
                  }));
                  void onSelect(chapter.documentId, event);
                }}
                currentPageId={currentDisplayId}
                onNavigate={navigateDisplayPage}
              />
            ))}
            {userDocuments.length > 0 ? (
              <div className="spring-root-pages">
                {userDocuments.map((document, index) => {
                  const displayId = `P${index + 1}`;
                  return (
                    <PageTreeItem
                      key={document.id}
                      page={[displayId, document.title]}
                      currentPageId={document.id === documentId ? displayId : ""}
                      onNavigate={(_displayId, event) => onSelect(document.id, event)}
                    />
                  );
                })}
              </div>
            ) : null}
          </>
        )}
        {normalizedQuery && filtered.length === 0 ? (
          <p>제목과 본문에서 일치하는 내용이 없습니다.</p>
        ) : null}
      </nav>
      <button className="add-page spring-add-page" type="button" onClick={onCreate}>
        <FilePlus2 size={16} aria-hidden="true" />
        페이지 추가
      </button>
      <div className="toc-footer spring-toc-footer">
        <div>
          <span>학습 구성</span>
          <strong>{model.courseDocuments.length}개 학습 페이지</strong>
        </div>
        <div>
          <span>학습 방식</span>
          <p>{hasPractice ? "위키를 읽고 실습 환경에서 바로 확인" : "위키를 순서대로 읽으며 개념 정리"}</p>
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
  chapterLabel,
  readingMinutes,
  saveState,
  deletable,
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
    <article className="learning-page spring-learning-page spring-wiki-editor">
      <header className="page-header spring-page-header spring-editor-header">
        <div className="chapter-label spring-chapter-label">
          {chapterLabel ?? "추가 학습 페이지"}
        </div>
        <div className="title-row spring-page-title-row">
          <input
            className="wiki-title-input"
            aria-label="문서 제목"
            value={title}
            onChange={(event) => onTitleChange(event.target.value)}
          />
          {readingMinutes ? (
            <span className="page-meta course-reading-time">
              <Clock3 size={14} aria-hidden="true" />약 {readingMinutes}분
            </span>
          ) : null}
        </div>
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
        {deletable ? (
          <IconAction label="문서 삭제" onClick={onDelete}>
            <Trash2 size={17} />
          </IconAction>
        ) : <span aria-hidden="true" />}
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
    <nav className="page-outline spring-page-outline" aria-label="이 페이지의 목차">
      <div className="page-outline-heading spring-page-outline-heading">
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

function ReadDocument({
  document,
  documents,
  onSelectDocument,
  onOpenPractice,
}) {
  const [sourceMessage, setSourceMessage] = useState("");
  useEffect(() => {
    if (!sourceMessage) return undefined;
    const timeout = window.setTimeout(() => setSourceMessage(""), 3200);
    return () => window.clearTimeout(timeout);
  }, [sourceMessage]);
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
    <article className="learning-page spring-learning-page">
      <header className="page-header spring-page-header">
        <div className="chapter-label spring-chapter-label">
          {document.chapterLabel ?? (document.kind === "course" ? "Spring Boot 실습 코스" : "추가 학습 페이지")}
        </div>
        <div className="title-row spring-page-title-row">
          <h1>{document.title}</h1>
          {document.readingMinutes ? (
            <small className="page-meta course-reading-time">
              <Clock3 size={14} aria-hidden="true" />약 {document.readingMinutes}분
            </small>
          ) : null}
        </div>
        {document.objective ? (
          <aside className="learning-objective spring-objective">
            <Lightbulb size={18} aria-hidden="true" />
            <p>
              <strong>학습 목표</strong>
              {document.objective}
            </p>
          </aside>
        ) : null}
        {documentPractices.length > 0 ? (
          <section className="spring-practice-entry" aria-label="이 페이지의 실습">
            <div>
              <span>연결된 실습</span>
              <strong>{documentPractices[0].title}</strong>
              <small>현재 위키 페이지와 연결된 파일·테스트 환경으로 이동합니다.</small>
            </div>
            <ActionButton
              tone="primary"
              icon={FlaskConical}
              onClick={(event) =>
                onOpenPractice(documentPractices[0].id, navigationOptions(event))
              }
            >
              바로 실습하기
            </ActionButton>
          </section>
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
                        <InlineCourseText
                          onSelectDocument={onSelectDocument}
                          onOpenExternal={openExternal}
                        >
                          {cell}
                        </InlineCourseText>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(1).map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, columnIndex) => (
                        <td key={columnIndex}>
                          <InlineCourseText
                            onSelectDocument={onSelectDocument}
                            onOpenExternal={openExternal}
                          >
                            {cell}
                          </InlineCourseText>
                        </td>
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
                ) : heading.level === 4 ? (
                  <h4>{heading.text}</h4>
                ) : heading.level === 5 ? (
                  <h5>{heading.text}</h5>
                ) : (
                  <h6>{heading.text}</h6>
                )}
                {matchingPractices.map((step) => (
                  <button
                    type="button"
                    className="course-practice-link"
                    key={step.id}
                    onClick={(event) =>
                      onOpenPractice(step.id, navigationOptions(event))
                    }
                  >
                    이 섹션 실습하기 · {step.title} →
                  </button>
                ))}
              </>
            ) : block.type === "code" ? (
              (() => {
                const code = codeDetails(block.content);
                return (
                  <SyntaxHighlightedCode
                    language={code.language}
                    source={code.source}
                  />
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
        onNavigate={onSelectDocument}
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

  useEffect(() => {
    if (!importMessage) return undefined;
    const timer = window.setTimeout(() => setImportMessage(""), 3200);
    return () => window.clearTimeout(timer);
  }, [importMessage]);
  const [query, setQuery] = useState("");
  const [tocCollapsed, setTocCollapsed] = useState(false);
  const editMode = documentMode === "edit";
  const hasPractice = documents.some(
    (candidate) => (candidate.practiceUnitIds?.length ?? 0) > 0,
  );
  const sourceCount = (editMode ? blocks : document?.blocks ?? [])
    .filter((block) => block.type === "source").length;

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
        .querySelector(".reading-canvas")
        ?.scrollTo({ top: 0, behavior: "auto" });
    }, 0);
  };

  const select = async (documentId, event) => {
    const options = navigationOptions(event);
    if (documentId === document?.id && !options.newTab) return true;
    if (!options.newTab && !confirmDiscard()) return false;
    const selected = await onSelectDocument(documentId, options);
    if (selected && !options.newTab) {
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

  const openSources = () => {
    globalThis.document.getElementById("wiki-sources")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div className={`app-shell course-wiki-app ${tocCollapsed ? "toc-collapsed" : ""}`}>
      <CourseWorkspaceHeader
        className="spring-wiki-header"
        bookTitle={bookTitle}
        mode="wiki"
        onModeChange={(mode, event) =>
          mode === "practice" && onOpenPractice(undefined, navigationOptions(event))
        }
        query={query}
        onQueryChange={setQuery}
        documentMode={editMode ? "edit" : "read"}
        onDocumentModeChange={(mode) => changeEditMode(mode === "edit")}
        sourceCount={sourceCount}
        onOpenSources={openSources}
        onHome={onHome}
      />
      <div className="workspace course-wiki-workspace">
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
        <main className="reading-canvas spring-wiki-canvas">
          {!document ? (
            <div className="wiki-empty-state">
              <h1>아직 문서가 없습니다.</h1>
              <p>첫 위키 문서를 만들어 학습 내용을 기록해 보세요.</p>
              <ActionButton tone="primary" icon={Plus} onClick={create}>
                문서 만들기
              </ActionButton>
            </div>
          ) : editMode ? (
            <EditableDocument
              title={title}
              blocks={blocks}
              chapterLabel={document.chapterLabel}
              readingMinutes={document.readingMinutes}
              saveState={saveState}
              deletable={document.kind !== "course"}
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
    </div>
  );
}
