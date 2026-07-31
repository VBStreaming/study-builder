const HOME_TAB_ID = "home";
let duplicateSequence = 0;
export const HOME_APP_TAB = Object.freeze({
  id: HOME_TAB_ID,
  screen: "home",
  book: "spring",
  page: "spring-chapter-00",
  step: null,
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
    left.step === right.step &&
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



function defaultTabId(screen, book, instanceId) {
  const suffix = instanceId ? `:${instanceId}` : "";
  if (screen === "legacy") return `legacy:${book}${suffix}`;
  return `course:${book}${suffix}`;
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
      id: input.id ?? defaultTabId(screen, book, input.instanceId),
      screen,
      book,
      page,
      step: Number.isInteger(input.step) ? input.step : null,
      title: input.title || "Spring Boot 실습",
      kind: "practice",
      closable: true,
    };
  }
  if (screen === "legacy") {
    return {
      id: input.id ?? defaultTabId(screen, book, input.instanceId),
      screen,
      book,
      page,
      step: null,
      title: input.title || "기초 경제학",
      kind: "wiki",
      closable: true,
    };
  }
  return {
    id: input.id ?? defaultTabId("spring-wiki", book, input.instanceId),
    screen: "spring-wiki",
    book,
    page,
    step: null,
    title: input.title || "위키",
    kind: "wiki",
    closable: true,
  };
}



export function createDuplicateAppTab(tab) {
  duplicateSequence += 1;
  return createAppTab({
    ...tab,
    id: undefined,
    instanceId: `${Date.now().toString(36)}-${duplicateSequence.toString(36)}`,
  });
}

export function createAppTabSession(initialTab = HOME_APP_TAB) {
  const tabs = initialTab.id === HOME_TAB_ID
    ? [initialTab]
    : [HOME_APP_TAB, initialTab];
  return {
    tabs,
    activeId: initialTab.id,
    history: [initialTab],
    historyIndex: 0,
    lastClosed: null,
  };
}

export function openAppTab(session, tab, options = {}) {
  const tabs = upsertTab(session.tabs, tab);
  if (options.activate === false) {
    return tabs === session.tabs ? session : { ...session, tabs };
  }
  if (options.recordHistory === false) {
    const history = [...session.history];
    if (history.length === 0) history.push(tab);
    else history[session.historyIndex] = tab;
    return {
      ...session,
      tabs,
      activeId: tab.id,
      history,
    };
  }

  const currentHistoryTab = session.history[session.historyIndex];
  if (currentHistoryTab && sameTab(currentHistoryTab, tab)) {
    if (tabs === session.tabs && session.activeId === tab.id) return session;
    return { ...session, tabs, activeId: tab.id };
  }
  const history = [
    ...session.history.slice(0, session.historyIndex + 1),
    tab,
  ];
  return {
    ...session,
    tabs,
    activeId: tab.id,
    history,
    historyIndex: history.length - 1,
  };
}

export function updateActiveAppTab(session, route, options = {}) {
  const active = findAppTab(session, session.activeId);
  const tab =
    active && active.id !== HOME_TAB_ID && route.screen !== "home"
      ? { ...route, id: active.id, closable: active.closable }
      : route;
  return openAppTab(session, tab, options);
}

export function updateAppTab(session, tab) {
  const tabs = upsertTab(session.tabs, tab);
  const history = session.history.map((entry, index) =>
    index === session.historyIndex && entry.id === tab.id ? tab : entry,
  );
  return tabs === session.tabs && history.every((entry, index) => entry === session.history[index])
    ? session
    : { ...session, tabs, history };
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
    .filter((entry) => entry.id !== tabId && available.has(entry.id));
  const historyAfterCurrent = session.history
    .slice(session.historyIndex + 1)
    .filter((entry) => entry.id !== tabId && available.has(entry.id));
  const activeTab = tabs.find((tab) => tab.id === activeId) ?? HOME_APP_TAB;
  if (!sameTab(historyBeforeCurrent.at(-1) ?? {}, activeTab)) {
    historyBeforeCurrent.push(activeTab);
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
    !available.has(session.history[nextIndex].id)
  ) {
    nextIndex += delta;
  }
  if (nextIndex < 0 || nextIndex >= session.history.length) return session;
  const destination = session.history[nextIndex];
  return {
    ...session,
    tabs: upsertTab(session.tabs, destination),
    activeId: destination.id,
    historyIndex: nextIndex,
  };
}

export function canMoveAppTabHistory(session, direction) {
  return moveAppTabHistory(session, direction) !== session;
}

export function findAppTab(session, tabId) {
  return session.tabs.find((tab) => tab.id === tabId) ?? null;
}
