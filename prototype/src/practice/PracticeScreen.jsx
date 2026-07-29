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
import { codeAfter, command } from "./practiceData.js";
import { scheduleLayoutSave } from "./practice-layout.js";
import {
  appendTerminalTail,
  terminalService,
} from "../services/terminal-service.js";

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
  const [agentOpen, setAgentOpen] = useState(false);
  const [agentStage, setAgentStage] = useState("summary");
  const [applied, setApplied] = useState(false);
  const [showSavePreview, setShowSavePreview] = useState(false);
  const [savePending, setSavePending] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [workspaceAction, setWorkspaceAction] = useState(null);
  const [navWidth, setNavWidth] = useState(position.layout.navigationWidth);
  const [guideWidth, setGuideWidth] = useState(position.layout.guideWidth);
  const [fileWidth, setFileWidth] = useState(position.layout.fileTreeWidth);
  const [terminalHeight, setTerminalHeight] = useState(position.layout.terminalHeight);
  const skipInitialLayoutSave = useRef(true);
  const positionChangeRef = useRef(onPositionChange);
  positionChangeRef.current = onPositionChange;
  const workspace = useWorkspaceEditor({
    initialPath: position.file,
    onDirtyChange,
    onSelectPath: (file) => {
      void positionChangeRef.current({ file });
    },
  });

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
    if (skipInitialLayoutSave.current) {
      skipInitialLayoutSave.current = false;
      return undefined;
    }
    return scheduleLayoutSave(() => {
      void positionChangeRef.current({
        layout: {
          navigationWidth: navWidth,
          guideWidth,
          fileTreeWidth: fileWidth,
          terminalHeight,
        },
      });
    });
  }, [fileWidth, guideWidth, navWidth, terminalHeight]);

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
      if (applied) setAgentOpen(false);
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

  const findCause = () => {
    setAgentOpen(true);
    setAgentStage("summary");
  };

  const applyDiff = () => {
    setApplied(true);
    setAgentStage("applied");
    workspace.setContent(codeAfter.join("\n"));
  };

  const selectedEntry = workspace.entries.find(
    (entry) => entry.relativePath === workspace.selectedPath,
  );
  const createPath = (name) => {
    if (!selectedEntry) return name;
    const parent = selectedEntry.kind === "directory"
      ? selectedEntry.relativePath
      : selectedEntry.relativePath.split("/").slice(0, -1).join("/");
    return parent ? `${parent}/${name}` : name;
  };

  const confirmWorkspaceAction = async (value) => {
    if (!workspaceAction) return;
    const succeeded =
      workspaceAction.type === "create-file"
        ? await workspace.create("file", value)
        : workspaceAction.type === "create-directory"
          ? await workspace.create("directory", value)
          : workspaceAction.type === "rename"
            ? await workspace.rename(workspaceAction.entry, value)
            : await workspace.trash(workspaceAction.entry);
    if (succeeded) setWorkspaceAction(null);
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
              value={layoutValue.guide}
              min={240}
              max={480}
              onResize={setGuideWidth}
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
            onCreateFile={() =>
              setWorkspaceAction({
                type: "create-file",
                initialValue: createPath("new-file.ts"),
              })
            }
            onCreateDirectory={() =>
              setWorkspaceAction({
                type: "create-directory",
                initialValue: createPath("new-folder"),
              })
            }
            onRename={(entry) =>
              setWorkspaceAction({
                type: "rename",
                entry,
                initialValue: entry.relativePath,
              })
            }
            onTrash={(entry) =>
              setWorkspaceAction({ type: "trash", entry })
            }
          />
          <ResizeHandle
            label="파일 목록 너비 조절"
            value={layoutValue.file}
            min={144}
            max={280}
            onResize={setFileWidth}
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
            onFindCause={findCause}
            onRunTest={requestRun}
            onSaveNote={() => setShowSavePreview(true)}
            terminalHeight={layoutValue.terminal}
            onTerminalHeightChange={setTerminalHeight}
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
          pending={savePending}
          error={saveError}
          onSave={async () => {
            if (savePending) return;
            setSavePending(true);
            setSaveError(null);
            const saved = await onSavedToWiki();
            if (saved) {
              setShowSavePreview(false);
            } else {
              setSavePending(false);
              setSaveError("저장하지 못했습니다. 미리보기 내용은 그대로 남아 있습니다.");
            }
          }}
        />
      ) : null}
      {savedNote ? (
        <div className="practice-saved-note" role="status">
          이전 실습 노트가 이 페이지의 위키에 저장되어 있습니다.
        </div>
      ) : null}
      {workspaceAction ? (
        <WorkspaceActionDialog
          action={workspaceAction}
          pending={workspace.pending}
          onCancel={() => setWorkspaceAction(null)}
          onConfirm={(value) => void confirmWorkspaceAction(value)}
        />
      ) : null}
    </div>
  );
}
