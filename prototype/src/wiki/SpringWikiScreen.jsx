import {
  ArrowLeft,
  CheckCircle2,
  CircleHelp,
  FileUp,
  GripVertical,
  History,
  Link2,
  MoreHorizontal,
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

const MAX_MARKDOWN_BYTES = 1024 * 1024;

function WikiHeader({
  editMode,
  onEditModeChange,
  onHome,
  onOpenPractice,
}) {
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
        disabled
      />
      <nav className="spring-wiki-actions" aria-label="학습서 도구">
        <IconAction label="출처 기능은 준비 중입니다" disabled><Link2 size={17} /></IconAction>
        <IconAction label="질문 기능은 AI 제공자 연결 후 사용할 수 있습니다" disabled><CircleHelp size={17} /></IconAction>
        <IconAction label="수정 기록 기능은 준비 중입니다" disabled><History size={17} /></IconAction>
        <SegmentedControl
          value={editMode ? "edit" : "read"}
          onChange={(value) => onEditModeChange(value === "edit")}
          label="문서 상태"
          options={[
            { value: "read", label: "읽기" },
            { value: "edit", label: "편집" },
          ]}
        />
        <IconAction label="추가 기능은 준비 중입니다" disabled><MoreHorizontal size={18} /></IconAction>
      </nav>
    </header>
  );
}

function WikiToc({
  documents,
  documentId,
  onSelect,
  onCreate,
  onImport,
  importMessage,
}) {
  const [query, setQuery] = useState("");
  const importInput = useRef(null);
  const filtered = documents.filter((document) =>
    document.title.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <aside className="spring-wiki-toc" aria-label="학습서 목차">
      <div className="spring-toc-heading">
        <span>나의 학습서</span>
        <strong>Spring Boot로 REST API 만들기</strong>
      </div>
      <label className="spring-toc-search">
        <Search size={15} />
        <input
          aria-label="목차 검색"
          placeholder="목차 검색"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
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
        {filtered.map((document) => (
          <button
            key={document.id}
            type="button"
            className={document.id === documentId ? "current" : ""}
            aria-current={document.id === documentId ? "page" : undefined}
            onClick={() => onSelect(document.id)}
          >
            {document.title}
          </button>
        ))}
        {filtered.length === 0 ? <p>일치하는 문서가 없습니다.</p> : null}
      </nav>
    </aside>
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
            <textarea
              aria-label="블록 내용"
              value={typeof block.content === "string" ? block.content : ""}
              onChange={(event) => updateBlock(block.id, event.target.value)}
            />
          </div>
        ))}
      </div>
      <ActionButton
        icon={Plus}
        onClick={() =>
          onBlocksChange([
            ...blocks,
            { id: crypto.randomUUID(), type: "paragraph", content: "" },
          ])
        }
      >
        문단 추가
      </ActionButton>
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

function ReadDocument({ document, onOpenPractice }) {
  const outline = document.blocks.filter((block) => block.type === "heading");

  return (
    <article className="spring-learning-page">
      <header>
        <span>위키 문서</span>
        <h1>{document.title}</h1>
        {outline.length > 0 ? (
          <nav className="spring-outline" aria-label="이 페이지의 목차">
            <span>목차</span>
            {outline.map((block) => (
              <a key={block.id} href={`#${block.id}`}>{block.content}</a>
            ))}
          </nav>
        ) : null}
      </header>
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
        return (
          <section
            key={block.id}
            id={block.type === "heading" ? block.id : undefined}
          >
            {block.type === "heading" ? (
              <h2>{block.content}</h2>
            ) : block.type === "code" ? (
              <pre><code>{block.content}</code></pre>
            ) : (
              <p>{block.content}</p>
            )}
          </section>
        );
      })}
      <footer className="spring-wiki-page-footer">
        <button type="button" onClick={onOpenPractice}>
          학습 모드에서 실습하기 →
        </button>
      </footer>
    </article>
  );
}

export function SpringWikiScreen({
  document,
  documents,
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
  const editMode = documentMode === "edit";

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

  const select = async (documentId) => {
    if (documentId === document?.id || !confirmDiscard()) return;
    const selected = await onSelectDocument(documentId);
    if (selected) onDocumentModeChange("read");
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

  return (
    <div className="spring-wiki-shell">
      <WikiHeader
        editMode={editMode}
        onEditModeChange={changeEditMode}
        onHome={onHome}
        onOpenPractice={onOpenPractice}
      />
      <WikiToc
        documents={documents}
        documentId={document?.id}
        onSelect={select}
        onCreate={create}
        onImport={importMarkdown}
        importMessage={importMessage}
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
        ) : editMode ? (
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
          <ReadDocument document={document} onOpenPractice={onOpenPractice} />
        )}
      </main>
    </div>
  );
}
