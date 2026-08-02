import { describe, expect, it } from "vitest"
import {
  HOME_APP_TAB,
  canMoveAppTabHistory,
  closeAppTab,
  createAppTab,
  createAppTabSession,
  createDuplicateAppTab,
  moveAppTabHistory,
  openAppTab,
  reorderAppTab,
  updateActiveAppTab,
  updateAppTab,
} from "../../src/window/app-tabs.js"

describe("application title-bar tabs", () => {
  const wiki = createAppTab({
    screen: "spring-wiki",
    book: "spring",
    page: "spring-controller",
    title: "Controller에서 요청 받기",
  })
  const practice = createAppTab({
    screen: "practice",
    book: "spring",
    page: "spring-controller",
    step: 3,
    title: "spring-study-board · 실습",
  })
  const economics = createAppTab({
    screen: "legacy",
    book: "economics",
    page: "economics-inflation",
    title: "03-2. 기준금리",
  })

  it("keeps wiki-only books on their approved reading surface", () => {
    expect(economics).toMatchObject({
      id: "legacy:economics",
      screen: "legacy",
      kind: "wiki",
      title: "03-2. 기준금리",
    })
  })

  it("reuses one primary course tab while routes and modes change", () => {
    const nextPage = createAppTab({
      screen: "spring-wiki",
      book: "spring",
      page: "spring-service",
      title: "Service",
    })
    const initial = openAppTab(createAppTabSession(), wiki)
    const navigated = updateActiveAppTab(initial, nextPage)
    const practiceRoute = updateActiveAppTab(navigated, practice)

    expect(nextPage.id).toBe(wiki.id)
    expect(practice.id).toBe(wiki.id)
    expect(practiceRoute.tabs).toHaveLength(2)
    expect(practiceRoute.tabs[1]).toMatchObject({
      id: "course:spring",
      screen: "practice",
      page: "spring-controller",
      step: 3,
    })
  })

  it("opens a modifier-click route as an independent background tab", () => {
    const initial = openAppTab(createAppTabSession(), wiki)
    const secondary = createDuplicateAppTab(createAppTab({
      screen: "spring-wiki",
      book: "spring",
      page: "spring-service",
      title: "Service",
    }))
    const opened = openAppTab(initial, secondary, { activate: false })

    expect(opened.activeId).toBe(wiki.id)
    expect(opened.tabs.map((tab: { readonly id: string }) => tab.id)).toEqual([
      HOME_APP_TAB.id,
      wiki.id,
      secondary.id,
    ])
  })

  it("keeps browser history for route changes inside one tab", () => {
    const first = openAppTab(createAppTabSession(), wiki)
    const secondRoute = createAppTab({
      screen: "spring-wiki",
      book: "spring",
      page: "spring-service",
      title: "Service",
    })
    const second = openAppTab(first, secondRoute)
    const back = moveAppTabHistory(second, "back")
    const forward = moveAppTabHistory(back, "forward")

    expect(canMoveAppTabHistory(second, "back")).toBe(true)
    expect(back.tabs.find((tab: { readonly id: string }) => tab.id === wiki.id)?.page)
      .toBe("spring-controller")
    expect(forward.tabs.find((tab: { readonly id: string }) => tab.id === wiki.id)?.page)
      .toBe("spring-service")
  })

  it("keeps navigation history local to each tab", () => {
    const primary = openAppTab(createAppTabSession(), wiki)
    const secondary = createDuplicateAppTab(createAppTab({
      screen: "spring-wiki",
      book: "spring",
      page: "spring-service",
      title: "Service",
    }))
    const withSecondary = openAppTab(primary, secondary)
    const secondaryNext = { ...secondary, page: "spring-entity", title: "Entity" }
    const navigated = openAppTab(withSecondary, secondaryNext)
    const primaryActive = openAppTab(navigated, wiki)

    expect(canMoveAppTabHistory(primaryActive, "back")).toBe(false)
    expect(moveAppTabHistory(openAppTab(primaryActive, secondaryNext), "back").tabs
      .find((tab: { readonly id: string }) => tab.id === secondary.id)?.page)
      .toBe("spring-service")
  })

  it("does not create a new session when the active route is reopened unchanged", () => {
    const session = openAppTab(createAppTabSession(), wiki)

    expect(openAppTab(session, wiki)).toBe(session)
  })

  it("updates a tab title without duplicating the route", () => {
    const session = openAppTab(createAppTabSession(), wiki)
    const renamed = updateAppTab(session, { ...wiki, title: "수정된 문서 제목" })

    expect(renamed.tabs).toHaveLength(2)
    expect(renamed.tabs[1]?.title).toBe("수정된 문서 제목")
  })

  it("keeps home pinned and activates the nearest tab after close", () => {
    const secondary = createAppTab({
      ...practice,
      instanceId: "practice-2",
      id: undefined,
    })
    const session = openAppTab(openAppTab(createAppTabSession(), wiki), secondary)
    const closedSecondary = closeAppTab(session, secondary.id)
    const attemptedHomeClose = closeAppTab(closedSecondary, HOME_APP_TAB.id)

    expect(closedSecondary.activeId).toBe(wiki.id)
    expect(attemptedHomeClose).toBe(closedSecondary)
  })

  it("reorders closable tabs while keeping home pinned", () => {
    const secondary = createAppTab({
      ...practice,
      instanceId: "practice-2",
      id: undefined,
    })
    const session = openAppTab(openAppTab(createAppTabSession(), wiki), secondary)
    const reordered = reorderAppTab(session, secondary.id, wiki.id)
    const attemptedHomeMove = reorderAppTab(reordered, HOME_APP_TAB.id, null)

    expect(reordered.tabs.map((tab: { readonly id: string }) => tab.id)).toEqual([
      HOME_APP_TAB.id,
      secondary.id,
      wiki.id,
    ])
    expect(attemptedHomeMove).toBe(reordered)
  })
})
