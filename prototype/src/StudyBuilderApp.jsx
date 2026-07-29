import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { App as LegacyWiki } from "./App.jsx";
import { HomeScreen } from "./home/HomeScreen.jsx";
import { PracticeScreen } from "./practice/PracticeScreen.jsx";
import { SpringWikiScreen } from "./wiki/SpringWikiScreen.jsx";
import { ComponentShowcase } from "./ui/ComponentShowcase.jsx";
import { IconAction } from "./ui/UiPrimitives.jsx";

export function StudyBuilderApp() {
  const [screen, setScreen] = useState("home");
  const [savedNote, setSavedNote] = useState(false);

  if (window.location.hash === "#showcase") {
    return <ComponentShowcase />;
  }

  return (
    <div className="study-builder-root">
      {screen === "home" ? (
        <HomeScreen
          onOpenLegacyWiki={() => setScreen("legacy")}
          onOpenSpringWiki={() => setScreen("spring-wiki")}
          onOpenPractice={() => setScreen("practice")}
        />
      ) : null}
      {screen === "legacy" ? (
        <div className="legacy-stage">
          <LegacyWiki />
          <IconAction
            className="legacy-home-overlay"
            label="홈으로"
            onClick={() => setScreen("home")}
          >
            <ArrowLeft size={18} />
          </IconAction>
        </div>
      ) : null}
      {screen === "spring-wiki" ? (
        <SpringWikiScreen
          savedNote={savedNote}
          onHome={() => setScreen("home")}
          onOpenPractice={() => setScreen("practice")}
        />
      ) : null}
      {screen === "practice" ? (
        <PracticeScreen
          savedNote={savedNote}
          onHome={() => setScreen("home")}
          onOpenWiki={() => setScreen("spring-wiki")}
          onSavedToWiki={() => {
            setSavedNote(true);
            setScreen("spring-wiki");
          }}
        />
      ) : null}
    </div>
  );
}
