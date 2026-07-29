import {
  Bell,
  BookOpen,
  Play,
  Plus,
  RotateCcw,
} from "lucide-react";
import {
  ActionButton,
  BookIdentity,
  IconAction,
  SearchField,
  SegmentedControl,
  StatusLabel,
} from "./UiPrimitives.jsx";

export function ComponentShowcase() {
  return (
    <main className="showcase">
      <header>
        <BookIdentity />
        <div>
          <span>Primitive showcase</span>
          <h1>Study Builder 상호작용 기준</h1>
        </div>
      </header>

      <section>
        <h2>Actions</h2>
        <div className="showcase-row">
          <ActionButton tone="primary" icon={Play}>테스트 실행</ActionButton>
          <ActionButton icon={Plus}>새 학습서</ActionButton>
          <ActionButton tone="ghost" icon={RotateCcw}>다시 실행</ActionButton>
          <ActionButton disabled>비활성</ActionButton>
          <IconAction label="알림"><Bell size={17} /></IconAction>
        </div>
      </section>

      <section>
        <h2>Navigation and search</h2>
        <div className="showcase-row">
          <SegmentedControl
            value="practice"
            onChange={() => {}}
            label="작업공간"
            options={[
              { value: "wiki", label: "위키" },
              { value: "practice", label: "학습" },
            ]}
          />
          <SearchField
            value=""
            onChange={() => {}}
            label="학습서 검색"
            placeholder="학습서와 질문 검색"
            shortcut="⌘ K"
          />
        </div>
      </section>

      <section>
        <h2>Status and document rows</h2>
        <div className="showcase-row">
          <StatusLabel tone="success">연결됨</StatusLabel>
          <StatusLabel tone="warning">승인 대기</StatusLabel>
          <StatusLabel tone="error">테스트 실패</StatusLabel>
          <StatusLabel>3 / 5</StatusLabel>
        </div>
        <button type="button" className="showcase-document-row">
          <span className="showcase-book-edge" />
          <BookOpen size={18} aria-hidden="true" />
          <span>
            <strong>Spring Boot로 REST API 만들기</strong>
            <small>04-2. Controller에서 요청 받기</small>
          </span>
        </button>
      </section>
    </main>
  );
}
