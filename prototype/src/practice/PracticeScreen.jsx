import { useEffect, useRef, useState } from "react";
import { AgentPanel } from "./AgentPanel.jsx";
import { CodeWorkspace } from "./CodeWorkspace.jsx";
import { LearningGuide } from "./LearningGuide.jsx";
import { PracticeHeader } from "./PracticeHeader.jsx";
import { PracticeNavigation } from "./PracticeNavigation.jsx";
import { ProjectFileTree } from "./ProjectFileTree.jsx";
import { ResizeHandle } from "./ResizeHandle.jsx";
import { SaveToWikiPreview } from "./SaveToWikiPreview.jsx";
import { WorkspaceActionDialog } from "./WorkspaceActionDialog.jsx";
import { useWorkspaceEditor } from "../hooks/useWorkspaceEditor.js";
import { useAssistantSession } from "../hooks/useAssistantSession.js";
import { usePracticeLayout } from "../hooks/usePracticeLayout.js";
import { useSavePreview } from "../hooks/useSavePreview.js";
import { useWorkspaceActions } from "../hooks/useWorkspaceActions.js";
import { command } from "./practiceData.js";
import { appendTerminalTail, terminalService } from "../services/terminal-service.js";

export function PracticeScreen({
  onHome,
  onOpenWiki,
  onSavedToWiki,
  savedNote,
  position,
  onPositionChange,
  onDirtyChange,
}) {
  const [bottomState, setBottomState] = useState("closed");
  const [testState, setTestState] = useState("idle");
  const [terminalBuffer, setTerminalBuffer] = useState({
    output: "",
    truncated: false,
  });
  const [terminalSummary, setTerminalSummary] = useState("");
  const [terminalSessionId, setTerminalSessionId] = useState(null);
  const [terminalError, setTerminalError] = useState(null);
  const positionChangeRef = useRef(onPositionChange);
  positionChangeRef.current = onPositionChange;
  const workspace = useWorkspaceEditor({
    initialPath: position.file,
    onDirtyChange,
    onSelectPath: (file) => {
      void positionChangeRef.current({ file });
    },
  });
  const agent = useAssistantSession({
    file: workspace.file,
    setContent: workspace.setContent,
    terminalSummary,
  });
  const layout = usePracticeLayout({
    initialLayout: position.layout,
    onPositionChange,
  });
  const workspaceActions = useWorkspaceActions(workspace);
  const savePreview = useSavePreview(onSavedToWiki);

  useEffect(() => {
    const stopData = terminalService.onData((event) => {
      setTerminalBuffer((current) => {
        const next = appendTerminalTail(current.output, event.chunk);
        return {
          output: next.output,
          truncated: current.truncated || next.truncated,
        };
      });
    });
    const stopExit = terminalService.onExit((event) => {
      setTerminalSessionId(null);
      setTerminalSummary(event.summary);
      setTestState(event.exitCode === 0 && event.signal === null ? "passed" : "failed");
    });
    return () => {
      stopData();
      stopExit();
    };
  }, []);

  useEffect(() => {
    if (testState !== "passed" && testState !== "failed") return;
    void positionChangeRef.current({
      run: {
        commandLabel: "PostControllerTest",
        status: testState,
        finishedAt: new Date().toISOString(),
        summary: terminalSummary,
        truncated: terminalBuffer.truncated,
      },
    });
  }, [terminalBuffer.truncated, terminalSummary, testState]);

  const requestRun = () => {
    setBottomState("approval");
  };

  const approveRun = async () => {
    setTerminalError(null);
    setTerminalBuffer({ output: "", truncated: false });
    setTerminalSummary("");
    try {
      const approval = await terminalService.approve(command);
      const session = await terminalService.start(approval.approvalToken);
      setTerminalSessionId(session.sessionId);
      setBottomState("terminal");
      setTestState("running");
      if (agent.stage === "applied") agent.close();
    } catch (error) {
      setTerminalError(error instanceof Error ? error.message : "터미널을 시작하지 못했습니다.");
      setBottomState("terminal");
      setTestState("failed");
    }
  };

  const cancelRun = async () => {
    if (terminalSessionId === null) return;
    try {
      await terminalService.cancel(terminalSessionId);
    } catch (error) {
      setTerminalError(error instanceof Error ? error.message : "터미널을 중지하지 못했습니다.");
    }
  };

  return (
    <div
      className={`practice-shell ${agent.open ? "agent-open" : ""}`}
      data-testid="practice-screen"
      style={layout.style}
    >
      <PracticeHeader
        testState={testState}
        onHome={onHome}
        onOpenWiki={onOpenWiki}
        onResetLayout={layout.reset}
      />
      <div className="practice-body">
        <PracticeNavigation />
        <ResizeHandle
          label="실습 목록 너비 조절"
          value={layout.values.nav}
          min={layout.compact ? 56 : 180}
          max={300}
          onResize={layout.setNavigationWidth}
        />
        {!agent.open ? (
          <>
            <LearningGuide
              onOpenFile={() => {
                const controller = workspace.entries.find(
                  (entry) => entry.name === "PostController.java",
                );
                if (controller) void workspace.selectEntry(controller);
              }}
              onRunTest={requestRun}
            />
            <ResizeHandle
              label="학습 가이드 너비 조절"
              value={layout.values.guide}
              min={240}
              max={480}
              onResize={layout.setGuideWidth}
            />
          </>
        ) : null}
        <div className="workspace-region">
          <ProjectFileTree
            grant={workspace.grant}
            entries={workspace.entries}
            selectedPath={workspace.selectedPath}
            dirtyPath={workspace.dirty ? workspace.file?.relativePath : null}
            pending={workspace.pending}
            onConnect={() => void workspace.connect()}
            onSelect={(entry) => void workspace.selectEntry(entry)}
            onCreateFile={workspaceActions.createFile}
            onCreateDirectory={workspaceActions.createDirectory}
            onRename={workspaceActions.rename}
            onTrash={workspaceActions.trash}
          />
          <ResizeHandle
            label="파일 목록 너비 조절"
            value={layout.values.file}
            min={144}
            max={280}
            onResize={layout.setFileTreeWidth}
          />
          <CodeWorkspace
            file={workspace.file}
            dirty={workspace.dirty}
            conflict={workspace.conflict}
            pending={workspace.pending}
            onFileChange={workspace.setContent}
            onSaveFile={() => void workspace.save()}
            onReloadFile={() => void workspace.reload()}
            bottomState={bottomState}
            testState={testState}
            terminalOutput={terminalBuffer.output}
            terminalError={terminalError}
            onApproveRun={() => void approveRun()}
            onCancelRun={() => setBottomState("closed")}
            onCancelTerminal={() => void cancelRun()}
            onFindCause={() => void agent.findCause()}
            onRunTest={requestRun}
            onSaveNote={savePreview.show}
            terminalHeight={layout.values.terminal}
            onTerminalHeightChange={layout.setTerminalHeight}
          />
          {workspace.message || workspace.error ? (
            <div
              className={`workspace-feedback ${workspace.error ? "error" : ""}`}
              role={workspace.error ? "alert" : "status"}
            >
              {workspace.error ?? workspace.message}
            </div>
          ) : null}
        </div>
        <AgentPanel
          open={agent.open}
          stage={agent.stage}
          preview={agent.preview}
          content={agent.content}
          error={agent.error}
          proposal={agent.proposal}
          file={workspace.file}
          onOpen={() => void agent.findCause()}
          onClose={agent.close}
          onConfirmContext={() => void agent.start()}
          onReviewDiff={agent.review}
          onApply={agent.apply}
          onCancelDiff={agent.cancelReview}
          onCancelRequest={agent.cancel}
          onRerun={requestRun}
        />
      </div>
      {savePreview.open ? (
        <SaveToWikiPreview
          onCancel={savePreview.cancel}
          pending={savePreview.pending}
          error={savePreview.error}
          onSave={() => void savePreview.save()}
        />
      ) : null}
      {savedNote ? (
        <div className="practice-saved-note" role="status">
          이전 실습 노트가 이 페이지의 위키에 저장되어 있습니다.
        </div>
      ) : null}
      {workspaceActions.action ? (
        <WorkspaceActionDialog
          action={workspaceActions.action}
          pending={workspace.pending}
          onCancel={workspaceActions.cancel}
          onConfirm={(value) => void workspaceActions.confirm(value)}
        />
      ) : null}
    </div>
  );
}
