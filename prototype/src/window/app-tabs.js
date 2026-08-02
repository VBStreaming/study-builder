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
    historyByTab: { [initialTab.id]: { entries: [initialTab], index: 0 } },
    lastClosed: null,
  };
}

export function openAppTab(session, tab, options = {}) {
  const tabs = upsertTab(session.tabs, tab);
  if (options.activate === false) {
    return tabs === session.tabs ? session : { ...session, tabs };
  }
  if (options.recordHistory === false) {
    const current = session.historyByTab[tab.id] ?? { entries: [], index: 0 };
    const entries = [...current.entries];
    if (entries.length === 0) entries.push(tab);
    else entries[current.index] = tab;
    return {
      ...session,
      tabs,
      activeId: tab.id,
      historyByTab: { ...session.historyByTab, [tab.id]: { entries, index: current.index } },
    };
  }

  const current = session.historyByTab[tab.id] ?? { entries: [], index: -1 };
  const currentHistoryTab = current.entries[current.index];
  if (currentHistoryTab && sameTab(currentHistoryTab, tab)) {
    if (tabs === session.tabs && session.activeId === tab.id) return session;
    return { ...session, tabs, activeId: tab.id };
  }
  const entries = [
    ...current.entries.slice(0, current.index + 1),
    tab,
  ];
  return {
    ...session,
    tabs,
    activeId: tab.id,
    historyByTab: {
      ...session.historyByTab,
      [tab.id]: { entries, index: entries.length - 1 },
    },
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
  const current = session.historyByTab[tab.id];
  if (!current) return tabs === session.tabs ? session : { ...session, tabs };
  const entries = current.entries.map((entry, index) => index === current.index ? tab : entry);
  return { ...session, tabs, historyByTab: { ...session.historyByTab, [tab.id]: { ...current, entries } } };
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
  const historyByTab = { ...session.historyByTab };
  delete historyByTab[tabId];
  const activeTab = tabs.find((tab) => tab.id === activeId) ?? HOME_APP_TAB;
  if (!historyByTab[activeId]) historyByTab[activeId] = { entries: [activeTab], index: 0 };
  return {
    ...session,
    tabs,
    activeId,
    historyByTab,
    lastClosed: closing,
  };
}

export function moveAppTabHistory(session, direction) {
  const delta = direction === "back" ? -1 : 1;
  const current = session.historyByTab[session.activeId];
  if (!current) return session;
  const nextIndex = current.index + delta;
  if (nextIndex < 0 || nextIndex >= current.entries.length) return session;
  const destination = current.entries[nextIndex];
  return {
    ...session,
    tabs: upsertTab(session.tabs, destination),
    historyByTab: {
      ...session.historyByTab,
      [session.activeId]: { ...current, index: nextIndex },
    },
  };
}

export function canMoveAppTabHistory(session, direction) {
  return moveAppTabHistory(session, direction) !== session;
}

export function findAppTab(session, tabId) {
  return session.tabs.find((tab) => tab.id === tabId) ?? null;
}
