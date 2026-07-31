import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Copy,
  FileUp,
  GripVertical,
  Link2,
  Plus,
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
  InlineCourseText,
} from "./CourseContent.jsx";
import { practiceSteps } from "../practice/practiceData.js";
import { appService } from "../services/app-service.js";

const MAX_MARKDOWN_BYTES = 1024 * 1024;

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
      <SegmentedControl
        value="wiki"
        onChange={(value) => value === "practice" && onOpenPractice()}
        label="작업공간 모드"
        options={
          hasPractice
            ? [
                { value: "wiki", label: "위키" },
                { value: "practice", label: "학습" },
              ]
            : [{ value: "wiki", label: "위키" }]
        }
      />
      <SearchField
        value={query}
        onChange={onQueryChange}
        label="책에서 검색"
        placeholder="책에서 검색"
        shortcut="⌘ K"
      />
      <nav className="spring-wiki-actions" aria-label="학습서 도구">
        <IconAction
          label={sourceCount > 0 ? `출처 ${sourceCount}개` : "이 문서에 등록된 출처가 없습니다"}
          disabled={sourceCount === 0}
          onClick={onOpenSources}
        >
          <Link2 size={17} />
        </IconAction>
        {readOnly ? (
          <ActionButton icon={Copy} onClick={onClone}>
            내 문서로 복사
          </ActionButton>
        ) : (
          <SegmentedControl
            value={editMode ? "edit" : "read"}
            onChange={(value) => onEditModeChange(value === "edit")}
            label="문서 상태"
            options={[
              { value: "read", label: "읽기" },
              { value: "edit", label: "편집" },
            ]}
          />
        )}
      </nav>
    </header>
  );
}

function WikiToc({
  documents,
  bookTitle,
  activeDocument,
  documentId,
  onSelect,
  onCreate,
  onImport,
  importMessage,
  query,
}) {
  const importInput = useRef(null);
  const [expanded, setExpanded] = useState(() => new Set(["spring-course-overview"]));
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = documents.filter((document) =>
    normalizedQuery === "" ||
    document.title.toLowerCase().includes(normalizedQuery) ||
    document.searchText?.includes(normalizedQuery),
  );
  const courseDocuments = documents.filter((document) => document.kind === "course");
  const userDocuments = documents.filter((document) => document.kind !== "course");
  const childrenOf = (parentId) =>
    courseDocuments
      .filter((document) => document.parentId === parentId)
      .sort((left, right) => left.order - right.order);
  const topOutline =
    activeDocument?.blocks
      .filter((block) => block.type === "heading")
      .map((block) => ({ block, details: headingDetails(block.content) }))
      .filter(({ details }) => details.level === 2)
      .slice(0, 4) ?? [];

  const renderTree = (document, depth = 0) => {
    const children = childrenOf(document.id);
    const open = expanded.has(document.id);
    const current = document.id === documentId;
    return (
      <div className="spring-course-tree-item" key={document.id}>
        <div className="spring-course-tree-row" style={{ "--tree-depth": depth }}>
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
              {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          ) : <span className="spring-course-toggle-spacer" />}
          <button
            type="button"
            className={current ? "current" : ""}
            aria-current={current ? "page" : undefined}
            onClick={() => onSelect(document.id)}
          >
            {document.title}
          </button>
        </div>
        {current && topOutline.length > 0 ? (
          <nav className="spring-document-outline" aria-label={`${document.title} 페이지 목차`}>
            {topOutline.map(({ block, details }) => (
              <a key={block.id} href={`#${block.id}`}>{details.text}</a>
            ))}
          </nav>
        ) : null}
        {open ? children.map((child) => renderTree(child, depth + 1)) : null}
      </div>
    );
  };

  return (
    <aside className="spring-wiki-toc" aria-label="학습서 목차">
      <div className="spring-toc-heading">
        <span>나의 학습서</span>
        <strong>{bookTitle ?? "위키"}</strong>
      </div>
      <div className="spring-toc-label">
        <span>문서</span>
        <IconAction
          label="Markdown 가져오기"
          onClick={() => importInput.current?.click()}
        >
          <FileUp size={15} />
        </IconAction>
        <IconAction label="새 위키 문서" onClick={onCreate}>
          <Plus size={15} />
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
      {importMessage ? <p role="status">{importMessage}</p> : null}
      <nav className="spring-document-list">
        {normalizedQuery !== ""
          ? filtered.map((document) => (
              <button
                type="button"
                key={document.id}
                className={document.id === documentId ? "current" : ""}
                onClick={() => onSelect(document.id)}
              >
                {document.title}
              </button>
            ))
          : childrenOf(null).map((document) => renderTree(document))}
        {normalizedQuery === "" && userDocuments.length > 0 ? (
          <div className="spring-personal-documents">
            <span>내 문서</span>
            {userDocuments.map((document) => (
              <div key={document.id}>
                <button
                  type="button"
                  className={document.id === documentId ? "current" : ""}
                  onClick={() => onSelect(document.id)}
                >
                  {document.title}
                </button>
                {document.id === documentId && topOutline.length > 0 ? (
                  <nav className="spring-document-outline" aria-label={`${document.title} 페이지 목차`}>
                    {topOutline.map(({ block, details }) => (
                      <a key={block.id} href={`#${block.id}`}>{details.text}</a>
                    ))}
                  </nav>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
        {filtered.length === 0 ? <p>제목과 본문에서 일치하는 내용이 없습니다.</p> : null}
      </nav>
    </aside>
  );
}

function TableBlockEditor({ content, onChange }) {
  const rows = parseTableContent(content);
  const updateCell = (rowIndex, columnIndex, value) => {
    const next = rows.map((row) => [...row]);
    next[rowIndex][columnIndex] = value;
    onChange(serializeTable(next));
  };

  return (
    <div className="wiki-table-editor">
      <div
        className="wiki-table-grid"
        style={{ "--table-columns": rows[0].length }}
      >
        {rows.map((row, rowIndex) => row.map((cell, columnIndex) => (
          <input
            key={`${rowIndex}-${columnIndex}`}
            aria-label={`표 ${rowIndex + 1}행 ${columnIndex + 1}열`}
            value={cell}
            onChange={(event) =>
              updateCell(rowIndex, columnIndex, event.target.value)
            }
          />
        )))}
      </div>
      <div className="wiki-table-actions">
        <button
          type="button"
          onClick={() =>
            onChange(serializeTable([...rows, rows[0].map(() => "")]))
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

  return (
    <article className="spring-learning-page spring-wiki-editor">
      <header>
        <span>위키 문서 편집</span>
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
            className="wiki-edit-block"
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => reorder(block.id)}
          >
            <button
              type="button"
              draggable
              aria-label="블록 이동"
              onDragStart={() => setDraggedId(block.id)}
            >
              <GripVertical size={16} />
            </button>
            <div className="wiki-block-fields">
              <select
                aria-label="블록 유형"
                value={block.type}
                onChange={(event) =>
                  onBlocksChange(blocks.map((candidate) =>
                    candidate.id === block.id
                      ? {
                          ...candidate,
                          type: event.target.value,
                          content:
                            event.target.value === "table"
                              ? "제목 1\t제목 2\n내용 1\t내용 2"
                              : event.target.value === "source"
                                ? "\nhttps://"
                                : candidate.content,
                        }
                      : candidate
                  ))
                }
              >
                {WIKI_BLOCK_TYPES.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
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
            <option key={value} value={value}>{label}</option>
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
                content:
                  newBlockType === "table"
                    ? "제목 1\t제목 2\n내용 1\t내용 2"
                    : newBlockType === "source"
                      ? "\nhttps://"
                      : "",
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

function ReadDocument({
  document,
  documents,
  onSelectDocument,
  onOpenPractice,
}) {
  const [sourceMessage, setSourceMessage] = useState("");
  let sourceIndex = 0;
  const courseDocuments = documents
    .filter((candidate) => candidate.kind === "course")
    .sort((left, right) => left.order - right.order);
  const currentIndex = courseDocuments.findIndex((candidate) => candidate.id === document.id);
  const previous = currentIndex > 0 ? courseDocuments[currentIndex - 1] : null;
  const next =
    currentIndex >= 0 && currentIndex < courseDocuments.length - 1
      ? courseDocuments[currentIndex + 1]
      : null;
  const documentPractices = practiceSteps.filter((step) => step.pageId === document.id);
  const openExternal = async (url) => {
    try {
      await appService.openExternal(url);
    } catch {
      setSourceMessage("외부 링크를 열지 못했습니다. URL을 복사해 다시 시도해 주세요.");
    }
  };

  return (
    <article className="spring-learning-page">
      <header>
        <span>{document.chapterLabel ?? (document.readOnly ? "Spring Boot 실습 코스" : "내 위키 문서")}</span>
        <h1>{document.title}</h1>
        {document.readingMinutes ? (
          <small className="course-reading-time">
            <Clock3 size={14} aria-hidden="true" />
            약 {document.readingMinutes}분
          </small>
        ) : null}
      </header>
      {document.objective ? (
        <aside className="spring-objective">
          <CheckCircle2 size={18} aria-hidden="true" />
          <p><strong>이 페이지에서 이해할 내용</strong>{document.objective}</p>
        </aside>
      ) : null}
      {document.blocks.map((block) => {
        if (block.id.startsWith("practice-note-")) {
          return (
            <aside className="saved-practice-note" key={block.id}>
              <span><CheckCircle2 size={15} /> 실습에서 확인한 내용</span>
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
                  <tr>{rows[0].map((cell, index) => <th key={index}>{cell}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.slice(1).map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, columnIndex) => <td key={columnIndex}>{cell}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          );
        }
        if (block.type === "source") {
          const source = parseSourceContent(block.content);
          const firstSource = sourceIndex === 0;
          sourceIndex += 1;
          return (
            <aside
              className="wiki-source-block"
              id={firstSource ? "wiki-sources" : undefined}
              key={block.id}
            >
              <strong>{source.title || "출처"}</strong>
              <code>{source.url}</code>
              <a
                href={source.url}
                onClick={(event) => {
                  event.preventDefault();
                  void openExternal(source.url);
                }}
              >
                열기
              </a>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(source.url);
                    setSourceMessage("출처 URL을 복사했습니다.");
                  } catch {
                    setSourceMessage("출처 URL을 복사하지 못했습니다.");
                  }
                }}
              >
                URL 복사
              </button>
            </aside>
          );
        }
        if (block.type === "image") {
          return (
            <figure key={block.id} className="course-image">
              <img src={block.content} alt="Spring Initializr 프로젝트 설정 화면" />
              <figcaption>Spring Initializr에서 실습 프로젝트 설정을 확인합니다.</figcaption>
            </figure>
          );
        }
        const heading = block.type === "heading" ? headingDetails(block.content) : null;
        const matchingPractices = heading
          ? documentPractices.filter((step) =>
              heading.text.includes(step.sectionHeading) ||
              step.sectionHeading.includes(heading.text),
            )
          : [];
        return (
          <section
            key={block.id}
            id={block.type === "heading" ? block.id : undefined}
            className={heading ? "course-heading-section" : "course-content-section"}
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
                    <pre><code>{code.source}</code></pre>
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
      {sourceMessage ? <p role="status">{sourceMessage}</p> : null}
      <footer className="spring-wiki-page-footer">
        {previous ? (
          <button type="button" onClick={() => onSelectDocument(previous.id)}>
            ← {previous.title}
          </button>
        ) : <span />}
        {next ? (
          <button type="button" onClick={() => onSelectDocument(next.id)}>
            {next.title} →
          </button>
        ) : <span />}
      </footer>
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
  const editMode = documentMode === "edit";
  const readOnly = document?.readOnly === true;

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
      globalThis.document.querySelector(".reading-canvas")?.scrollTo({ top: 0 });
    }, 0);
  };

  const select = async (documentId) => {
    if (documentId === document?.id || !confirmDiscard()) return;
    const selected = await onSelectDocument(documentId);
    if (selected) {
      onDocumentModeChange("read");
      scrollReadingCanvasToTop();
    }
  };

  const create = async () => {
    if (!confirmDiscard()) return;
    const created = await onCreateDocument();
    if (created) onDocumentModeChange("edit");
  };

  const importMarkdown = async (file) => {
    if (!confirmDiscard()) return;
    if (!file.name.toLowerCase().endsWith(".md") || file.size > MAX_MARKDOWN_BYTES) {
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
      !window.confirm(`“${document.title}” 문서를 삭제할까요? 이 작업은 되돌릴 수 없습니다.`)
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
    if (!document || !confirmDiscard()) return;
    const clonedBlocks = document.blocks
      .filter((block) => !block.id.startsWith("practice-note-"))
      .map((block) => ({
        id: crypto.randomUUID(),
        type: block.type === "image" ? "source" : block.type,
        content:
          block.type === "image"
            ? `강의 이미지\n${block.content}`
            : block.type === "heading"
              ? headingDetails(block.content).text
              : block.content,
      }));
    const created = await onCreateDocument(`${document.title} · 내 문서`, clonedBlocks);
    if (created) onDocumentModeChange("edit");
  };

  return (
    <div className="spring-wiki-shell">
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
        hasPractice={(document?.practiceUnitIds?.length ?? 0) > 0}
        sourceCount={document?.blocks.filter((block) => block.type === "source").length ?? 0}
        onOpenSources={() =>
          globalThis.document
            .getElementById("wiki-sources")
            ?.scrollIntoView({ block: "start" })
        }
      />
      <WikiToc
        documents={documents}
        bookTitle={bookTitle}
        activeDocument={document}
        documentId={document?.id}
        onSelect={select}
        onCreate={create}
        onImport={importMarkdown}
        importMessage={importMessage}
        query={query}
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
