import { useEffect, useRef, useState } from "react";
import { scheduleLayoutSave } from "../practice/practice-layout.js";

export function usePracticeLayout({ initialLayout, onPositionChange }) {
  const [navigationWidth, setNavigationWidth] = useState(
    initialLayout.navigationWidth,
  );
  const [guideWidth, setGuideWidth] = useState(initialLayout.guideWidth);
  const [fileTreeWidth, setFileTreeWidth] = useState(
    initialLayout.fileTreeWidth,
  );
  const [terminalHeight, setTerminalHeight] = useState(
    initialLayout.terminalHeight,
  );
  const skipInitialSave = useRef(true);
  const positionChangeRef = useRef(onPositionChange);
  positionChangeRef.current = onPositionChange;

  useEffect(() => {
    if (skipInitialSave.current) {
      skipInitialSave.current = false;
      return undefined;
    }
    return scheduleLayoutSave(() => {
      void positionChangeRef.current({
        layout: {
          navigationWidth,
          guideWidth,
          fileTreeWidth,
          terminalHeight,
        },
      });
    });
  }, [fileTreeWidth, guideWidth, navigationWidth, terminalHeight]);

  const compact = window.innerWidth <= 1080;
  const medium = window.innerWidth <= 1280;
  return {
    compact,
    values: {
      nav: navigationWidth ?? (compact ? 56 : medium ? 216 : 240),
      guide: guideWidth ?? (compact ? 260 : medium ? 320 : 380),
      file: fileTreeWidth ?? (compact ? 168 : medium ? 176 : 184),
      terminal: terminalHeight ?? 240,
    },
    style: {
      ...(navigationWidth && {
        "--practice-nav-width": `${navigationWidth}px`,
      }),
      ...(guideWidth && { "--guide-width": `${guideWidth}px` }),
      ...(fileTreeWidth && { "--file-tree-width": `${fileTreeWidth}px` }),
      ...(terminalHeight && { "--terminal-height": `${terminalHeight}px` }),
    },
    setNavigationWidth,
    setGuideWidth,
    setFileTreeWidth,
    setTerminalHeight,
    reset: () => {
      setNavigationWidth(null);
      setGuideWidth(null);
      setFileTreeWidth(null);
      setTerminalHeight(null);
    },
  };
}
