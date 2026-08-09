import { failure, success, type Result } from "../shared/result.js"
import type { CourseAction, CourseError, CourseLesson, CourseManifest } from "../shared/course-contracts.js"

type JsonRecord = Readonly<Record<string, unknown>>

function record(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function stringValue(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

function invalidManifest(): CourseError {
  return { code: "INVALID_MANIFEST", message: "학습서 설정 형식이 올바르지 않습니다." }
}

function parseLessons(value: unknown): readonly CourseLesson[] | null {
  if (!Array.isArray(value)) return null
  const lessons: CourseLesson[] = []
  for (const item of value) {
    if (!record(item) || !stringValue(item["id"]) || !stringValue(item["title"])) return null
    lessons.push({ id: item["id"], title: item["title"] })
  }
  return lessons
}

function parseActions(value: unknown): readonly CourseAction[] | null {
  if (value === undefined) return []
  if (!Array.isArray(value)) return null
  const actions: CourseAction[] = []
  for (const item of value) {
    if (!record(item) || !stringValue(item["id"]) || !stringValue(item["label"]) || !stringValue(item["command"])) return null
    actions.push({ id: item["id"], label: item["label"], command: item["command"] })
  }
  return actions
}

export function parseCourseManifest(value: unknown): Result<CourseManifest, CourseError> {
  if (!record(value) || !stringValue(value["id"]) || !stringValue(value["title"])) {
    return failure(invalidManifest())
  }
  const lessons = parseLessons(value["lessons"])
  const actions = parseActions(value["actions"])
  if (lessons === null || actions === null) return failure(invalidManifest())
  return success({ id: value["id"], title: value["title"], lessons, actions })
}

export class CourseCatalog {
  private readonly courses = new Map<string, CourseManifest>()

  constructor(manifests: readonly CourseManifest[]) {
    for (const manifest of manifests) this.courses.set(manifest.id, manifest)
  }

  get(id: string): Result<CourseManifest, CourseError> {
    const course = this.courses.get(id)
    return course === undefined
      ? failure({ code: "NOT_FOUND", message: "학습서를 찾을 수 없습니다." })
      : success(course)
  }

  list(): readonly CourseManifest[] {
    return [...this.courses.values()]
  }
}
