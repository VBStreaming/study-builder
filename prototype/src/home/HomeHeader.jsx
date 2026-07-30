import {
  BookIdentity,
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
    </header>
  );
}
