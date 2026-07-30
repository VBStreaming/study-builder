import {
  ArrowLeft,
  CircleHelp,
  History,
  Link2,
  MoreHorizontal,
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
  onOpenEnvironment,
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
        disabled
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
        <IconAction label="출처 기능은 준비 중입니다" disabled><Link2 size={17} /></IconAction>
        <IconAction label="질문 기능은 AI 제공자 연결 후 사용할 수 있습니다" disabled><CircleHelp size={17} /></IconAction>
        <StatusLabel tone={environmentStatus === "ready" ? statusTone : "neutral"}>
          {statusText}
        </StatusLabel>
        <IconAction label="개발 환경 점검" onClick={onOpenEnvironment}>
          <Wrench size={17} />
        </IconAction>
        <IconAction label="패널 구성 초기화" onClick={onResetLayout}>
          <PanelTop size={17} />
        </IconAction>
        <IconAction label="수정 기록 기능은 준비 중입니다" disabled><History size={17} /></IconAction>
        <IconAction
          label="AI 제공자 설정"
          onClick={() => setProviderSettingsOpen(true)}
        >
          <Settings size={17} />
        </IconAction>
        <IconAction label="추가 기능은 준비 중입니다" disabled><MoreHorizontal size={18} /></IconAction>
      </nav>
      {providerSettingsOpen ? (
        <ProviderSettingsDialog onClose={() => setProviderSettingsOpen(false)} />
      ) : null}
    </header>
  );
}
