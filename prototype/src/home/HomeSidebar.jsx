import { BookOpen, Home } from "lucide-react";

const primaryItems = [
  { id: "home", label: "홈", icon: Home },
  { id: "books", label: "내 학습서", icon: BookOpen },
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
    </aside>
  );
}
