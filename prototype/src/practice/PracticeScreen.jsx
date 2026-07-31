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
import { TransientNotice } from "./TransientNotice.jsx";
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
import {
  appendTerminalTail,
  terminalService,
} from "../services/terminal-service.js";
import { environmentService } from "../services/environment-service.js";
import { ActionButton } from "../ui/UiPrimitives.jsx";

// study-builder-practice-runtime: interactive terminal and conversational assistant
import { createJavaFileContent, isJavaFilePath } from "./java-file-template.js";

const TERMINAL_IDLE_TIMEOUT = 5_000;

function sleep(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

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
  const [terminalKind, setTerminalKind] = useState(null);
  const [terminalError, setTerminalError] = useState(null);
  const [environmentReport, setEnvironmentReport] = useState(null);
  const [environmentOpen, setEnvironmentOpen] = useState(false);
  const [environmentPending, setEnvironmentPending] = useState(false);
  const [environmentError, setEnvironmentError] = useState(null);
  const [fileQuery, setFileQuery] = useState("");
  const positionChangeRef = useRef(onPositionChange);
  const learningStateRef = useRef(learningState);
  const terminalSessionRef = useRef(terminalSessionId);
  const terminalKindRef = useRef(terminalKind);
  const terminalBufferRef = useRef(terminalBuffer);
  positionChangeRef.current = onPositionChange;
  learningStateRef.current = learningState;
  terminalSessionRef.current = terminalSessionId;
  terminalKindRef.current = terminalKind;
  terminalBufferRef.current = terminalBuffer;

  const testState = learningState.run;
  const bottomState =
    terminalKind === "shell"
      ? "shell"
      : testState === "idle"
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
    entries: workspace.entries,
    stepFile: currentChapter.file,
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
      if (event.sessionId !== terminalSessionRef.current) return;
      setTerminalBuffer((current) => {
        const next = appendTerminalTail(current.output, event.chunk);
        return {
          output: next.output,
          truncated: current.truncated || next.truncated,
        };
      });
    });
    const stopExit = terminalService.onExit((event) => {
      if (event.sessionId !== terminalSessionRef.current) return;
      const completedKind = terminalKindRef.current;
      setTerminalSessionId(null);
      setTerminalKind(null);
      terminalSessionRef.current = null;
      terminalKindRef.current = null;
      setTerminalSummary(event.summary);
      if (completedKind === "shell") {
        onLearningEvent({ type: "CLOSE_TERMINAL" });
        setTerminalBuffer((current) => ({
          ...current,
          output: `${current.output}\r\n[Study Builder] 터미널 세션이 종료되었습니다.\r\n`,
        }));
        return;
      }
      if (learningStateRef.current.run !== "running") return;
      const status =
        event.exitCode === 0 && event.signal === null ? "passed" : "failed";
      onLearningEvent({
        type: status === "passed" ? "RUN_PASSED" : "RUN_FAILED",
      });
      void positionChangeRef.current({
        run: {
          commandLabel: currentChapter.command.display,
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
  }, [currentChapter.command.display, onLearningEvent]);

  useEffect(() => {
    if (
      agent.stage === "complete"
      && learningState.agent === "summary"
      && learningState.assistant === "streaming"
    ) {
      onLearningEvent({ type: "SHOW_AGENT_HINT" });
      return;
    }
    if (
      agent.stage === "error"
      && learningState.assistant === "streaming"
    ) {
      onLearningEvent({ type: "CANCEL_ASSISTANT" });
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

  const waitForTerminalIdle = async (timeout = TERMINAL_IDLE_TIMEOUT) => {
    const startedAt = Date.now();
    while (terminalSessionRef.current !== null) {
      if (Date.now() - startedAt >= timeout) return false;
      await sleep(50);
    }
    return true;
  };

  const stopActiveTerminal = async () => {
    const sessionId = terminalSessionRef.current;
    if (sessionId === null) return true;
    try {
      await terminalService.cancel(sessionId);
      return waitForTerminalIdle();
    } catch (error) {
      setTerminalError(error instanceof Error ? error.message : "터미널을 중지하지 못했습니다.");
      return false;
    }
  };

  const requestRun = async () => {
    if (terminalKindRef.current === "shell" && !(await stopActiveTerminal())) return;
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
    setTerminalKind("test");
    terminalKindRef.current = "test";
    try {
      const approval = await terminalService.approve(currentChapter.command);
      const session = await terminalService.start(approval.approvalToken);
      setTerminalSessionId(session.sessionId);
      terminalSessionRef.current = session.sessionId;
    } catch (error) {
      setTerminalKind(null);
      terminalKindRef.current = null;
      setTerminalError(error instanceof Error ? error.message : "터미널을 시작하지 못했습니다.");
      onLearningEvent({ type: "RUN_FAILED" });
    }
  };

  const openShell = async () => {
    if (workspace.grant === null) {
      setTerminalError("상호작용 터미널을 열려면 실습 폴더를 먼저 선택하세요.");
      return;
    }
    if (terminalKindRef.current === "shell" && terminalSessionRef.current !== null) return;
    if (learningStateRef.current.run === "running") {
      setTerminalError("테스트가 실행 중입니다. 완료하거나 중지한 뒤 터미널을 여세요.");
      return;
    }
    if (terminalSessionRef.current !== null && !(await stopActiveTerminal())) return;
    if (learningStateRef.current.run !== "idle") {
      onLearningEvent({ type: "RESET_RUN" });
    }
    setTerminalError(null);
    setTerminalSummary("");
    setTerminalBuffer({
      output: "[Study Builder] 실습 폴더에서 터미널을 시작합니다…\r\n",
      truncated: false,
    });
    setTerminalKind("shell");
    terminalKindRef.current = "shell";
    try {
      const session = await terminalService.openShell();
      setTerminalSessionId(session.sessionId);
      terminalSessionRef.current = session.sessionId;
      onLearningEvent({ type: "OPEN_TERMINAL" });
    } catch (error) {
      setTerminalKind(null);
      terminalKindRef.current = null;
      setTerminalError(error instanceof Error ? error.message : "상호작용 터미널을 시작하지 못했습니다.");
    }
  };

  const writeShell = async (data) => {
    const sessionId = terminalSessionRef.current;
    if (sessionId === null || terminalKindRef.current !== "shell") return;
    try {
      await terminalService.input(sessionId, data);
    } catch (error) {
      setTerminalError(error instanceof Error ? error.message : "터미널 입력을 전달하지 못했습니다.");
    }
  };

  const resizeTerminal = async (cols, rows) => {
    const sessionId = terminalSessionRef.current;
    if (sessionId === null) return;
    try {
      await terminalService.resize(sessionId, cols, rows);
    } catch {
      // The PTY may have exited between ResizeObserver and this request.
    }
  };

  const cancelRun = async () => {
    const kind = terminalKindRef.current;
    const sessionId = terminalSessionRef.current;
    const run = learningStateRef.current.run;
    if (run === "awaitingApproval" || run === "running") {
      const transition = onLearningEvent({ type: "CANCEL_RUN" });
      if (transition.ok) learningStateRef.current = transition.state;
    } else if (run === "failed" || run === "passed") {
      const transition = onLearningEvent({ type: "RESET_RUN" });
      if (transition.ok) learningStateRef.current = transition.state;
    }
    if (sessionId === null) {
      if (kind === "shell") {
        setTerminalKind(null);
        terminalKindRef.current = null;
        onLearningEvent({ type: "CLOSE_TERMINAL" });
      }
      return;
    }
    try {
      await terminalService.cancel(sessionId);
    } catch (error) {
      setTerminalError(error instanceof Error ? error.message : "터미널을 중지하지 못했습니다.");
    }
  };

  useEffect(
    () =>
      registerCleanup(async (cleanup) => {
        if (cleanup.includes("terminal") || terminalSessionRef.current !== null) {
          await cancelRun();
        }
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

  const openAgent = () => {
    if (learningStateRef.current.agent === "closed") {
      const result = onLearningEvent({ type: "OPEN_AGENT_SUMMARY" });
      if (result.ok) learningStateRef.current = result.state;
    }
    agent.openPanel();
  };

  const findCause = async () => {
    openAgent();
    await agent.findCause();
  };

  const confirmContext = async () => {
    const transition = onLearningEvent({ type: "START_ASSISTANT" });
    if (!transition.ok) return;
    learningStateRef.current = transition.state;
    if (!(await agent.start())) {
      const cancelled = onLearningEvent({ type: "CANCEL_ASSISTANT" });
      if (cancelled.ok) learningStateRef.current = cancelled.state;
    }
  };

  const reviewDiff = () => {
    onLearningEvent({ type: "REVIEW_DIFF" });
    agent.review();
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
          <h1 id="practice-welcome-title">
            {workspace.pending ? "이전에 사용한 실습 폴더를 연결하는 중입니다." : "실습할 폴더를 먼저 선택하세요."}
          </h1>
          <p>
            빈 폴더를 선택하면 Studymate Spring Boot 프로젝트를 생성할 수 있습니다.
            기존 폴더를 선택하면 파일을 그대로 사용하며 덮어쓰지 않습니다.
          </p>
          {!workspace.pending ? (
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
          ) : null}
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
                savedNote={savedNote}
                onOpenFile={async (relativePath) => {
                  const existing = workspace.entries.find(
                    (entry) => entry.relativePath === relativePath,
                  );
                  if (existing) {
                    await workspace.selectEntry(existing);
                    return;
                  }
                  const segments = relativePath.split("/").filter(Boolean);
                  const knownDirectories = new Set(
                    workspace.entries
                      .filter((entry) => entry.kind === "directory")
                      .map((entry) => entry.relativePath),
                  );
                  let parent = "";
                  for (const segment of segments.slice(0, -1)) {
                    parent = parent ? `${parent}/${segment}` : segment;
                    if (knownDirectories.has(parent)) continue;
                    if (!(await workspace.create("directory", parent))) return;
                    knownDirectories.add(parent);
                  }
                  await workspace.create(
                    "file",
                    relativePath,
                    isJavaFilePath(relativePath)
                      ? createJavaFileContent(relativePath, "auto")
                      : "",
                  );
                }}
                onOpenGuide={onOpenWiki}
                onRunTest={() => void requestRun()}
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
              max={320}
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
              runCommand={currentChapter.command}
              terminalOutput={terminalBuffer.output}
              terminalError={terminalError}
              onApproveRun={() => void approveRun()}
              onCancelRun={() => void cancelRun()}
              onCancelTerminal={() => void cancelRun()}
              onFindCause={() => void findCause()}
              onRunTest={() => void requestRun()}
              onSaveNote={showSavePreview}
              onOpenShell={() => void openShell()}
              onTerminalInput={(data) => void writeShell(data)}
              onTerminalResize={(cols, rows) => void resizeTerminal(cols, rows)}
              onClosePanel={() => void cancelRun()}
              terminalHeight={layout.values.terminal}
              onTerminalHeightChange={layout.setTerminalHeight}
            />
          </div>
          <AgentPanel
            open={agent.open}
            stage={agent.stage}
            preview={agent.preview}
            messages={agent.messages}
            draft={agent.draft}
            error={agent.error}
            proposal={agent.proposal}
            file={workspace.file}
            relatedPaths={agent.relatedPaths}
            includeTerminal={agent.includeTerminal}
            onIncludeTerminalChange={agent.setIncludeTerminal}
            onDraftChange={agent.setDraft}
            onPrepareQuestion={agent.prepare}
            onOpen={openAgent}
            onClose={closeAgent}
            onConfirmContext={() => void confirmContext()}
            onReviewDiff={reviewDiff}
            onApply={applyDiff}
            onCancelDiff={() => {
              agent.cancelReview();
              onLearningEvent({ type: "RETURN_TO_HINT" });
            }}
            onCancelRequest={cancelAssistant}
            onRerun={() => void requestRun()}
            onResetConversation={agent.resetConversation}
          />
        </div>
      )}
      <TransientNotice
        message={workspace.error ?? workspace.message}
        tone={workspace.error ? "error" : "success"}
        onDismiss={workspace.clearFeedback}
      />
      {savePreview.open ? (
        <SaveToWikiPreview
          note={practiceNote}
          onCancel={cancelSavePreview}
          pending={savePreview.pending}
          error={savePreview.error}
          onSave={() => void saveNote()}
        />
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
