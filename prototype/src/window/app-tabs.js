const HOME_TAB_ID = "home";

export const HOME_APP_TAB = Object.freeze({
  id: HOME_TAB_ID,
  screen: "home",
  book: "spring",
  page: "spring-chapter-00",
  title: "홈",
  kind: "home",
  closable: false,
});

function sameTab(left, right) {
  return (
    left.id === right.id &&
    left.screen === right.screen &&
    left.book === right.book &&
    left.page === right.page &&
    left.title === right.title &&
    left.kind === right.kind &&
    left.closable === right.closable
  );
}

function upsertTab(tabs, tab) {
  const index = tabs.findIndex((candidate) => candidate.id === tab.id);
  if (index < 0) return [...tabs, tab];
  if (sameTab(tabs[index], tab)) return tabs;
  return tabs.map((candidate, candidateIndex) =>
    candidateIndex === index ? tab : candidate,
  );
}

function normalizeHistory(history, tabs, activeId) {
  const available = new Set(tabs.map((tab) => tab.id));
  const filtered = history.filter((id) => available.has(id));
  if (filtered.at(-1) !== activeId) filtered.push(activeId);
  return filtered;
}

export function createAppTab(input) {
  const screen = input.screen;
  const book = input.book || HOME_APP_TAB.book;
  const page = input.page || HOME_APP_TAB.page;

  if (screen === "home") {
    return { ...HOME_APP_TAB, book, page };
  }
  if (screen === "practice") {
    return {
      id: `practice:${book}:${page}`,
      screen,
      book,
      page,
      title: input.title || "Spring Boot 실습",
      kind: "practice",
      closable: true,
    };
  }
  if (screen === "legacy") {
    return {
      id: `legacy:${book}:${page}`,
      screen,
      book,
      page,
      title: input.title || "기초 경제학",
      kind: "wiki",
      closable: true,
    };
  }
  return {
    id: `wiki:${book}:${page}`,
    screen: "spring-wiki",
    book,
    page,
    title: input.title || "Spring Boot 위키",
    kind: "wiki",
    closable: true,
  };
}

export function createAppTabSession(initialTab = HOME_APP_TAB) {
  const tabs = initialTab.id === HOME_TAB_ID
    ? [initialTab]
    : [HOME_APP_TAB, initialTab];
  return {
    tabs,
    activeId: initialTab.id,
    history: [initialTab.id],
    historyIndex: 0,
    lastClosed: null,
  };
}

export function openAppTab(session, tab, options = {}) {
  const tabs = upsertTab(session.tabs, tab);
  if (options.recordHistory === false) {
    const history = normalizeHistory(session.history, tabs, tab.id);
    return {
      ...session,
      tabs,
      activeId: tab.id,
      history,
      historyIndex: history.length - 1,
    };
  }

  const currentHistoryId = session.history[session.historyIndex];
  if (currentHistoryId === tab.id) {
    if (tabs === session.tabs && session.activeId === tab.id) return session;
    return { ...session, tabs, activeId: tab.id };
  }
  const history = [
    ...session.history.slice(0, session.historyIndex + 1),
    tab.id,
  ];
  return {
    ...session,
    tabs,
    activeId: tab.id,
    history,
    historyIndex: history.length - 1,
  };
}

export function updateAppTab(session, tab) {
  const tabs = upsertTab(session.tabs, tab);
  return tabs === session.tabs ? session : { ...session, tabs };
}

/** @param {string} sourceId @param {string | null} targetId */
export function reorderAppTab(session, sourceId, targetId = null) {
  if (sourceId === HOME_TAB_ID || sourceId === targetId) return session;
  const sourceIndex = session.tabs.findIndex((tab) => tab.id === sourceId);
  if (sourceIndex < 0) return session;
  const tabs = [...session.tabs];
  const [source] = tabs.splice(sourceIndex, 1);
  const targetIndex = targetId === null
    ? tabs.length
    : tabs.findIndex((tab) => tab.id === targetId);
  if (targetIndex < 0) return session;
  tabs.splice(Math.max(1, targetIndex), 0, source);
  return { ...session, tabs };
}

export function closeAppTab(session, tabId) {
  const index = session.tabs.findIndex((tab) => tab.id === tabId);
  const closing = session.tabs[index];
  if (index < 0 || !closing?.closable) return session;

  const tabs = session.tabs.filter((tab) => tab.id !== tabId);
  const activeId = session.activeId === tabId
    ? (tabs[index] ?? tabs[index - 1] ?? tabs[0] ?? HOME_APP_TAB).id
    : session.activeId;
  const available = new Set(tabs.map((tab) => tab.id));
  const historyBeforeCurrent = session.history
    .slice(0, session.historyIndex + 1)
    .filter((id) => id !== tabId && available.has(id));
  const historyAfterCurrent = session.history
    .slice(session.historyIndex + 1)
    .filter((id) => id !== tabId && available.has(id));
  if (historyBeforeCurrent.at(-1) !== activeId) {
    historyBeforeCurrent.push(activeId);
  }
  const history = [...historyBeforeCurrent, ...historyAfterCurrent];
  return {
    ...session,
    tabs,
    activeId,
    history,
    historyIndex: Math.max(0, historyBeforeCurrent.length - 1),
    lastClosed: closing,
  };
}

export function moveAppTabHistory(session, direction) {
  const delta = direction === "back" ? -1 : 1;
  const available = new Set(session.tabs.map((tab) => tab.id));
  let nextIndex = session.historyIndex + delta;
  while (
    nextIndex >= 0 &&
    nextIndex < session.history.length &&
    !available.has(session.history[nextIndex])
  ) {
    nextIndex += delta;
  }
  if (nextIndex < 0 || nextIndex >= session.history.length) return session;
  return {
    ...session,
    activeId: session.history[nextIndex],
    historyIndex: nextIndex,
  };
}

export function canMoveAppTabHistory(session, direction) {
  return moveAppTabHistory(session, direction) !== session;
}

export function findAppTab(session, tabId) {
  return session.tabs.find((tab) => tab.id === tabId) ?? null;
}
