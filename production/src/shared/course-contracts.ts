import type { TerminalResult } from "./terminal-contracts.js"

export type CourseLesson = {
  readonly id: string
  readonly title: string
}

export type CourseAction = {
  readonly id: string
  readonly label: string
  readonly command: string
}

export type CourseManifest = {
  readonly id: string
  readonly title: string
  readonly lessons: readonly CourseLesson[]
  readonly actions: readonly CourseAction[]
}

export type CourseError = {
  readonly code: "INVALID_MANIFEST" | "NOT_FOUND"
  readonly message: string
}

export type TerminalCommandWriter = {
  readonly write: (data: string) => TerminalResult<null>
}
