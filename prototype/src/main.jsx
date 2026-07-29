if (import.meta.env.DEV) {
  void import("react-grab");
  void import("react-scan");
}

import React from "react";
import { createRoot } from "react-dom/client";
import { StudyBuilderApp } from "./StudyBuilderApp.jsx";
import "./styles.css";
import "./study-builder.css";
import "./ui/primitives.css";
import "./home/home-layout.css";
import "./home/home-components.css";
import "./practice/practice-layout.css";
import "./practice/practice-guide-tree.css";
import "./practice/practice-editor.css";
import "./practice/practice-agent.css";
import "./wiki/spring-wiki.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <StudyBuilderApp />
  </React.StrictMode>,
);
