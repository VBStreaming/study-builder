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
  learningState,
  onLearningEvent,
  registerCleanup,
  onBeforeWorkspaceChange,
}) {
  const [terminalBuffer, setTerminalBuffer] = useState({
    output: "",
    truncated: false,
  });
  const [terminalSummary, setTerminalSummary] = useState("");
  const [terminalSessionId, setTerminalSessionId] = useState(null);
  const [terminalError, setTerminalError] = useState(null);
  const positionChangeRef = useRef(onPositionChange);
  const learningStateRef = useRef(learningState);
  const terminalSessionRef = useRef(terminalSessionId);
  const terminalBufferRef = useRef(terminalBuffer);
  positionChangeRef.current = onPositionChange;
  learningStateRef.current = learningState;
  terminalSessionRef.current = terminalSessionId;
  terminalBufferRef.current = terminalBuffer;
  const testState = learningState.run;
  const bottomState =
    testState === "idle"
      ? "closed"
      : testState === "awaitingApproval"
        ? "approval"
        : "terminal";
  const workspace = useWorkspaceEditor({
    initialPath: position.file,
    onDirtyChange: (dirty) =>
      onLearningEvent({ type: dirty ? "EDIT_BUFFER" : "SAVE_EDITOR" }),
    onSelectPath: (file) => {
      void positionChangeRef.current({ file });
    },
    onWorkspaceChange: (selected) => {
      return positionChangeRef.current({
        workspace: {
          name: selected.name,
          canonicalPath: selected.id,
        },
      });
    },
    onEnvironmentChange: (state) => {
      const events = {
        empty: "RESET_ENVIRONMENT",
        detected: "DETECT_ENVIRONMENT",
        preparing: "PREPARE_ENVIRONMENT",
        ready: "ENVIRONMENT_READY",
        error: "ENVIRONMENT_ERROR",
      };
      onLearningEvent({ type: events[state] });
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
      if (learningStateRef.current.run !== "running") return;
      const status =
        event.exitCode === 0 && event.signal === null ? "passed" : "failed";
      onLearningEvent({
        type: status === "passed" ? "RUN_PASSED" : "RUN_FAILED",
      });
      void positionChangeRef.current({
        run: {
          commandLabel: "PostControllerTest",
          status,
          finishedAt: new Date().toISOString(),
          summary: event.summary,
          truncated: terminalBufferRef.current.truncated,
        },
      });
    });
    return () => {
      stopData();
      stopExit();
    };
  }, [onLearningEvent]);

  useEffect(() => {
    if (
      agent.stage === "complete" &&
      learningState.agent === "summary" &&
      learningState.assistant === "streaming"
    ) {
      onLearningEvent({ type: "SHOW_AGENT_HINT" });
    }
  }, [
    agent.stage,
    learningState.agent,
    learningState.assistant,
    onLearningEvent,
  ]);

  const requestRun = () => {
    onLearningEvent({ type: "REQUEST_RUN" });
  };

  const approveRun = async () => {
    const transition = onLearningEvent({ type: "APPROVE_RUN" });
    if (!transition.ok) return;
    learningStateRef.current = transition.state;
    setTerminalError(null);
    setTerminalBuffer({ output: "", truncated: false });
    setTerminalSummary("");
    try {
      const approval = await terminalService.approve(command);
      const session = await terminalService.start(approval.approvalToken);
      setTerminalSessionId(session.sessionId);
    } catch (error) {
      setTerminalError(error instanceof Error ? error.message : "터미널을 시작하지 못했습니다.");
      onLearningEvent({ type: "RUN_FAILED" });
    }
  };

  const cancelRun = async () => {
    const sessionId = terminalSessionRef.current;
    const transition = onLearningEvent({ type: "CANCEL_RUN" });
    if (transition.ok) learningStateRef.current = transition.state;
    if (sessionId === null) return;
    try {
      await terminalService.cancel(sessionId);
    } catch (error) {
      setTerminalError(error instanceof Error ? error.message : "터미널을 중지하지 못했습니다.");
    }
  };

  useEffect(
    () =>
      registerCleanup(async (cleanup) => {
        if (cleanup.includes("terminal")) await cancelRun();
        if (cleanup.includes("assistant")) {
          agent.cancel();
          agent.close();
          onLearningEvent({ type: "CLOSE_AGENT" });
        }
        if (cleanup.includes("editor") && !(await workspace.discard())) {
          return false;
        }
        return true;
      }),
    [agent, onLearningEvent, registerCleanup, workspace],
  );

  const findCause = async () => {
    const result = onLearningEvent({ type: "OPEN_AGENT_SUMMARY" });
    if (result.ok) await agent.findCause();
  };

  const confirmContext = async () => {
    const result = onLearningEvent({ type: "START_ASSISTANT" });
    if (result.ok) await agent.start();
  };

  const reviewDiff = () => {
    const result = onLearningEvent({ type: "REVIEW_DIFF" });
    if (result.ok) agent.review();
  };

  const applyDiff = () => {
    if (agent.apply()) onLearningEvent({ type: "APPLY_DIFF" });
  };

  const closeAgent = () => {
    agent.close();
    onLearningEvent({ type: "CLOSE_AGENT" });
  };

  const cancelAssistant = () => {
    agent.cancel();
    onLearningEvent({ type: "CANCEL_ASSISTANT" });
  };

  const saveEditor = async () => {
    if (await workspace.save()) onLearningEvent({ type: "SAVE_EDITOR" });
  };

  const showSavePreview = () => {
    const result = onLearningEvent({ type: "OPEN_NOTE_PREVIEW" });
    if (result.ok) savePreview.show();
  };

  const saveNote = async () => {
    if (!(await savePreview.save())) return;
    onLearningEvent({ type: "SAVE_NOTE" });
    onLearningEvent({ type: "OPEN_WORKSPACE", mode: "wiki" });
  };

  const cancelSavePreview = () => {
    savePreview.cancel();
    onLearningEvent({ type: "CANCEL_NOTE" });
  };

  return (
    <div
      className={`practice-shell focus-${learningState.focus} ${agent.open ? "agent-open" : ""}`}
      data-testid="practice-screen"
      style={layout.style}
    >
      <PracticeHeader
        testState={testState}
        focusMode={learningState.focus}
        onFocusModeChange={(focus) =>
          onLearningEvent({ type: `FOCUS_${focus.toUpperCase()}` })
        }
        onHome={onHome}
        onOpenWiki={onOpenWiki}
        onResetLayout={layout.reset}
      />
      <div
        className="learning-state-strip"
        data-testid="learning-state-strip"
        data-environment-state={learningState.environment}
        data-run-state={learningState.run}
        data-agent-state={learningState.agent}
      >
        <span>environment · {learningState.environment}</span>
        <span>run · {learningState.run}</span>
        <span>agent · {learningState.agent}</span>
        <span>focus · {learningState.focus}</span>
      </div>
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
            onConnect={() => {
              void (async () => {
                if (await onBeforeWorkspaceChange()) {
                  await workspace.connect(true);
                }
              })();
            }}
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
            onSaveFile={() => void saveEditor()}
            onReloadFile={() => void workspace.reload()}
            bottomState={bottomState}
            testState={testState}
            terminalOutput={terminalBuffer.output}
            terminalError={terminalError}
            onApproveRun={() => void approveRun()}
            onCancelRun={() => onLearningEvent({ type: "CANCEL_RUN" })}
            onCancelTerminal={() => void cancelRun()}
            onFindCause={() => void findCause()}
            onRunTest={requestRun}
            onSaveNote={showSavePreview}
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
          onOpen={() => void findCause()}
          onClose={closeAgent}
          onConfirmContext={() => void confirmContext()}
          onReviewDiff={reviewDiff}
          onApply={applyDiff}
          onCancelDiff={() => {
            agent.cancelReview();
            onLearningEvent({ type: "RETURN_TO_HINT" });
          }}
          onCancelRequest={cancelAssistant}
          onRerun={requestRun}
        />
      </div>
      {savePreview.open ? (
        <SaveToWikiPreview
          onCancel={cancelSavePreview}
          pending={savePreview.pending}
          error={savePreview.error}
          onSave={() => void saveNote()}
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
