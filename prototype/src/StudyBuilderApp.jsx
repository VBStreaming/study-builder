import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { App as LegacyWiki } from "./App.jsx";
import { HomeScreen } from "./home/HomeScreen.jsx";
import { PracticeScreen } from "./practice/PracticeScreen.jsx";
import { findPracticeStep } from "./practice/practiceData.js";
import { SpringWikiScreen } from "./wiki/SpringWikiScreen.jsx";
import { ComponentShowcase } from "./ui/ComponentShowcase.jsx";
import { IconAction } from "./ui/UiPrimitives.jsx";
import { WindowTitleBar } from "./window/WindowTitleBar.jsx";
import {
  canMoveAppTabHistory,
  closeAppTab,
  createAppTab,
  createAppTabSession,
  findAppTab,
  moveAppTabHistory,
  openAppTab,
  reorderAppTab,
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
    (screen, book, page, title) =>
      createAppTab({
        screen,
        book,
        page,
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
    [builder.document, builder.documents, builder.state?.workspace],
  );

  useEffect(() => {
    if (builder.status !== "ready" || !builder.state) return;
    const tab = createTabFor(
      builder.state.screen,
      builder.state.book,
      builder.state.page,
    );
    const next = openAppTab(tabSessionRef.current, tab);
    if (next !== tabSessionRef.current) replaceTabSession(next);
  }, [
    builder.document?.title,
    builder.state?.book,
    builder.state?.page,
    builder.state?.screen,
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
    async (tab) => {
      if (!builder.state) return false;
      const target = tab.screen === "practice" ? "learning" : "wiki";
      const event = await prepareNavigation(target, builder.state.screen);
      if (event === null) return false;

      const opened = await builder.open(tab.screen, tab.book, tab.page);
      if (!opened) return false;
      send(event);
      return true;
    },
    [builder, prepareNavigation, send],
  );

  const open = useCallback(
    async (screen, book, page) => {
      if (!builder.state) return false;
      const destinationBook = book ?? builder.state.book;
      const destinationPage = page ?? builder.state.page;
      const tab = createTabFor(screen, destinationBook, destinationPage);
      const previous = tabSessionRef.current;
      replaceTabSession(openAppTab(previous, tab));
      const opened = await navigateToTab(tab);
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

  const openNewDocument = async () => {
    if (!builder.state) return;
    if (!(await open("spring-wiki", builder.state.book, builder.state.page))) return;
    const created = await builder.createDocument();
    if (!created) return;
    send({ type: "EDIT_DOCUMENT" });
    replaceTabSession(
      openAppTab(
        tabSessionRef.current,
        createTabFor("spring-wiki", created.bookId, created.id, created.title),
      ),
    );
  };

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
      onNewTab={() => void openNewDocument()}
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

  const selectDocument = async (documentId) => {
    const selected = await builder.selectDocument(documentId);
    if (selected) {
      replaceTabSession(
        openAppTab(
          tabSessionRef.current,
          createTabFor("spring-wiki", selected.bookId, selected.id, selected.title),
        ),
      );
    }
    return selected;
  };

  const createDocument = async (title, blocks) => {
    const created = await builder.createDocument(title, blocks);
    if (created) {
      replaceTabSession(
        openAppTab(
          tabSessionRef.current,
          createTabFor("spring-wiki", created.bookId, created.id, created.title),
        ),
      );
    }
    return created;
  };

  const saveDocument = async (title, blocks) => {
    const saved = await builder.saveDocument(title, blocks);
    if (saved) {
      replaceTabSession(
        updateAppTab(
          tabSessionRef.current,
          createTabFor("spring-wiki", saved.bookId, saved.id, saved.title),
        ),
      );
    }
    return saved;
  };

  const removeDocument = async () => {
    const removing = builder.document;
    const removed = await builder.removeDocument();
    if (!removed || !removing) return removed;
    replaceTabSession(
      closeAppTab(
        tabSessionRef.current,
        createTabFor("spring-wiki", removing.bookId, removing.id, removing.title).id,
      ),
    );
    return removed;
  };

  const savePracticeNote = async (note, runSummary) => {
    const saved = await builder.savePracticeNote(note, runSummary);
    if (saved) {
      replaceTabSession(
        openAppTab(
          tabSessionRef.current,
          createTabFor("spring-wiki", saved.bookId, saved.id, saved.title),
        ),
      );
    }
    return saved;
  };

  const openPractice = async (stepId) => {
    const step = stepId ? findPracticeStep(stepId) : null;
    if (
      step &&
      !(await builder.updatePosition({
        step: step.id,
        page: step.pageId,
        run: null,
      }))
    ) {
      return false;
    }
    return open("practice", "spring", step?.pageId ?? builder.state.page);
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
            onOpenSpringWiki={() =>
              void open("spring-wiki", "spring", "spring-chapter-00")
            }
            onOpenPractice={() =>
              void open("practice", "spring", "spring-chapter-00")
            }
            onOpenWiki={(book) =>
              void open(
                book.id === "economics" ? "legacy" : "spring-wiki",
                book.id,
                book.currentPageId,
              )
            }
          />
        ) : null}
        {screen === "legacy" ? (
          <div className="legacy-stage">
            <LegacyWiki />
            <IconAction
              className="legacy-home-overlay"
              label="홈으로"
              onClick={() => void open("home")}
            >
              <ArrowLeft size={18} />
            </IconAction>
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
                documentMode={learning.document}
                onDocumentModeChange={(mode) =>
                  send({ type: mode === "edit" ? "EDIT_DOCUMENT" : "READ_DOCUMENT" })
                }
                onDirtyChange={(dirty) =>
                  send({ type: dirty ? "EDIT_WIKI_BUFFER" : "SAVE_WIKI_DOCUMENT" })
                }
                registerCleanup={registerWikiCleanup}
                onSelectDocument={selectDocument}
                onCreateDocument={createDocument}
                onSaveDocument={saveDocument}
                onRemoveDocument={removeDocument}
                onHome={() => void open("home")}
                onOpenPractice={(stepId) => void openPractice(stepId)}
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
                onOpenWiki={() => void open("spring-wiki")}
                onSavedToWiki={savePracticeNote}
              />
            </div>
          </>
        ) : null}
      </div>
      {builder.status === "ready" && builder.error ? (
        <div className="app-operation-error" role="alert">{builder.error}</div>
      ) : null}
    </div>
  );
}
