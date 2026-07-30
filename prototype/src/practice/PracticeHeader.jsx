import {
  ArrowLeft,
  PanelTop,
  Settings,
  Wrench,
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
  environmentStatus,
  workspaceConnected,
  onOpenEnvironment,
  query,
  onQueryChange,
}) {
  const [providerSettingsOpen, setProviderSettingsOpen] = useState(false);
  const statusTone =
    !workspaceConnected
      ? "neutral"
      : testState === "failed"
      ? "error"
      : testState === "passed"
        ? "success"
        : "neutral";
  const statusText =
    !workspaceConnected
      ? "폴더 선택 필요"
      : testState === "failed"
      ? "테스트 실패"
      : testState === "passed"
        ? "테스트 통과"
        : environmentStatus === "ready"
          ? "환경 준비됨"
          : environmentStatus === "checking"
            ? "환경 확인 중"
            : "환경 점검 필요";

  return (
    <header className="practice-header">
      <div className="practice-header-book">
        <IconAction label="홈으로" onClick={onHome}>
          <ArrowLeft size={18} />
        </IconAction>
        <BookIdentity title="SpringBoot를 이용한 백엔드 서비스 만들기" compact />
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
        value={query}
        onChange={onQueryChange}
        label="책에서 검색"
        placeholder="프로젝트 파일 검색"
        shortcut="⌘ K"
        disabled={!workspaceConnected}
      />
      <SegmentedControl
        value={focusMode}
        onChange={onFocusModeChange}
        label="집중 모드"
        disabled={!workspaceConnected}
        options={[
          { value: "balanced", label: "균형" },
          { value: "code", label: "코드" },
          { value: "guide", label: "가이드" },
        ]}
      />
      <nav className="practice-header-actions" aria-label="학습서 도구">
        <StatusLabel tone={environmentStatus === "ready" ? statusTone : "neutral"}>
          {statusText}
        </StatusLabel>
        <IconAction label="개발 환경 점검" onClick={onOpenEnvironment}>
          <Wrench size={17} />
        </IconAction>
        <IconAction label="패널 구성 초기화" onClick={onResetLayout}>
          <PanelTop size={17} />
        </IconAction>
        <IconAction
          label="AI 제공자 설정"
          onClick={() => setProviderSettingsOpen(true)}
        >
          <Settings size={17} />
        </IconAction>
      </nav>
      {providerSettingsOpen ? (
        <ProviderSettingsDialog onClose={() => setProviderSettingsOpen(false)} />
      ) : null}
    </header>
  );
}
