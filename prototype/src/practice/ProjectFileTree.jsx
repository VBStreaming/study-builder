import {
  File,
  FileCode2,
  FilePlus2,
  Folder,
  FolderPlus,
  FolderOpen,
  HardDrive,
  PenLine,
  Trash2,
} from "lucide-react";

function fileIcon(entry) {
  if (entry.kind === "directory") return Folder
  return /\.(?:c|cpp|cts|go|java|js|jsx|kt|mts|py|rs|ts|tsx)$/u.test(entry.name)
    ? FileCode2
    : File
}

export function ProjectFileTree({
  grant,
  entries,
  selectedPath,
  dirtyPath,
  pending,
  onConnect,
  onSelect,
  onCreateFile,
  onCreateDirectory,
  onRename,
  onTrash,
  query = "",
}) {
  const selectedEntry = entries.find((entry) => entry.relativePath === selectedPath)
  const normalizedQuery = query.trim().toLowerCase()
  const visibleEntries = normalizedQuery
    ? entries.filter((entry) =>
        entry.relativePath.toLowerCase().includes(normalizedQuery)
      )
    : entries

  return (
    <aside className="project-file-tree" aria-label="프로젝트 파일">
      <div className="file-tree-heading">
        <span title={grant?.name}>{grant?.rootName?.toUpperCase() ?? "WORKSPACE"}</span>
        <button type="button" aria-label="작업공간 폴더 선택" onClick={onConnect}>
          <HardDrive size={14} />
        </button>
      </div>
      <div className="file-tree-actions" role="toolbar" aria-label="파일 작업">
        <button type="button" aria-label="새 파일" disabled={!grant || pending} onClick={onCreateFile}>
          <FilePlus2 size={14} />
        </button>
        <button type="button" aria-label="새 폴더" disabled={!grant || pending} onClick={onCreateDirectory}>
          <FolderPlus size={14} />
        </button>
        <button type="button" aria-label="이름 변경" disabled={!selectedEntry || pending} onClick={() => onRename(selectedEntry)}>
          <PenLine size={14} />
        </button>
        <button type="button" aria-label="휴지통으로 이동" disabled={!selectedEntry || pending} onClick={() => onTrash(selectedEntry)}>
          <Trash2 size={14} />
        </button>
      </div>
      <nav aria-label="프로젝트 파일 트리">
        {!grant ? (
          <button type="button" className="file-tree-empty" onClick={onConnect}>
            <FolderOpen size={14} />
            <span>실습 폴더 선택</span>
          </button>
        ) : null}
        {grant && entries.length === 0 ? (
          <p className="file-tree-message">폴더가 비어 있습니다.</p>
        ) : null}
        {grant && entries.length > 0 && visibleEntries.length === 0 ? (
          <p className="file-tree-message">일치하는 파일이 없습니다.</p>
        ) : null}
        {visibleEntries.map((entry) => {
          const Icon = fileIcon(entry)
          return (
            <button
              key={entry.relativePath}
              type="button"
              className={selectedPath === entry.relativePath ? "selected" : ""}
              style={{ "--tree-depth": entry.depth }}
              onClick={() => onSelect(entry)}
              title={entry.relativePath}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{entry.name}</span>
              {dirtyPath === entry.relativePath ? (
                <i aria-label="수정됨">M</i>
              ) : null}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
