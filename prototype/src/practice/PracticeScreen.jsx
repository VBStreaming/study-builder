import { useEffect, useState } from "react";
import { AgentPanel } from "./AgentPanel.jsx";
import { CodeWorkspace } from "./CodeWorkspace.jsx";
import { LearningGuide } from "./LearningGuide.jsx";
import { PracticeHeader } from "./PracticeHeader.jsx";
import { PracticeNavigation } from "./PracticeNavigation.jsx";
import { ProjectFileTree } from "./ProjectFileTree.jsx";
import { ResizeHandle } from "./ResizeHandle.jsx";
import { SaveToWikiPreview } from "./SaveToWikiPreview.jsx";

export function PracticeScreen({
  onHome,
  onOpenWiki,
  onSavedToWiki,
  savedNote,
}) {
  const [selectedFile, setSelectedFile] = useState("controller");
  const [bottomState, setBottomState] = useState("closed");
  const [testState, setTestState] = useState("idle");
  const [agentOpen, setAgentOpen] = useState(false);
  const [agentStage, setAgentStage] = useState("summary");
  const [applied, setApplied] = useState(false);
  const [showSavePreview, setShowSavePreview] = useState(false);
  const [navWidth, setNavWidth] = useState(null);
  const [guideWidth, setGuideWidth] = useState(null);
  const [fileWidth, setFileWidth] = useState(null);
  const [terminalHeight, setTerminalHeight] = useState(null);

  const compact = window.innerWidth <= 1080;
  const medium = window.innerWidth <= 1280;
  const layoutValue = {
    nav: navWidth ?? (compact ? 56 : medium ? 216 : 240),
    guide: guideWidth ?? (compact ? 260 : medium ? 320 : 380),
    file: fileWidth ?? (compact ? 168 : medium ? 176 : 184),
    terminal: terminalHeight ?? 240,
  };
  const layoutStyle = {
    ...(navWidth && { "--practice-nav-width": `${navWidth}px` }),
    ...(guideWidth && { "--guide-width": `${guideWidth}px` }),
    ...(fileWidth && { "--file-tree-width": `${fileWidth}px` }),
    ...(terminalHeight && { "--terminal-height": `${terminalHeight}px` }),
  };

  useEffect(() => {
    if (testState !== "running") return undefined;
    const timer = window.setTimeout(() => {
      setTestState(applied ? "passed" : "failed");
    }, 720);
    return () => window.clearTimeout(timer);
  }, [applied, testState]);

  const requestRun = () => {
    setBottomState("approval");
  };

  const approveRun = () => {
    setBottomState("terminal");
    setTestState("running");
    if (applied) setAgentOpen(false);
  };

  const findCause = () => {
    setAgentOpen(true);
    setAgentStage("summary");
  };

  const applyDiff = () => {
    setApplied(true);
    setAgentStage("applied");
  };

  return (
    <div
      className={`practice-shell ${agentOpen ? "agent-open" : ""}`}
      data-testid="practice-screen"
      style={layoutStyle}
    >
      <PracticeHeader
        testState={testState}
        onHome={onHome}
        onOpenWiki={onOpenWiki}
        onResetLayout={() => {
          setNavWidth(null);
          setGuideWidth(null);
          setFileWidth(null);
          setTerminalHeight(null);
        }}
      />
      <div className="practice-body">
        <PracticeNavigation />
        <ResizeHandle
          label="실습 목록 너비 조절"
          value={layoutValue.nav}
          min={compact ? 56 : 180}
          max={300}
          onResize={setNavWidth}
        />
        {!agentOpen ? (
          <>
            <LearningGuide
              onOpenFile={() => setSelectedFile("controller")}
              onRunTest={requestRun}
            />
            <ResizeHandle
              label="학습 가이드 너비 조절"
              value={layoutValue.guide}
              min={240}
              max={480}
              onResize={setGuideWidth}
            />
          </>
        ) : null}
        <div className="workspace-region">
          <ProjectFileTree
            selectedFile={selectedFile}
            onSelectFile={setSelectedFile}
            modified={applied}
          />
          <ResizeHandle
            label="파일 목록 너비 조절"
            value={layoutValue.file}
            min={144}
            max={280}
            onResize={setFileWidth}
          />
          <CodeWorkspace
            applied={applied}
            bottomState={bottomState}
            testState={testState}
            onApproveRun={approveRun}
            onCancelRun={() => setBottomState("closed")}
            onFindCause={findCause}
            onRunTest={requestRun}
            onSaveNote={() => setShowSavePreview(true)}
            terminalHeight={layoutValue.terminal}
            onTerminalHeightChange={setTerminalHeight}
          />
        </div>
        <AgentPanel
          open={agentOpen}
          stage={agentStage}
          applied={applied}
          onOpen={() => setAgentOpen(true)}
          onClose={() => setAgentOpen(false)}
          onShowHint={() => setAgentStage("hint")}
          onReviewDiff={() => setAgentStage("diff")}
          onApply={applyDiff}
          onCancelDiff={() => setAgentStage("summary")}
          onRerun={requestRun}
        />
      </div>
      {showSavePreview ? (
        <SaveToWikiPreview
          onCancel={() => setShowSavePreview(false)}
          onSave={() => {
            setShowSavePreview(false);
            onSavedToWiki();
          }}
        />
      ) : null}
      {savedNote ? (
        <div className="practice-saved-note" role="status">
          이전 실습 노트가 이 페이지의 위키에 저장되어 있습니다.
        </div>
      ) : null}
    </div>
  );
}
