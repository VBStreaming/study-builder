import {
  ChevronDown,
  File,
  FileCode2,
  FolderOpen,
} from "lucide-react";
import { fileTree } from "./practiceData.js";

export function ProjectFileTree({ selectedFile, onSelectFile, modified }) {
  return (
    <aside className="project-file-tree" aria-label="프로젝트 파일">
      <div className="file-tree-heading">
        <span>SPRING-STUDY-BOARD</span>
        <button type="button" aria-label="프로젝트 폴더 접기">
          <ChevronDown size={14} />
        </button>
      </div>
      <nav aria-label="프로젝트 파일 트리">
        {fileTree.map((item) => {
          const Icon =
            item.kind === "folder"
              ? FolderOpen
              : item.kind === "java"
                ? FileCode2
                : File;
          return (
            <button
              key={item.id}
              type="button"
              className={selectedFile === item.id ? "selected" : ""}
              style={{ "--tree-depth": item.depth }}
              onClick={() => item.kind !== "folder" && onSelectFile(item.id)}
              title={item.label}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{item.label}</span>
              {modified && item.id === "controller" ? (
                <i aria-label="수정됨">M</i>
              ) : null}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
