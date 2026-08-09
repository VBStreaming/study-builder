import { useCallback, useEffect, useRef, useState } from "react";
import { HomeScreen } from "./home/HomeScreen.jsx";
import { PracticeScreen } from "./practice/PracticeScreen.jsx";
import { findPracticeStep } from "./practice/practiceData.js";
import { SpringWikiScreen } from "./wiki/SpringWikiScreen.jsx";
import { ComponentShowcase } from "./ui/ComponentShowcase.jsx";
import { ProviderSettingsDialog } from "./settings/ProviderSettingsDialog.jsx";
import { WindowTitleBar } from "./window/WindowTitleBar.jsx";
import {
  canMoveAppTabHistory,
  closeAppTab,
  createAppTab,
  createAppTabSession,
  createDuplicateAppTab,
  findAppTab,
  moveAppTabHistory,
  openAppTab,
  reorderAppTab,
  updateActiveAppTab,
  updateAppTab,
} from "./window/app-tabs.js";
import { useStudyBuilderState } from "./hooks/useStudyBuilderState.js";
import {
  createLearningState,
  transitionLearningState,
} from "./state/learning-state.js";

function titleForLocation(screen, page, document, documents, workspace) {
  if (screen === "home") return "홈";
  if (screen === "legacy") return "기초 경제학";
  if (screen === "practice") {
    return workspace?.name ? `${workspace.name} · 실습` : "Spring Boot 실습";
  }
  if (document?.id === page) return document.title;
  return documents.find((candidate) => candidate.id === page)?.title ?? "Spring Boot 위키";
}

export function StudyBuilderApp() {
  const builder = useStudyBuilderState();
  const [learning, setLearning] = useState(createLearningState);
  const [tabSession, setTabSession] = useState(createAppTabSession);
  const [providerSettingsOpen, setProviderSettingsOpen] = useState(false);
  const [wikiDocumentMode, setWikiDocumentMode] = useState("read");
  const learningRef = useRef(learning);
  const tabSessionRef = useRef(tabSession);
  const wikiCleanupRef = useRef(null);
  const practiceCleanupRef = useRef(null);
  const restoredRef = useRef(false);
  learningRef.current = learning;
  tabSessionRef.current = tabSession;

  const replaceTabSession = useCallback((next) => {
    tabSessionRef.current = next;
    setTabSession(next);
  }, []);

  const send = useCallback((event) => {
    const result = transitionLearningState(learningRef.current, event);
    if (result.ok) {
      learningRef.current = result.state;
      setLearning(result.state);
    }
    return result;
  }, []);

  const registerWikiCleanup = useCallback((cleanup) => {
    wikiCleanupRef.current = cleanup;
    return () => {
      if (wikiCleanupRef.current === cleanup) wikiCleanupRef.current = null;
    };
  }, []);

  const registerPracticeCleanup = useCallback((cleanup) => {
    practiceCleanupRef.current = cleanup;
    return () => {
      if (practiceCleanupRef.current === cleanup) {
        practiceCleanupRef.current = null;
      }
    };
  }, []);

  const createTabFor = useCallback(
    (screen, book, page, title, step = builder.state?.step, instanceId) =>
      createAppTab({
        screen,
        book,
        page,
        step,
        instanceId,
        title:
          title ??
          titleForLocation(
            screen,
            page,
            builder.document,
            builder.documents,
            builder.state?.workspace,
          ),
      }),
    [
      builder.document,
      builder.documents,
      builder.state?.step,
      builder.state?.workspace,
    ],
  );

  useEffect(() => {
    if (builder.status !== "ready" || !builder.state) return;
    const route = createTabFor(
      builder.state.screen,
      builder.state.book,
      builder.state.page,
      undefined,
      builder.state.step,
    );
    const previous = tabSessionRef.current;
    const updated = builder.state.screen === "home"
      ? openAppTab(previous, route, { recordHistory: false })
      : updateActiveAppTab(previous, route, { recordHistory: false });
    if (updated !== previous) replaceTabSession(updated);
  }, [
    builder.document?.title,
    builder.state?.book,
    builder.state?.page,
    builder.state?.screen,
    builder.state?.step,
    builder.state?.workspace?.name,
    builder.status,
    createTabFor,
    replaceTabSession,
  ]);

  useEffect(() => {
    if (builder.status !== "ready" || !builder.state || restoredRef.current) {
      return;
    }
    restoredRef.current = true;
    send({
      type: "RESTORE_DURABLE_STATE",
      workspace: builder.state.screen === "practice" ? "learning" : "wiki",
      run: builder.state.run?.status ?? "idle",
    });
  }, [builder.state, builder.status, send]);

  const prepareNavigation = useCallback(
    async (target, activeScreen) => {
      const event = { type: "OPEN_WORKSPACE", mode: target, navigation: true };
      const result = transitionLearningState(learningRef.current, event);
      if (result.ok) return event;
      if (
        result.reason !== "confirmation-required" ||
        !window.confirm(
          "저장하지 않은 편집, 실행 중인 명령 또는 AI 응답이 있습니다. 정리하고 이동할까요?",
        )
      ) {
        return null;
      }
      const cleanup =
        activeScreen === "practice"
          ? practiceCleanupRef.current
          : wikiCleanupRef.current;
      if (cleanup && (await cleanup(result.cleanup)) === false) return null;
      return { ...event, confirmed: true };
    },
    [],
  );

  const navigateToTab = useCallback(
    async (tab, statePatch = {}) => {
      if (!builder.state) return false;
      const target = tab.screen === "practice" ? "learning" : "wiki";
      const event = await prepareNavigation(target, builder.state.screen);
      if (event === null) return false;

      const opened = await builder.open(
        tab.screen,
        tab.book,
        tab.page,
        {
          ...(tab.screen === "practice" && Number.isInteger(tab.step)
            ? { step: tab.step }
            : {}),
          ...statePatch,
        },
      );
      if (!opened) return false;
      send(event);
      return true;
    },
    [builder, prepareNavigation, send],
  );

  const open = useCallback(
    async (screen, book, page, options = {}) => {
      if (!builder.state) return false;
      const destinationBook = book ?? builder.state.book;
      const destinationPage = page ?? builder.state.page;
      const destinationStep = options.statePatch?.step ?? builder.state.step;
      const route = createTabFor(
        screen,
        destinationBook,
        destinationPage,
        undefined,
        destinationStep,
      );
      const tab = options.newTab ? createDuplicateAppTab(route) : route;
      const previous = tabSessionRef.current;
      if (options.newTab) {
        const next = openAppTab(previous, tab, { activate: options.activateNewTab === true });
        replaceTabSession(next);
        if (!options.activateNewTab) return true;
        const opened = await navigateToTab(tab, options.statePatch);
        if (!opened) replaceTabSession(previous);
        return opened;
      }
      const updated = updateActiveAppTab(previous, tab);
      const destination = findAppTab(updated, updated.activeId) ?? tab;
      replaceTabSession(updated);
      const opened = await navigateToTab(destination, options.statePatch);
      if (!opened) replaceTabSession(previous);
      return opened;
    },
    [builder.state, createTabFor, navigateToTab, replaceTabSession],
  );

  const activateTab = useCallback(
    async (tabId) => {
      const previous = tabSessionRef.current;
      if (previous.activeId === tabId) return true;
      const tab = findAppTab(previous, tabId);
      if (!tab) return false;
      replaceTabSession(openAppTab(previous, tab));
      const opened = await navigateToTab(tab);
      if (!opened) replaceTabSession(previous);
      return opened;
    },
    [navigateToTab, replaceTabSession],
  );

  const closeTab = useCallback(
    async (tabId) => {
      const previous = tabSessionRef.current;
      const tab = findAppTab(previous, tabId);
      if (!tab?.closable) return false;
      const next = closeAppTab(previous, tabId);
      if (tabId !== previous.activeId) {
        replaceTabSession(next);
        return true;
      }
      const destination = findAppTab(next, next.activeId);
      if (!destination) return false;
      replaceTabSession(next);
      const opened = await navigateToTab(destination);
      if (!opened) replaceTabSession(previous);
      return opened;
    },
    [navigateToTab, replaceTabSession],
  );

  const moveHistory = useCallback(
    async (direction) => {
      const previous = tabSessionRef.current;
      const next = moveAppTabHistory(previous, direction);
      if (next === previous) return false;
      const destination = findAppTab(next, next.activeId);
      if (!destination) return false;
      replaceTabSession(next);
      const opened = await navigateToTab(destination);
      if (!opened) replaceTabSession(previous);
      return opened;
    },
    [navigateToTab, replaceTabSession],
  );

  useEffect(() => {
    const onKeyDown = (event) => {
      const command = event.metaKey || event.ctrlKey;
      if (command && event.key.toLowerCase() === "w") {
        const active = findAppTab(tabSessionRef.current, tabSessionRef.current.activeId);
        if (!active?.closable) return;
        event.preventDefault();
        void closeTab(active.id);
        return;
      }
      if (command && event.key.toLowerCase() === "t") {
        event.preventDefault();
        void activateTab("home");
        return;
      }
      if (command && /^[1-9]$/u.test(event.key)) {
        const index = Number(event.key) - 1;
        const tab = tabSessionRef.current.tabs[index];
        if (!tab) return;
        event.preventDefault();
        void activateTab(tab.id);
        return;
      }
      if (event.altKey && event.key === "ArrowLeft") {
        event.preventDefault();
        void moveHistory("back");
        return;
      }
      if (event.altKey && event.key === "ArrowRight") {
        event.preventDefault();
        void moveHistory("forward");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activateTab, closeTab, moveHistory]);

  if (window.location.hash === "#showcase") {
    return <ComponentShowcase />;
  }

  const titleBar = (
    <WindowTitleBar
      tabs={tabSession.tabs}
      activeId={tabSession.activeId}
      canGoBack={canMoveAppTabHistory(tabSession, "back")}
      canGoForward={canMoveAppTabHistory(tabSession, "forward")}
      onActivate={activateTab}
      onClose={closeTab}
      onGoBack={() => void moveHistory("back")}
      onGoForward={() => void moveHistory("forward")}
      books={builder.state?.library?.books ?? []}
      onOpenBook={(book) =>
        void open(
          book.id === "economics" ? "legacy" : "spring-wiki",
          book.id,
          book.currentPageId,
          { newTab: true, activateNewTab: true },
        )
      }
      onOpenSettings={() => setProviderSettingsOpen(true)}
      onReorder={(sourceId, targetId) =>
        replaceTabSession(reorderAppTab(tabSessionRef.current, sourceId, targetId))
      }
    />
  );

  if (builder.status === "loading") {
    return (
      <div className="study-builder-root">
        {titleBar}
        <main className="study-builder-content app-state-message" aria-busy="true">
          <p>학습 기록을 불러오는 중입니다…</p>
        </main>
      </div>
    );
  }

  if (builder.status === "error" || !builder.state) {
    return (
      <div className="study-builder-root">
        {titleBar}
        <main className="study-builder-content app-state-message" role="alert">
          <h1>학습 기록을 불러오지 못했습니다.</h1>
          <p>{builder.error}</p>
          <button type="button" onClick={builder.load}>다시 시도</button>
        </main>
      </div>
    );
  }

  const selectDocument = async (documentId, options = {}) => {
    const target = builder.documents.find((item) => item.id === documentId);
    const opened = await open(
      "spring-wiki",
      builder.state.book,
      documentId,
      { newTab: options.newTab === true },
    );
    if (opened && options.newTab !== true) setWikiDocumentMode("read");
    return opened ? (target ?? { id: documentId }) : null;
  };

  const createDocument = async (title, blocks) => {
    const created = await builder.createDocument(title, blocks);
    if (created) {
      setWikiDocumentMode("edit");
      replaceTabSession(
        updateActiveAppTab(
          tabSessionRef.current,
          createTabFor(
            created.bookId === "economics" ? "legacy" : "spring-wiki",
            created.bookId,
            created.id,
            created.title,
          ),
          { recordHistory: false },
        ),
      );
    }
    return created;
  };

  const saveDocument = async (title, blocks) => {
    const saved = await builder.saveDocument(title, blocks);
    if (saved) {
      replaceTabSession(
        updateActiveAppTab(
          tabSessionRef.current,
          createTabFor("spring-wiki", saved.bookId, saved.id, saved.title),
          { recordHistory: false },
        ),
      );
    }
    return saved;
  };

  const removeDocument = async () => {
    const removed = await builder.removeDocument();
    if (removed) setWikiDocumentMode("read");
    return removed;
  };

  const selectLegacyDocument = async (documentId, options = {}) => {
    const target = builder.documents.find((item) => item.id === documentId);
    const opened = await open("legacy", "economics", documentId, {
      newTab: options.newTab === true,
    });
    if (opened && options.newTab !== true) setWikiDocumentMode("read");
    return opened ? (target ?? { id: documentId }) : null;
  };

  const savePracticeNote = async (note, runSummary) =>
    builder.savePracticeNote(note, runSummary);

  const openPractice = async (stepId, options = {}) => {
    const step = stepId ? findPracticeStep(stepId) : null;
    return open(
      "practice",
      "spring",
      step?.pageId ?? builder.state.page,
      {
        newTab: options.newTab === true,
        statePatch: step ? { step: step.id, run: null } : {},
      },
    );
  };

  const screen = builder.state.screen;
  const springOpen = screen === "spring-wiki" || screen === "practice";
  const activeBook = builder.state.library.books.find(
    (book) => book.id === builder.state.book,
  );

  return (
    <div className="study-builder-root">
      {titleBar}
      <div className="study-builder-content" data-testid="study-builder-content">
        {screen === "home" ? (
          <HomeScreen
            library={builder.state.library}
            state={builder.state}
            onOpenSpringWiki={(event) =>
              void open("spring-wiki", "spring", "spring-chapter-00", {
                newTab: Boolean(event?.metaKey || event?.ctrlKey),
              })
            }
            onOpenPractice={(event) =>
              void open("practice", "spring", "spring-chapter-00", {
                newTab: Boolean(event?.metaKey || event?.ctrlKey),
              })
            }
            onOpenWiki={(book, event) =>
              void open(
                book.id === "economics" ? "legacy" : "spring-wiki",
                book.id,
                book.currentPageId,
                { newTab: Boolean(event?.metaKey || event?.ctrlKey) },
              )
            }
          />
        ) : null}
        {screen === "legacy" ? (
          <div className="screen-stage">
            <SpringWikiScreen
              document={builder.document}
              documents={builder.documents}
              bookTitle={activeBook?.title}
              documentMode={wikiDocumentMode}
              onDocumentModeChange={setWikiDocumentMode}
              onDirtyChange={(dirty) =>
                send({ type: dirty ? "EDIT_WIKI_BUFFER" : "SAVE_WIKI_DOCUMENT" })
              }
              registerCleanup={registerWikiCleanup}
              onSelectDocument={selectLegacyDocument}
              onCreateDocument={createDocument}
              onSaveDocument={saveDocument}
              onRemoveDocument={removeDocument}
              onHome={() => void open("home")}
            />
          </div>
        ) : null}
        {springOpen ? (
          <>
            <div className="screen-stage" hidden={screen !== "spring-wiki"}>
              <SpringWikiScreen
                document={builder.document}
                documents={builder.documents}
                bookTitle={activeBook?.title}
                operation={builder.operation}
                error={builder.error}
                documentMode={wikiDocumentMode}
                onDocumentModeChange={setWikiDocumentMode}
                onDirtyChange={(dirty) =>
                  send({ type: dirty ? "EDIT_WIKI_BUFFER" : "SAVE_WIKI_DOCUMENT" })
                }
                registerCleanup={registerWikiCleanup}
                onSelectDocument={selectDocument}
                onCreateDocument={createDocument}
                onSaveDocument={saveDocument}
                onRemoveDocument={removeDocument}
                onHome={() => void open("home")}
                onOpenPractice={(stepId, options) => void openPractice(stepId, options)}
              />
            </div>
            <div className="screen-stage" hidden={screen !== "practice"}>
              <PracticeScreen
                learningState={learning}
                onLearningEvent={send}
                registerCleanup={registerPracticeCleanup}
                onBeforeWorkspaceChange={async () => {
                  const event = await prepareNavigation("learning", "practice");
                  if (event === null) return false;
                  send(event);
                  return true;
                }}
                savedNote={builder.document?.blocks.some((block) =>
                  block.id.startsWith("practice-note-"),
                )}
                position={builder.state}
                onPositionChange={builder.updatePosition}
                onHome={() => void open("home")}
                onOpenWiki={(event) =>
                  void open("spring-wiki", "spring", builder.state.page, {
                    newTab: Boolean(event?.metaKey || event?.ctrlKey),
                  })
                }
                onNavigateStep={(step, event) =>
                  void openPractice(step.id, {
                    newTab: Boolean(event?.metaKey || event?.ctrlKey),
                  })
                }
                onSavedToWiki={savePracticeNote}
              />
            </div>
          </>
        ) : null}
      </div>
      {builder.status === "ready" && builder.error ? (
        <div className="app-operation-error" role="alert">{builder.error}</div>
      ) : null}
      {providerSettingsOpen ? (
        <ProviderSettingsDialog onClose={() => setProviderSettingsOpen(false)} />
      ) : null}
    </div>
  );
}
