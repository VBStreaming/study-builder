import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { App as LegacyWiki } from "./App.jsx";
import { HomeScreen } from "./home/HomeScreen.jsx";
import { PracticeScreen } from "./practice/PracticeScreen.jsx";
import { SpringWikiScreen } from "./wiki/SpringWikiScreen.jsx";
import { ComponentShowcase } from "./ui/ComponentShowcase.jsx";
import { IconAction } from "./ui/UiPrimitives.jsx";
import { useStudyBuilderState } from "./hooks/useStudyBuilderState.js";

export function StudyBuilderApp() {
  const builder = useStudyBuilderState();
  const [wikiDirty, setWikiDirty] = useState(false);
  const [practiceDirty, setPracticeDirty] = useState(false);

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

  const confirmLeave = () =>
    (!wikiDirty && !practiceDirty) ||
    window.confirm("저장하지 않은 변경사항이 있습니다. 이 화면을 떠날까요?");

  const open = async (screen, book, page) => {
    if (!confirmLeave()) return;
    const result = await builder.open(screen, book, page);
    if (result) {
      setWikiDirty(false);
      setPracticeDirty(false);
    }
  };

  const screen = builder.state.screen;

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
      {screen === "spring-wiki" ? (
        <SpringWikiScreen
          document={builder.document}
          documents={builder.documents}
          operation={builder.operation}
          error={builder.error}
          onDirtyChange={setWikiDirty}
          onSelectDocument={builder.selectDocument}
          onCreateDocument={builder.createDocument}
          onSaveDocument={builder.saveDocument}
          onRemoveDocument={builder.removeDocument}
          onHome={() => void open("home")}
          onOpenPractice={() => void open("practice")}
        />
      ) : null}
      {screen === "practice" ? (
        <PracticeScreen
          savedNote={builder.document?.blocks.some((block) =>
            block.id.startsWith("practice-note-"),
          )}
          position={builder.state}
          onPositionChange={builder.updatePosition}
          onDirtyChange={setPracticeDirty}
          onHome={() => void open("home")}
          onOpenWiki={() => void open("spring-wiki")}
          onSavedToWiki={builder.savePracticeNote}
        />
      ) : null}
      {builder.status === "ready" && builder.error ? (
        <div className="app-operation-error" role="alert">{builder.error}</div>
      ) : null}
    </div>
  );
}
