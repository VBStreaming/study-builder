import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { App as LegacyWiki } from "./App.jsx";
import { HomeScreen } from "./home/HomeScreen.jsx";
import { PracticeScreen } from "./practice/PracticeScreen.jsx";
import { SpringWikiScreen } from "./wiki/SpringWikiScreen.jsx";
import { ComponentShowcase } from "./ui/ComponentShowcase.jsx";
import { IconAction } from "./ui/UiPrimitives.jsx";
import { useStudyBuilderState } from "./hooks/useStudyBuilderState.js";
import {
  createLearningState,
  transitionLearningState,
} from "./state/learning-state.js";

export function StudyBuilderApp() {
  const builder = useStudyBuilderState();
  const [learning, setLearning] = useState(createLearningState);
  const learningRef = useRef(learning);
  const wikiCleanupRef = useRef(null);
  const practiceCleanupRef = useRef(null);
  const restoredRef = useRef(false);
  learningRef.current = learning;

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

  if (window.location.hash === "#showcase") {
    return <ComponentShowcase />;
  }

  if (builder.status === "loading") {
    return (
      <main className="app-state-message" aria-busy="true">
        <p>학습 기록을 불러오는 중입니다…</p>
      </main>
    );
  }

  if (builder.status === "error" || !builder.state) {
    return (
      <main className="app-state-message" role="alert">
        <h1>학습 기록을 불러오지 못했습니다.</h1>
        <p>{builder.error}</p>
        <button type="button" onClick={builder.load}>다시 시도</button>
      </main>
    );
  }

  const prepareNavigation = async (target, activeScreen) => {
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
  };

  const open = async (screen, book, page) => {
    const target = screen === "practice" ? "learning" : "wiki";
    const event = await prepareNavigation(target, builder.state.screen);
    if (event === null) return;
    const result = await builder.open(screen, book, page);
    if (result) send(event);
  };

  const screen = builder.state.screen;
  const springOpen = screen === "spring-wiki" || screen === "practice";

  return (
    <div className="study-builder-root">
      {screen === "home" ? (
        <HomeScreen
          onOpenLegacyWiki={() =>
            void open("legacy", "economics", "economics-inflation")
          }
          onOpenSpringWiki={() =>
            void open("spring-wiki", "spring", "spring-controller")
          }
          onOpenPractice={() =>
            void open("practice", "spring", "spring-controller")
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
          <div hidden={screen !== "spring-wiki"}>
            <SpringWikiScreen
              document={builder.document}
              documents={builder.documents}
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
              onSelectDocument={builder.selectDocument}
              onCreateDocument={builder.createDocument}
              onSaveDocument={builder.saveDocument}
              onRemoveDocument={builder.removeDocument}
              onHome={() => void open("home")}
              onOpenPractice={() => void open("practice")}
            />
          </div>
          <div hidden={screen !== "practice"}>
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
              onSavedToWiki={builder.savePracticeNote}
            />
          </div>
        </>
      ) : null}
      {builder.status === "ready" && builder.error ? (
        <div className="app-operation-error" role="alert">{builder.error}</div>
      ) : null}
    </div>
  );
}
