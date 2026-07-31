import {
  ChevronDown,
  ChevronRight,
  ChevronsUp,
  Copy,
  File,
  FileCode2,
  FilePlus2,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  HardDrive,
  MoreHorizontal,
  PenLine,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  describeJavaFile,
  isJavaFilePath,
  JAVA_TEMPLATE_OPTIONS,
} from "./java-file-template.js";
import {
  ancestorPaths,
  buildVisibleFileRows,
  inlineActionLocation,
  joinRelativePath,
  pathParent,
} from "./file-tree-model.js";

function filePresentation(entry, expanded) {
  if (entry.kind === "directory") {
    return {
      Icon: expanded ? FolderOpen : Folder,
      className: "directory",
    };
  }
  const extension = entry.name.split(".").at(-1)?.toLowerCase() ?? "";
  if (["java", "kt", "kts", "gradle", "c", "cpp", "go", "js", "jsx", "ts", "tsx", "py", "rs"].includes(extension)) {
    return { Icon: FileCode2, className: `code ext-${extension}` };
  }
  if (["md", "txt", "properties", "yaml", "yml", "xml", "json"].includes(extension)) {
    return { Icon: FileText, className: `text ext-${extension}` };
  }
  return { Icon: File, className: `file ext-${extension || "none"}` };
}

function InlineTreeEditor({
  action,
  depth,
  pending,
  onConfirm,
  onCancel,
}) {
  const location = inlineActionLocation(action);
  const [value, setValue] = useState(location?.initialName ?? "");
  const [template, setTemplate] = useState(action.template ?? "auto");
  const [message, setMessage] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    const dot = action.type === "create-file" || action.type === "rename"
      ? value.lastIndexOf(".")
      : -1;
    input.setSelectionRange(0, dot > 0 ? dot : value.length);
  }, [action.type]);

  if (!location) return null;

  const candidatePath = joinRelativePath(location.parentPath, value.trim());
  const javaFile = action.type === "create-file" && isJavaFilePath(candidatePath);
  const javaDescription = javaFile
    ? describeJavaFile(candidatePath, template)
    : null;

  const submit = () => {
    const name = value.trim();
    if (!name) {
      setMessage("이름을 입력하세요.");
      return;
    }
    if (name.includes("/") || name.includes("\\")) {
      setMessage("현재 위치의 이름만 입력하세요.");
      return;
    }
    const relativePath = joinRelativePath(location.parentPath, name);
    if (action.type === "create-file") {
      void onConfirm({ relativePath, template });
    } else {
      void onConfirm(relativePath);
    }
  };

  const Icon = action.type === "create-directory" ? FolderPlus : FilePlus2;
  return (
    <div
      className="vscode-tree-inline-row"
      style={{ "--explorer-depth": depth }}
      role="treeitem"
      aria-label={action.type === "rename" ? "이름 변경" : "새 항목"}
    >
      <span className="vscode-tree-twistie" />
      <Icon size={15} aria-hidden="true" />
      <div>
        <input
          ref={inputRef}
          value={value}
          disabled={pending}
          aria-label={action.type === "rename" ? "새 이름" : "항목 이름"}
          onChange={(event) => {
            setValue(event.target.value);
            setMessage("");
          }}
          onBlur={(event) => {
            if (event.relatedTarget?.closest?.(".vscode-tree-inline-row")) return;
            onCancel();
          }}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === "Escape") {
              event.preventDefault();
              onCancel();
            }
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
        />
        {javaFile ? (
          <>
            <select
              value={template}
              disabled={pending}
              aria-label="Java 파일 유형"
              onChange={(event) => setTemplate(event.target.value)}
            >
              {JAVA_TEMPLATE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {javaDescription ? (
              <small className="vscode-java-template-preview">
                {javaDescription.templateLabel} · {javaDescription.packageName ?? "기본 package"}
              </small>
            ) : null}
          </>
        ) : null}
        {message ? <small className="vscode-inline-error" role="alert">{message}</small> : null}
      </div>
      <button type="button" aria-label="취소" onClick={onCancel}>
        <X size={13} />
      </button>
    </div>
  );
}

function ExplorerContextMenu({
  menu,
  onClose,
  onCreateFile,
  onCreateDirectory,
  onRename,
  onTrash,
  onCopyPath,
  onRefresh,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const close = (event) => {
      if (!ref.current?.contains(event.target)) onClose();
    };
    const escape = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", escape);
    };
  }, [onClose]);

  if (!menu) return null;
  const entry = menu.entry;
  return (
    <div
      ref={ref}
      className="vscode-explorer-context-menu"
      role="menu"
      style={{ left: menu.x, top: menu.y }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <button type="button" role="menuitem" onClick={() => { onCreateFile(entry); onClose(); }}>
        <FilePlus2 size={14} /> 새 파일
      </button>
      <button type="button" role="menuitem" onClick={() => { onCreateDirectory(entry); onClose(); }}>
        <FolderPlus size={14} /> 새 폴더
      </button>
      {entry ? <div role="separator" /> : null}
      {entry ? (
        <button type="button" role="menuitem" onClick={() => { onRename(entry); onClose(); }}>
          <PenLine size={14} /> 이름 변경 <kbd>F2</kbd>
        </button>
      ) : null}
      {entry ? (
        <button type="button" role="menuitem" onClick={() => { onCopyPath(entry.relativePath); onClose(); }}>
          <Copy size={14} /> 상대 경로 복사
        </button>
      ) : null}
      {entry ? (
        <button className="danger" type="button" role="menuitem" onClick={() => { onTrash(entry); onClose(); }}>
          <Trash2 size={14} /> 휴지통으로 이동
        </button>
      ) : null}
      <div role="separator" />
      <button type="button" role="menuitem" onClick={() => { void onRefresh(); onClose(); }}>
        <RefreshCw size={14} /> 새로 고침
      </button>
    </div>
  );
}

export function ProjectFileTree({
  grant,
  entries,
  selectedPath,
  dirtyPath,
  pending,
  action,
  onActionConfirm,
  onActionCancel,
  onConnect,
  onSelect,
  onCreateFile,
  onCreateDirectory,
  onRename,
  onTrash,
  onRefresh,
  query = "",
}) {
  const [expandedPaths, setExpandedPaths] = useState(() => new Set());
  const [rootExpanded, setRootExpanded] = useState(true);
  const [contextMenu, setContextMenu] = useState(null);
  const [copiedMessage, setCopiedMessage] = useState("");
  const knownDirectories = useRef(new Set());
  const treeRef = useRef(null);

  useEffect(() => {
    setExpandedPaths((current) => {
      const next = new Set(current);
      let changed = false;
      for (const entry of entries) {
        if (entry.kind !== "directory" || knownDirectories.current.has(entry.relativePath)) continue;
        knownDirectories.current.add(entry.relativePath);
        if (pathParent(entry.relativePath) === "") {
          next.add(entry.relativePath);
          changed = true;
        }
      }
      return changed ? next : current;
    });
  }, [entries]);

  useEffect(() => {
    if (!selectedPath) return;
    setExpandedPaths((current) => {
      const next = new Set(current);
      let changed = false;
      for (const path of ancestorPaths(selectedPath)) {
        if (!next.has(path)) {
          next.add(path);
          changed = true;
        }
      }
      return changed ? next : current;
    });
  }, [selectedPath]);

  const inlineLocation = inlineActionLocation(action);
  useEffect(() => {
    if (!inlineLocation?.parentPath) return;
    setExpandedPaths((current) => {
      if (current.has(inlineLocation.parentPath)) return current;
      const next = new Set(current);
      next.add(inlineLocation.parentPath);
      return next;
    });
    setRootExpanded(true);
  }, [inlineLocation?.parentPath]);

  const visibleRows = useMemo(
    () => rootExpanded
      ? buildVisibleFileRows(entries, expandedPaths, query)
      : [],
    [entries, expandedPaths, query, rootExpanded],
  );
  const selectedEntry = entries.find((entry) => entry.relativePath === selectedPath) ?? null;

  const toggleDirectory = (entry, force) => {
    if (entry.kind !== "directory") return;
    setExpandedPaths((current) => {
      const next = new Set(current);
      const shouldOpen = force ?? !next.has(entry.relativePath);
      if (shouldOpen) next.add(entry.relativePath);
      else next.delete(entry.relativePath);
      return next;
    });
  };

  const copyPath = async (relativePath) => {
    try {
      await navigator.clipboard.writeText(relativePath);
      setCopiedMessage(`${relativePath} 경로를 복사했습니다.`);
    } catch {
      setCopiedMessage("상대 경로를 복사하지 못했습니다.");
    }
  };

  const focusRow = (relativePath) => {
    const row = Array.from(
      treeRef.current?.querySelectorAll("[data-tree-path]") ?? [],
    ).find((candidate) => candidate.dataset.treePath === relativePath);
    row?.focus();
  };

  const handleRowKeyDown = (event, row) => {
    const entry = row.entry;
    if (event.key === "F2") {
      event.preventDefault();
      onRename(entry);
      return;
    }
    if (event.key === "Delete") {
      event.preventDefault();
      onTrash(entry);
      return;
    }
    if (event.key === "ArrowRight" && entry.kind === "directory" && row.hasChildren) {
      event.preventDefault();
      if (!row.expanded) toggleDirectory(entry, true);
      else {
        const child = visibleRows.find((candidate) =>
          pathParent(candidate.entry.relativePath) === entry.relativePath
        );
        if (child) focusRow(child.entry.relativePath);
      }
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (entry.kind === "directory" && row.expanded) {
        toggleDirectory(entry, false);
      } else {
        const parent = pathParent(entry.relativePath);
        if (parent) focusRow(parent);
      }
      return;
    }
    const command = event.metaKey || event.ctrlKey;
    if (command && event.key.toLowerCase() === "n") {
      event.preventDefault();
      if (event.shiftKey) onCreateDirectory(entry);
      else onCreateFile(entry);
    }
  };

  const renderInlineAfter = (parentPath, depth) =>
    inlineLocation &&
    action?.type !== "rename" &&
    inlineLocation.parentPath === parentPath ? (
      <InlineTreeEditor
        key={`inline-${action.type}-${parentPath}`}
        action={action}
        depth={depth}
        pending={pending}
        onConfirm={onActionConfirm}
        onCancel={onActionCancel}
      />
    ) : null;

  return (
    <aside className="project-file-tree vscode-explorer" aria-label="프로젝트 파일">
      <div className="file-tree-heading vscode-explorer-heading">
        <span>EXPLORER</span>
        <div>
          <button type="button" aria-label="실습 폴더 변경" title="실습 폴더 변경" onClick={onConnect}>
            <HardDrive size={14} />
          </button>
          <button type="button" aria-label="파일 트리 새로 고침" title="새로 고침" disabled={!grant || pending} onClick={() => void onRefresh()}>
            <RefreshCw className={pending ? "spinning" : ""} size={14} />
          </button>
          <button type="button" aria-label="모든 폴더 접기" title="모든 폴더 접기" disabled={!grant} onClick={() => setExpandedPaths(new Set())}>
            <ChevronsUp size={14} />
          </button>
        </div>
      </div>

      <section className="vscode-explorer-root">
        <div className="vscode-explorer-root-row">
          <button
            type="button"
            className="vscode-explorer-root-toggle"
            aria-expanded={rootExpanded}
            onClick={() => setRootExpanded((value) => !value)}
          >
            {rootExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            <strong title={grant?.name}>{grant?.rootName?.toUpperCase() ?? "WORKSPACE"}</strong>
          </button>
          <div className="vscode-explorer-root-actions" role="toolbar" aria-label="파일 작업">
            <button type="button" aria-label="새 파일" title="새 파일" disabled={!grant || pending} onClick={() => onCreateFile(selectedEntry)}>
              <FilePlus2 size={15} />
            </button>
            <button type="button" aria-label="새 폴더" title="새 폴더" disabled={!grant || pending} onClick={() => onCreateDirectory(selectedEntry)}>
              <FolderPlus size={15} />
            </button>
            <button
              type="button"
              aria-label="추가 작업"
              title="추가 작업"
              disabled={!grant}
              onClick={(event) => {
                const x = Math.min(event.clientX, Math.max(8, window.innerWidth - 222));
                const y = Math.min(event.clientY, Math.max(8, window.innerHeight - 300));
                setContextMenu({ x, y, entry: selectedEntry });
              }}
            >
              <MoreHorizontal size={15} />
            </button>
          </div>
        </div>

        <nav
          ref={treeRef}
          role="tree"
          aria-label="프로젝트 파일 트리"
          onContextMenu={(event) => {
            if (event.target instanceof Element && event.target.closest(".vscode-tree-row")) return;
            event.preventDefault();
            const x = Math.min(event.clientX, Math.max(8, window.innerWidth - 222));
            const y = Math.min(event.clientY, Math.max(8, window.innerHeight - 300));
            setContextMenu({ x, y, entry: null });
          }}
        >
          {!grant ? (
            <button type="button" className="file-tree-empty" onClick={onConnect}>
              <FolderOpen size={15} />
              <span>실습 폴더 선택</span>
            </button>
          ) : null}
          {grant && entries.length === 0 ? (
            <p className="file-tree-message">폴더가 비어 있습니다.</p>
          ) : null}
          {grant && entries.length > 0 && visibleRows.length === 0 ? (
            <p className="file-tree-message">일치하는 파일이 없습니다.</p>
          ) : null}
          {renderInlineAfter("", 0)}
          {visibleRows.map((row) => {
            const entry = row.entry;
            const presentation = filePresentation(entry, row.expanded);
            const Icon = presentation.Icon;
            const selected = selectedPath === entry.relativePath;
            const renaming = action?.type === "rename" && action.entry?.relativePath === entry.relativePath;
            return (
              <div key={entry.relativePath}>
                {renaming ? (
                  <InlineTreeEditor
                    action={action}
                    depth={row.depth}
                    pending={pending}
                    onConfirm={onActionConfirm}
                    onCancel={onActionCancel}
                  />
                ) : (
                  <div
                    className={`vscode-tree-row ${selected ? "selected" : ""}`}
                    style={{ "--explorer-depth": row.depth }}
                    role="treeitem"
                    aria-level={row.depth + 1}
                    aria-selected={selected}
                    aria-expanded={entry.kind === "directory" && row.hasChildren ? row.expanded : undefined}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      const x = Math.min(event.clientX, Math.max(8, window.innerWidth - 222));
                      const y = Math.min(event.clientY, Math.max(8, window.innerHeight - 300));
                      setContextMenu({ x, y, entry });
                    }}
                  >
                    <button
                      type="button"
                      className="vscode-tree-main"
                      data-tree-path={entry.relativePath}
                      title={entry.relativePath}
                      onClick={(event) => {
                        if (entry.kind === "directory") toggleDirectory(entry);
                        void onSelect(entry);
                      }}
                      onKeyDown={(event) => handleRowKeyDown(event, row)}
                    >
                      <span className="vscode-tree-twistie">
                        {entry.kind === "directory" && row.hasChildren ? (
                          row.expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />
                        ) : null}
                      </span>
                      <Icon className={`vscode-file-icon ${presentation.className}`} size={15} aria-hidden="true" />
                      <span>{entry.name}</span>
                      {dirtyPath === entry.relativePath ? (
                        <i className="vscode-dirty-marker" aria-label="수정됨">M</i>
                      ) : null}
                    </button>
                    <div className="vscode-tree-row-actions">
                      {entry.kind === "directory" ? (
                        <>
                          <button type="button" aria-label={`${entry.name}에 새 파일`} title="새 파일" onClick={() => onCreateFile(entry)}>
                            <FilePlus2 size={13} />
                          </button>
                          <button type="button" aria-label={`${entry.name}에 새 폴더`} title="새 폴더" onClick={() => onCreateDirectory(entry)}>
                            <FolderPlus size={13} />
                          </button>
                        </>
                      ) : null}
                      <button type="button" aria-label={`${entry.name} 이름 변경`} title="이름 변경 (F2)" onClick={() => onRename(entry)}>
                        <PenLine size={13} />
                      </button>
                      <button type="button" aria-label={`${entry.name} 휴지통으로 이동`} title="휴지통으로 이동" onClick={() => onTrash(entry)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                )}
                {entry.kind === "directory"
                  ? renderInlineAfter(entry.relativePath, row.depth + 1)
                  : null}
              </div>
            );
          })}
        </nav>
      </section>

      <p className="sr-only" role="status">{copiedMessage}</p>
      <ExplorerContextMenu
        menu={contextMenu}
        onClose={() => setContextMenu(null)}
        onCreateFile={onCreateFile}
        onCreateDirectory={onCreateDirectory}
        onRename={onRename}
        onTrash={onTrash}
        onCopyPath={copyPath}
        onRefresh={onRefresh}
      />
    </aside>
  );
}
