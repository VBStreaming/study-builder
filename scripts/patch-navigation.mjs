import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();

async function patch(relativePath, transform) {
  const path = resolve(root, relativePath);
  const source = await readFile(path, "utf8");
  const next = transform(source);
  if (next !== source) await writeFile(path, next, "utf8");
}

function replaceOnce(source, before, after, label) {
  if (source.includes(after)) return source;
  const index = source.indexOf(before);
  if (index < 0) throw new Error(`${label} 적용 위치를 찾지 못했습니다.`);
  if (source.indexOf(before, index + before.length) >= 0) {
    throw new Error(`${label} 적용 위치가 둘 이상입니다.`);
  }
  return `${source.slice(0, index)}${after}${source.slice(index + before.length)}`;
}

function replaceRange(source, start, end, replacement, label) {
  if (source.includes(replacement)) return source;
  const startIndex = source.indexOf(start);
  if (startIndex < 0) throw new Error(`${label} 시작 위치를 찾지 못했습니다.`);
  const endIndex = source.indexOf(end, startIndex + start.length);
  if (endIndex < 0) throw new Error(`${label} 종료 위치를 찾지 못했습니다.`);
  return `${source.slice(0, startIndex)}${replacement}${source.slice(endIndex)}`;
}

await patch("prototype/src/hooks/useStudyBuilderState.js", (source) => {
  let next = replaceOnce(
    source,
    "async (screen, book = model.state?.book, page = model.state?.page) => {",
    "async (screen, book = model.state?.book, page = model.state?.page, statePatch = {}) => {",
    "화면 전환 상태 패치 인자",
  );
  next = replaceOnce(
    next,
    "const position = await updatePosition({ screen, book, page, mode });",
    "const position = await updatePosition({ screen, book, page, mode, ...statePatch });",
    "화면 전환 상태 패치 적용",
  );
  return next;
});

await patch("prototype/src/App.jsx", (source) => {
  let next = replaceOnce(
    source,
    "onClick={() => onNavigate(page[0])}",
    "onClick={(event) => onNavigate(page[0], event)}",
    "목차 페이지 modifier 클릭",
  );
  next = replaceOnce(
    next,
    "onClick={() => previous && onNavigate(previous.id)}",
    "onClick={(event) => previous && onNavigate(previous.id, event)}",
    "이전 페이지 modifier 클릭",
  );
  next = replaceOnce(
    next,
    "onClick={() => next && onNavigate(next.id)}",
    "onClick={(event) => next && onNavigate(next.id, event)}",
    "다음 페이지 modifier 클릭",
  );
  return next;
});


await patch("prototype/src/home/HomeScreen.jsx", (source) => {
  let next = replaceOnce(
    source,
    'className="library-main" onClick={() => onOpen(book)}',
    'className="library-main" onClick={(event) => onOpen(book, event)}',
    "홈 학습서 modifier 클릭",
  );
  next = replaceOnce(
    next,
    'const openWiki = () => onOpenWiki(book);',
    'const openWiki = (event) => onOpenWiki(book, event);',
    "최근 위키 modifier 클릭",
  );
  next = replaceOnce(
    next,
    'const openBook = (book) => {\n    if (book.kind === "practice") onOpenSpringWiki();\n    else onOpenWiki(book);\n  };',
    'const openBook = (book, event) => {\n    if (book.kind === "practice") onOpenSpringWiki(event);\n    else onOpenWiki(book, event);\n  };',
    "홈 학습서 이벤트 전달",
  );
  return next;
});

await patch("prototype/src/StudyBuilderApp.jsx", (source) => {
  let next = replaceOnce(
    source,
    `  closeAppTab,\n  createAppTab,\n  createAppTabSession,`,
    `  closeAppTab,\n  createAppTab,\n  createAppTabSession,\n  createDuplicateAppTab,`,
    "중복 탭 함수 import",
  );
  next = replaceOnce(
    next,
    `  reorderAppTab,\n  updateAppTab,`,
    `  reorderAppTab,\n  updateActiveAppTab,\n  updateAppTab,`,
    "현재 탭 갱신 함수 import",
  );

  const createTabFor = `  const createTabFor = useCallback(\n    (screen, book, page, title, step = builder.state?.step, instanceId) =>\n      createAppTab({\n        screen,\n        book,\n        page,\n        step,\n        instanceId,\n        title:\n          title ??\n          titleForLocation(\n            screen,\n            page,\n            builder.document,\n            builder.documents,\n            builder.state?.workspace,\n          ),\n      }),\n    [\n      builder.document,\n      builder.documents,\n      builder.state?.step,\n      builder.state?.workspace,\n    ],\n  );\n\n`;
  next = replaceRange(
    next,
    "  const createTabFor = useCallback(",
    "  useEffect(() => {",
    createTabFor,
    "탭 route 생성기",
  );

  const firstEffect = next.indexOf("  useEffect(() => {", next.indexOf(createTabFor));
  const secondEffect = next.indexOf("  useEffect(() => {", firstEffect + 1);
  if (firstEffect < 0 || secondEffect < 0) {
    throw new Error("탭 route 동기화 effect를 찾지 못했습니다.");
  }
  const syncEffect = `  useEffect(() => {\n    if (builder.status !== "ready" || !builder.state) return;\n    const route = createTabFor(\n      builder.state.screen,\n      builder.state.book,\n      builder.state.page,\n      undefined,\n      builder.state.step,\n    );\n    const previous = tabSessionRef.current;\n    const updated = builder.state.screen === "home"\n      ? openAppTab(previous, route, { recordHistory: false })\n      : updateActiveAppTab(previous, route, { recordHistory: false });\n    if (updated !== previous) replaceTabSession(updated);\n  }, [\n    builder.document?.title,\n    builder.state?.book,\n    builder.state?.page,\n    builder.state?.screen,\n    builder.state?.step,\n    builder.state?.workspace?.name,\n    builder.status,\n    createTabFor,\n    replaceTabSession,\n  ]);\n\n`;
  next = `${next.slice(0, firstEffect)}${syncEffect}${next.slice(secondEffect)}`;

  const navigateToTab = `  const navigateToTab = useCallback(\n    async (tab, statePatch = {}) => {\n      if (!builder.state) return false;\n      const target = tab.screen === "practice" ? "learning" : "wiki";\n      const event = await prepareNavigation(target, builder.state.screen);\n      if (event === null) return false;\n\n      const opened = await builder.open(\n        tab.screen,\n        tab.book,\n        tab.page,\n        {\n          ...(tab.screen === "practice" && Number.isInteger(tab.step)\n            ? { step: tab.step }\n            : {}),\n          ...statePatch,\n        },\n      );\n      if (!opened) return false;\n      send(event);\n      return true;\n    },\n    [builder, prepareNavigation, send],\n  );\n\n`;
  next = replaceRange(
    next,
    "  const navigateToTab = useCallback(",
    "  const open = useCallback(",
    navigateToTab,
    "탭 route 이동",
  );

  const openFunction = `  const open = useCallback(\n    async (screen, book, page, options = {}) => {\n      if (!builder.state) return false;\n      const destinationBook = book ?? builder.state.book;\n      const destinationPage = page ?? builder.state.page;\n      const destinationStep = options.statePatch?.step ?? builder.state.step;\n      const route = createTabFor(\n        screen,\n        destinationBook,\n        destinationPage,\n        undefined,\n        destinationStep,\n      );\n      const tab = options.newTab ? createDuplicateAppTab(route) : route;\n      const previous = tabSessionRef.current;\n      if (options.newTab) {\n        replaceTabSession(openAppTab(previous, tab, { activate: false }));\n        return true;\n      }\n      const updated = updateActiveAppTab(previous, tab);\n      const destination = findAppTab(updated, updated.activeId) ?? tab;\n      replaceTabSession(updated);\n      const opened = await navigateToTab(destination, options.statePatch);\n      if (!opened) replaceTabSession(previous);\n      return opened;\n    },\n    [builder.state, createTabFor, navigateToTab, replaceTabSession],\n  );\n\n`;
  next = replaceRange(
    next,
    "  const open = useCallback(",
    "  const activateTab = useCallback(",
    openFunction,
    "브라우저식 탭 open",
  );

  next = replaceRange(
    next,
    "  const openNewDocument = async () => {",
    "  const titleBar = (",
    `  const openNewDocument = async () => {
    if (!builder.state) return;
    const previous = tabSessionRef.current;
    const wikiRoute = createTabFor(
      "spring-wiki",
      builder.state.book,
      builder.state.page,
    );
    if (!(await navigateToTab(wikiRoute))) return;
    const created = await builder.createDocument();
    if (!created) return;
    send({ type: "EDIT_DOCUMENT" });
    const createdTab = createDuplicateAppTab(
      createTabFor("spring-wiki", created.bookId, created.id, created.title),
    );
    replaceTabSession(openAppTab(previous, createdTab));
  };

`,
    "새 문서 독립 탭",
  );

  next = replaceRange(
    next,
    "  const selectDocument = async (documentId) => {",
    "  const createDocument = async (title, blocks) => {",
    `  const selectDocument = async (documentId, options = {}) => {\n    const target = builder.documents.find((item) => item.id === documentId);\n    const opened = await open(\n      "spring-wiki",\n      builder.state.book,\n      documentId,\n      { newTab: options.newTab === true },\n    );\n    return opened ? (target ?? { id: documentId }) : null;\n  };\n\n`,
    "위키 문서 현재/새 탭 이동",
  );

  next = replaceRange(
    next,
    "  const createDocument = async (title, blocks) => {",
    "  const saveDocument = async (title, blocks) => {",
    `  const createDocument = async (title, blocks) => {\n    const created = await builder.createDocument(title, blocks);\n    if (created) {\n      replaceTabSession(\n        updateActiveAppTab(\n          tabSessionRef.current,\n          createTabFor("spring-wiki", created.bookId, created.id, created.title),\n          { recordHistory: false },\n        ),\n      );\n    }\n    return created;\n  };\n\n`,
    "새 문서 현재 탭 유지",
  );

  next = replaceRange(
    next,
    "  const saveDocument = async (title, blocks) => {",
    "  const removeDocument = async () => {",
    `  const saveDocument = async (title, blocks) => {\n    const saved = await builder.saveDocument(title, blocks);\n    if (saved) {\n      replaceTabSession(\n        updateActiveAppTab(\n          tabSessionRef.current,\n          createTabFor("spring-wiki", saved.bookId, saved.id, saved.title),\n          { recordHistory: false },\n        ),\n      );\n    }\n    return saved;\n  };\n\n`,
    "저장한 문서 현재 탭 유지",
  );

  next = replaceRange(
    next,
    "  const removeDocument = async () => {",
    "  const savePracticeNote = async (note, runSummary) => {",
    `  const removeDocument = async () => builder.removeDocument();\n\n`,
    "문서 삭제 route 동기화",
  );

  next = replaceRange(
    next,
    "  const savePracticeNote = async (note, runSummary) => {",
    "  const openPractice = async (stepId) => {",
    `  const savePracticeNote = async (note, runSummary) =>\n    builder.savePracticeNote(note, runSummary);\n\n`,
    "실습 노트 route 동기화",
  );

  next = replaceRange(
    next,
    "  const openPractice = async (stepId) => {",
    "  const screen = builder.state.screen;",
    `  const openPractice = async (stepId, options = {}) => {\n    const step = stepId ? findPracticeStep(stepId) : null;\n    return open(\n      "practice",\n      "spring",\n      step?.pageId ?? builder.state.page,\n      {\n        newTab: options.newTab === true,\n        statePatch: step ? { step: step.id, run: null } : {},\n      },\n    );\n  };\n\n`,
    "실습 단계 현재/새 탭 이동",
  );

  next = replaceOnce(
    next,
    "onOpenPractice={(stepId) => void openPractice(stepId)}",
    "onOpenPractice={(stepId, options) => void openPractice(stepId, options)}",
    "위키 실습 modifier 전달",
  );

  next = replaceOnce(
    next,
    `                onHome={() => void open("home")}\n                onOpenWiki={() => void open("spring-wiki")}\n                onSavedToWiki={savePracticeNote}`,
    `                onHome={() => void open("home")}\n                onOpenWiki={(event) =>\n                  void open("spring-wiki", "spring", builder.state.page, {\n                    newTab: Boolean(event?.metaKey || event?.ctrlKey),\n                  })\n                }\n                onNavigateStep={(step, event) =>\n                  void openPractice(step.id, {\n                    newTab: Boolean(event?.metaKey || event?.ctrlKey),\n                  })\n                }\n                onSavedToWiki={savePracticeNote}`,
    "실습 화면 modifier 전달",
  );
  next = replaceOnce(
    next,
    `            onOpenSpringWiki={() =>
              void open("spring-wiki", "spring", "spring-chapter-00")
            }
            onOpenPractice={() =>
              void open("practice", "spring", "spring-chapter-00")
            }`,
    `            onOpenSpringWiki={(event) =>
              void open("spring-wiki", "spring", "spring-chapter-00", {
                newTab: Boolean(event?.metaKey || event?.ctrlKey),
              })
            }
            onOpenPractice={(event) =>
              void open("practice", "spring", "spring-chapter-00", {
                newTab: Boolean(event?.metaKey || event?.ctrlKey),
              })
            }`,
    "홈 계속 학습 modifier 전달",
  );
  next = replaceOnce(
    next,
    `            onOpenWiki={(book) =>
              void open(
                book.id === "economics" ? "legacy" : "spring-wiki",
                book.id,
                book.currentPageId,
              )
            }`,
    `            onOpenWiki={(book, event) =>
              void open(
                book.id === "economics" ? "legacy" : "spring-wiki",
                book.id,
                book.currentPageId,
                { newTab: Boolean(event?.metaKey || event?.ctrlKey) },
              )
            }`,
    "홈 위키 modifier 전달",
  );
  return next;
});

console.log("Browser-style wiki and practice tabs applied.");
