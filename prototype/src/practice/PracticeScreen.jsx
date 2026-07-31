import { useEffect, useRef, useState } from "react";
import { BookOpenText, FolderGit2 } from "lucide-react";
import { AgentPanel } from "./AgentPanel.jsx";
import { CodeWorkspace } from "./CodeWorkspace.jsx";
import { EnvironmentSetupDialog } from "./EnvironmentSetupDialog.jsx";
import { LearningGuide } from "./LearningGuide.jsx";
import { PracticeHeader } from "./PracticeHeader.jsx";
import { PracticeNavigation } from "./PracticeNavigation.jsx";
import { ProjectFileTree } from "./ProjectFileTree.jsx";
import { ResizeHandle } from "./ResizeHandle.jsx";
import { SaveToWikiPreview } from "./SaveToWikiPreview.jsx";
import { WorkspaceActionDialog } from "./WorkspaceActionDialog.jsx";
import { useWorkspaceEditor } from "../hooks/useWorkspaceEditor.js";
import { useAssistantSession } from "../hooks/useAssistantSession.js";
import { useCommittedEnvironmentTransition } from "../hooks/useCommittedEnvironmentTransition.js";
import { usePracticeLayout } from "../hooks/usePracticeLayout.js";
import { useSavePreview } from "../hooks/useSavePreview.js";
import { useWorkspaceActions } from "../hooks/useWorkspaceActions.js";
import {
  completedPracticeSteps,
  practiceNoteForRun,
  practiceStep,
} from "./practiceData.js";
import { appendTerminalTail, terminalService } from "../services/terminal-service.js";
import { environmentService } from "../services/environment-service.js";
import { ActionButton } from "../ui/UiPrimitives.jsx";

export function PracticeScreen({
  onHome,
  onOpenWiki,
  onNavigateStep,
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
  const [environmentReport, setEnvironmentReport] = useState(null);
  const [environmentOpen, setEnvironmentOpen] = useState(false);
  const [environmentPending, setEnvironmentPending] = useState(false);
  const [environmentError, setEnvironmentError] = useState(null);
  const [fileQuery, setFileQuery] = useState("");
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
  const changeEnvironment = useCommittedEnvironmentTransition(
    learningState.environment,
    onLearningEvent,
  );
  const workspace = useWorkspaceEditor({
    initialPath: position.file,
    restorePrevious: true,
    onDirtyChange: (dirty) =>
      onLearningEvent({ type: dirty ? "EDIT_BUFFER" : "SAVE_EDITOR" }),
    onSelectPath: (file) => {
      void positionChangeRef.current({ file });
    },
    onWorkspaceChange: (selected) => {
      const sameWorkspace = position.workspace?.canonicalPath === selected.id;
      if (!sameWorkspace) onLearningEvent({ type: "RESET_RUN" });
      return positionChangeRef.current({
        workspace: {
          name: selected.name,
          canonicalPath: selected.id,
        },
        ...(sameWorkspace ? {} : { file: null, run: null, step: 1 }),
      });
    },
    onEnvironmentChange: changeEnvironment,
  });
  const currentChapter = practiceStep(position.step);
  const completedSteps = completedPracticeSteps(position.library?.recentLearning);
  const relatedFile = workspace.entries.find(
    (entry) =>
      entry.kind === "file"
      && entry.relativePath === currentChapter.file,
  );
  const agent = useAssistantSession({
    file: workspace.file,
    setContent: workspace.setContent,
    terminalSummary,
    page: currentChapter.chapter,
    step: currentChapter.title,
  });
  const layout = usePracticeLayout({
    initialLayout: position.layout,
    onPositionChange,
  });
  const workspaceActions = useWorkspaceActions(workspace);
  const runSummary = terminalSummary || position.run?.summary || "";
  const practiceNote = practiceNoteForRun(runSummary);
  const savePreview = useSavePreview(() => onSavedToWiki(practiceNote, runSummary));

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
          commandLabel: "Studymate tests",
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

  const inspectEnvironment = async ({ open = false } = {}) => {
    setEnvironmentPending(true);
    setEnvironmentError(null);
    try {
      const report = await environmentService.inspect();
      setEnvironmentReport(report);
      if (open) setEnvironmentOpen(true);
      return report;
    } catch (error) {
      setEnvironmentError(error instanceof Error ? error.message : "환경을 점검하지 못했습니다.");
      if (open) setEnvironmentOpen(true);
      return null;
    } finally {
      setEnvironmentPending(false);
    }
  };

  const selectWorkspace = async () => {
    if (!(await onBeforeWorkspaceChange())) return null;
    return workspace.connect(true);
  };

  useEffect(() => {
    if (workspace.grant === null) {
      setEnvironmentReport(null);
      return undefined;
    }
    let active = true;
    setEnvironmentPending(true);
    setEnvironmentError(null);
    void environmentService.inspect()
      .then((report) => {
        if (!active) return;
        setEnvironmentReport(report);
        if (report.canInitializeTemplate) setEnvironmentOpen(true);
      })
      .catch((error) => {
        if (!active) return;
        setEnvironmentError(
          error instanceof Error ? error.message : "환경을 점검하지 못했습니다.",
        );
      })
      .finally(() => {
        if (active) setEnvironmentPending(false);
      });
    return () => {
      active = false;
    };
  }, [workspace.grant?.id]);

  const openPracticeGuide = async () => {
    const guidePath = environmentReport?.template?.guideFile ?? "docs/LEARNING.md";
    const guide = workspace.entries.find(
      (entry) => entry.kind === "file" && entry.relativePath === guidePath,
    );
    if (guide) {
      await workspace.selectEntry(guide);
      setEnvironmentOpen(false);
      return;
    }
    setEnvironmentError("실습 가이드를 찾지 못했습니다. 환경을 다시 점검하거나 템플릿을 생성하세요.");
    setEnvironmentOpen(true);
  };

  const initializeEnvironment = async () => {
    setEnvironmentPending(true);
    setEnvironmentError(null);
    try {
      const initialized = await environmentService.initializeSpringBoot();
      const nextEntries = await workspace.refreshTree();
      const entryFile = nextEntries.find((entry) =>
        entry.kind === "file" && entry.relativePath === initialized.entryFile
      );
      const guide = nextEntries.find((entry) =>
        entry.kind === "file" && entry.relativePath === "docs/LEARNING.md"
      );
      if (entryFile) await workspace.loadFile(entryFile.relativePath);
      else if (guide) await workspace.loadFile(guide.relativePath);
      const report = await environmentService.inspect();
      setEnvironmentReport(report);
      if (report.ready) setTerminalError(null);
    } catch (error) {
      setEnvironmentError(error instanceof Error ? error.message : "실습 환경을 만들지 못했습니다.");
    } finally {
      setEnvironmentPending(false);
    }
  };

  const requestRun = () => {
    if (!environmentReport?.ready) {
      setTerminalError("실행 전에 Java 21과 Spring Boot 실습 환경을 점검하세요.");
      setEnvironmentOpen(true);
      if (!environmentReport) void inspectEnvironment({ open: true });
      return;
    }
    onLearningEvent({ type: "REQUEST_RUN" });
  };

  const approveRun = async () => {
    const latestEnvironment = await inspectEnvironment();
    if (!latestEnvironment?.ready) {
      setTerminalError("필수 개발 환경이 준비되지 않아 테스트를 실행하지 않았습니다.");
      setEnvironmentOpen(true);
      return;
    }
    const transition = onLearningEvent({ type: "APPROVE_RUN" });
    if (!transition.ok) return;
    learningStateRef.current = transition.state;
    setTerminalError(null);
    setTerminalBuffer({ output: "", truncated: false });
    setTerminalSummary("");
    try {
      const approval = await terminalService.approve(currentChapter.command);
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
      data-environment-state={learningState.environment}
      data-run-state={learningState.run}
      data-agent-state={learningState.agent}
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
        environmentStatus={
          environmentPending
            ? "checking"
            : environmentReport?.ready
              ? "ready"
              : "missing"
        }
        workspaceConnected={workspace.grant !== null}
        onOpenEnvironment={() => void inspectEnvironment({ open: true })}
        query={fileQuery}
        onQueryChange={setFileQuery}
      />
      {workspace.grant === null ? (
        <main className="practice-welcome" aria-labelledby="practice-welcome-title">
          <FolderGit2 size={36} aria-hidden="true" />
          <span>로컬 실습 환경</span>
          <h1 id="practice-welcome-title">실습할 폴더를 먼저 선택하세요.</h1>
          <p>
            빈 폴더를 선택하면 Studymate Spring Boot 프로젝트를 생성할 수 있습니다.
            기존 폴더를 선택하면 파일을 그대로 사용하며 덮어쓰지 않습니다.
          </p>
          {workspace.error || workspace.message ? (
            <p role={workspace.error ? "alert" : "status"}>
              {workspace.error ?? workspace.message}
            </p>
          ) : null}
          <div>
            <ActionButton icon={BookOpenText} onClick={onOpenWiki}>
              강의 먼저 보기
            </ActionButton>
            <ActionButton
              tone="primary"
              icon={FolderGit2}
              aria-label="작업공간 폴더 선택"
              onClick={() => void selectWorkspace()}
            >
              실습 폴더 선택
            </ActionButton>
          </div>
        </main>
      ) : (
      <div className="practice-body">
        <PracticeNavigation
          workspace={workspace.grant}
          environmentReport={environmentReport}
          currentStep={position.step}
          completedSteps={completedSteps}
          onStepChange={(step, event) => {
            if (onNavigateStep) {
              void onNavigateStep(step, event);
              return;
            }
            onLearningEvent({ type: "RESET_RUN" });
            void onPositionChange({
              step: step.id,
              page: step.pageId,
              run: null,
            });
          }}
          onChangeWorkspace={() => void selectWorkspace()}
        />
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
              currentStep={position.step}
              file={workspace.file}
              relatedFileExists={relatedFile !== undefined}
              templateName={environmentReport?.template?.displayName}
              onOpenFile={async (relativePath) => {
                const existing = workspace.entries.find(
                  (entry) => entry.relativePath === relativePath,
                );
                if (existing) {
                  await workspace.selectEntry(existing);
                  return;
                }
                await workspace.create("file", relativePath);
              }}
              onOpenGuide={onOpenWiki}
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
            action={workspaceActions.action}
            onActionConfirm={workspaceActions.confirm}
            onActionCancel={workspaceActions.cancel}
            entries={workspace.entries}
            selectedPath={workspace.selectedPath}
            dirtyPath={workspace.dirty ? workspace.file?.relativePath : null}
            pending={workspace.pending}
            onConnect={() => void selectWorkspace()}
            onSelect={(entry) => void workspace.selectEntry(entry)}
            onCreateFile={workspaceActions.createFile}
            onCreateDirectory={workspaceActions.createDirectory}
            onRename={workspaceActions.rename}
            onTrash={workspaceActions.trash}
            onRefresh={workspace.refreshTree}
            query={fileQuery}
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
            onClosePanel={() => void cancelRun()}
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
      )}
      {savePreview.open ? (
        <SaveToWikiPreview
          note={practiceNote}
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
      {workspaceActions.action?.type === "trash" ? (
        <WorkspaceActionDialog
          action={workspaceActions.action}
          pending={workspace.pending}
          onCancel={workspaceActions.cancel}
          onConfirm={(value) => void workspaceActions.confirm(value)}
        />
      ) : null}
      {environmentOpen ? (
        <EnvironmentSetupDialog
          report={environmentReport}
          pending={environmentPending}
          error={environmentError}
          onClose={() => setEnvironmentOpen(false)}
          onRefresh={() => inspectEnvironment({ open: true })}
          onSelectWorkspace={selectWorkspace}
          onInitialize={initializeEnvironment}
          onOpenGuide={openPracticeGuide}
        />
      ) : null}
    </div>
  );
}
