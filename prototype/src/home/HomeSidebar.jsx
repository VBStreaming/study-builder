import {
  Archive,
  BookOpen,
  CircleHelp,
  FileText,
  FolderOpen,
  Home,
  MessageCircleQuestion,
  Settings,
} from "lucide-react";

const primaryItems = [
  { id: "home", label: "홈", icon: Home },
  { id: "books", label: "내 학습서", icon: BookOpen },
  { id: "questions", label: "질문", icon: MessageCircleQuestion },
  { id: "notes", label: "노트", icon: FileText },
  { id: "sources", label: "자료", icon: FolderOpen },
  { id: "archive", label: "보관함", icon: Archive },
];

export function HomeSidebar({ selected, onSelect }) {
  return (
    <aside className="home-sidebar" aria-label="홈 탐색">
      <nav>
        {primaryItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={selected === id ? "selected" : ""}
            aria-current={selected === id ? "page" : undefined}
            onClick={() => onSelect(id)}
          >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="home-sidebar-footer">
        <button type="button">
          <CircleHelp size={18} aria-hidden="true" />
          <span>도움말</span>
        </button>
        <button type="button">
          <Settings size={18} aria-hidden="true" />
          <span>설정</span>
        </button>
      </div>
    </aside>
  );
}
