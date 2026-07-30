import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  CircleHelp,
  GripVertical,
  History,
  Link2,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  ActionButton,
  BookIdentity,
  IconAction,
  SearchField,
  SegmentedControl,
} from "../ui/UiPrimitives.jsx";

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
}) {
  const [query, setQuery] = useState("");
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
        <IconAction label="새 위키 문서" onClick={onCreate}>
          <Plus size={15} />
        </IconAction>
      </div>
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
  const regular = document.blocks.filter(
    (block) => !block.id.startsWith("practice-note-"),
  );
  const notes = document.blocks.filter((block) =>
    block.id.startsWith("practice-note-"),
  );
  const springController = document.id === "spring-controller";

  if (!springController) {
    return (
      <article className="spring-learning-page">
        <header>
          <span>위키 문서</span>
          <h1>{document.title}</h1>
        </header>
        {document.blocks.map((block) => (
          <section key={block.id}>
            {block.type === "heading" ? (
              <h2>{block.content}</h2>
            ) : block.type === "code" ? (
              <pre><code>{block.content}</code></pre>
            ) : (
              <p>{block.content}</p>
            )}
          </section>
        ))}
      </article>
    );
  }

  return (
    <article className="spring-learning-page">
      <header>
        <span>04 · Controller 만들기</span>
        <h1>{document.title.replace(/^04-2\.\s*/, "")}</h1>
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
        <p>{regular[0]?.content}</p>
      </section>
      <section id="mapping">
        <h2>요청 경로와 매핑</h2>
        <p>{regular[1]?.content}</p>
        <pre><code>{`@PostMapping("/posts")
public ResponseEntity<PostResponse> create(
    @RequestBody PostCreateRequest request
) { ... }`}</code></pre>
        {notes.map((note) => (
          <aside className="saved-practice-note" key={note.id}>
            <span><CheckCircle2 size={15} /> 실습에서 확인한 내용</span>
            <p>{note.content}</p>
            <small>실습 단계 3 · PostControllerTest · 저장됨</small>
          </aside>
        ))}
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
