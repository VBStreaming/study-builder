if (import.meta.env.DEV) {
  void import("react-grab");
  void import("react-scan");
}

import React from "react";
import { createRoot } from "react-dom/client";
import { StudyBuilderApp } from "./StudyBuilderApp.jsx";
import "./styles.css";
import "./study-builder.css";
import "./window/window-titlebar.css";
import "./ui/primitives.css";
import "./home/home-layout.css";
import "./home/home-components.css";
import "./practice/practice-layout.css";
import "./practice/practice-guide-tree.css";
import "./practice/vscode-explorer.css";
import "./practice/practice-editor.css";
import "./practice/practice-agent.css";
import "./practice/runtime-fixes.css";
import "./wiki/spring-wiki.css";

const userAgent = navigator.userAgent;
const platform = /Macintosh|Mac OS X/u.test(userAgent)
  ? "macos"
  : /Windows/u.test(userAgent)
    ? "windows"
    : "linux";
document.documentElement.dataset.runtime = window.studyBuilder ? "electron" : "browser";
document.documentElement.dataset.platform = platform;

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <StudyBuilderApp />
  </React.StrictMode>,
);
