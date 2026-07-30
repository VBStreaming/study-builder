import { describe, expect, it } from "vitest"
import { completedPracticeSteps } from "../../src/practice/practiceData.js"

describe("practice progress", () => {
  it("uses successful-run records instead of the currently selected chapter", () => {
    // Regression: ISSUE-011 — opening step 7 marked steps 1-6 complete.
    // Found by user QA on 2026-07-31.
    expect(completedPracticeSteps([])).toEqual([])
    expect(completedPracticeSteps([
      {
        id: "practice-step-3",
        bookId: "spring",
        title: "Chapter 02",
        occurredAt: "2026-07-31T00:00:00.000Z",
      },
      {
        id: "unrelated-history",
        bookId: "spring",
        title: "위키 열람",
        occurredAt: "2026-07-31T00:00:00.000Z",
      },
    ])).toEqual([3])
  })
})
