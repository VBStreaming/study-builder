import { describe, expect, it } from "vitest"
import {
  HOME_APP_TAB,
  canMoveAppTabHistory,
  closeAppTab,
  createAppTab,
  createAppTabSession,
  moveAppTabHistory,
  openAppTab,
  reorderAppTab,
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
      id: "legacy:economics:economics-inflation",
      screen: "legacy",
      kind: "wiki",
      title: "03-2. 기준금리",
    })
  })

  it("stacks unique screens in opening order", () => {
    const initial = createAppTabSession()
    const withWiki = openAppTab(initial, wiki)
    const withPractice = openAppTab(withWiki, practice)
    const reopenedWiki = openAppTab(withPractice, wiki)

    expect(reopenedWiki.tabs.map((tab: { readonly id: string }) => tab.id)).toEqual([
      HOME_APP_TAB.id,
      wiki.id,
      practice.id,
    ])
    expect(reopenedWiki.activeId).toBe(wiki.id)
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
    const session = openAppTab(openAppTab(createAppTabSession(), wiki), practice)
    const closedPractice = closeAppTab(session, practice.id)
    const attemptedHomeClose = closeAppTab(closedPractice, HOME_APP_TAB.id)

    expect(closedPractice.activeId).toBe(wiki.id)
    expect(closedPractice.tabs.map((tab: { readonly id: string }) => tab.id)).toEqual([
      HOME_APP_TAB.id,
      wiki.id,
    ])
    expect(attemptedHomeClose).toBe(closedPractice)
  })

  it("prefers the tab on the right when the active middle tab closes", () => {
    const firstWiki = createAppTab({
      screen: "spring-wiki",
      book: "spring",
      page: "spring-controller",
      title: "Controller",
    })
    const secondWiki = createAppTab({
      screen: "spring-wiki",
      book: "spring",
      page: "spring-service",
      title: "Service",
    })
    const session = openAppTab(
      openAppTab(openAppTab(createAppTabSession(), firstWiki), secondWiki),
      firstWiki,
    )
    const closed = closeAppTab(session, firstWiki.id)

    expect(closed.activeId).toBe(secondWiki.id)
  })

  it("moves backward and forward through successful tab activations", () => {
    const session = openAppTab(openAppTab(createAppTabSession(), wiki), practice)
    const back = moveAppTabHistory(session, "back")
    const forward = moveAppTabHistory(back, "forward")

    expect(canMoveAppTabHistory(session, "back")).toBe(true)
    expect(back.activeId).toBe(wiki.id)
    expect(canMoveAppTabHistory(back, "forward")).toBe(true)
    expect(forward.activeId).toBe(practice.id)
  })

  it("reorders closable tabs while keeping home pinned", () => {
    const session = openAppTab(openAppTab(createAppTabSession(), wiki), practice)
    const reordered = reorderAppTab(session, practice.id, wiki.id)
    const attemptedHomeMove = reorderAppTab(reordered, HOME_APP_TAB.id, null)

    expect(reordered.tabs.map((tab: { readonly id: string }) => tab.id)).toEqual([
      HOME_APP_TAB.id,
      practice.id,
      wiki.id,
    ])
    expect(attemptedHomeMove).toBe(reordered)
  })
})
