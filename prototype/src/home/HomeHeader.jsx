import { Bell, ChevronDown, Plus } from "lucide-react";
import {
  ActionButton,
  BookIdentity,
  IconAction,
  SearchField,
} from "../ui/UiPrimitives.jsx";

export function HomeHeader({ query, onQueryChange }) {
  return (
    <header className="home-header">
      <BookIdentity />
      <SearchField
        value={query}
        onChange={onQueryChange}
        label="학습서와 질문 검색"
        placeholder="학습서와 질문 검색"
        shortcut="⌘ K"
      />
      <div className="home-header-actions">
        <ActionButton icon={Plus}>새 학습서</ActionButton>
        <IconAction label="알림">
          <Bell size={17} />
        </IconAction>
        <button type="button" className="profile-button">
          <span aria-hidden="true">승</span>
          <strong>승민님</strong>
          <ChevronDown size={14} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
