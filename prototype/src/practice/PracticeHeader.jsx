import {
  PanelTop,
  Settings,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { ProviderSettingsDialog } from "../settings/ProviderSettingsDialog.jsx";
import { CourseWorkspaceHeader } from "../wiki/CourseWorkspaceHeader.jsx";
import {
  IconAction,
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
    <CourseWorkspaceHeader
      className="practice-header"
      bookTitle="SpringBoot를 이용한 백엔드 서비스 만들기"
      mode="practice"
      onModeChange={(mode, event) => mode === "wiki" && onOpenWiki(event)}
      query={query}
      onQueryChange={onQueryChange}
      searchLabel="프로젝트 파일 검색"
      searchPlaceholder="프로젝트 파일 검색"
      searchDisabled={!workspaceConnected}
      onHome={onHome}
      overlay={
        providerSettingsOpen ? (
          <ProviderSettingsDialog onClose={() => setProviderSettingsOpen(false)} />
        ) : null
      }
    >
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
    </CourseWorkspaceHeader>
  );
}
