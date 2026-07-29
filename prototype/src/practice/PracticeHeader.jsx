import {
  ArrowLeft,
  CircleHelp,
  History,
  Link2,
  MoreHorizontal,
  PanelTop,
  Settings,
} from "lucide-react";
import { useState } from "react";
import { ProviderSettingsDialog } from "../settings/ProviderSettingsDialog.jsx";
import {
  BookIdentity,
  IconAction,
  SearchField,
  SegmentedControl,
  StatusLabel,
} from "../ui/UiPrimitives.jsx";

export function PracticeHeader({
  testState,
  onHome,
  onOpenWiki,
  onResetLayout,
  focusMode,
  onFocusModeChange,
}) {
  const [providerSettingsOpen, setProviderSettingsOpen] = useState(false);
  const statusTone =
    testState === "failed"
      ? "error"
      : testState === "passed"
        ? "success"
        : "neutral";
  const statusText =
    testState === "failed"
      ? "테스트 실패"
      : testState === "passed"
        ? "테스트 통과"
        : "폴더 연결됨";

  return (
    <header className="practice-header">
      <div className="practice-header-book">
        <IconAction label="홈으로" onClick={onHome}>
          <ArrowLeft size={18} />
        </IconAction>
        <BookIdentity title="Spring Boot로 REST API 만들기" compact />
      </div>
      <SegmentedControl
        value="practice"
        onChange={(value) => value === "wiki" && onOpenWiki()}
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
      />
      <SegmentedControl
        value={focusMode}
        onChange={onFocusModeChange}
        label="집중 모드"
        options={[
          { value: "balanced", label: "균형" },
          { value: "code", label: "코드" },
          { value: "guide", label: "가이드" },
        ]}
      />
      <nav className="practice-header-actions" aria-label="학습서 도구">
        <IconAction label="출처"><Link2 size={17} /></IconAction>
        <IconAction label="질문"><CircleHelp size={17} /></IconAction>
        <StatusLabel tone={statusTone}>{statusText}</StatusLabel>
        <IconAction label="패널 구성 초기화" onClick={onResetLayout}>
          <PanelTop size={17} />
        </IconAction>
        <IconAction label="수정 기록"><History size={17} /></IconAction>
        <IconAction
          label="AI 제공자 설정"
          onClick={() => setProviderSettingsOpen(true)}
        >
          <Settings size={17} />
        </IconAction>
        <IconAction label="더보기"><MoreHorizontal size={18} /></IconAction>
      </nav>
      {providerSettingsOpen ? (
        <ProviderSettingsDialog onClose={() => setProviderSettingsOpen(false)} />
      ) : null}
    </header>
  );
}
