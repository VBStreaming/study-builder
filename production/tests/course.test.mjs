import assert from "node:assert/strict"
import { test } from "node:test"

import { runCourseAction } from "../dist/course/action-runner.js"
import { CourseCatalog, parseCourseManifest } from "../dist/course/catalog.js"

test("loads two structurally different courses through one generic catalog", () => {
  const first = parseCourseManifest({
    id: "writing",
    title: "Writing",
    lessons: [{ id: "intro", title: "Introduction" }],
    actions: [{ id: "preview", label: "Preview", command: "node preview.js" }],
  })
  const second = parseCourseManifest({
    id: "data",
    title: "Data",
    lessons: [{ id: "query", title: "Queries" }, { id: "chart", title: "Charts" }],
  })
  assert.equal(first.ok, true)
  assert.equal(second.ok, true)
  if (!first.ok || !second.ok) return
  const catalog = new CourseCatalog([first.value, second.value])
  assert.deepEqual(catalog.list().map((course) => course.id), ["writing", "data"])
  assert.deepEqual(catalog.get("data"), { ok: true, value: second.value })
  assert.equal(catalog.get("missing").error.code, "NOT_FOUND")
})

test("course action forwards configured command to a generic terminal writer", () => {
  const writes = []
  const action = { id: "run", label: "Run", command: "node -e \"console.log('ok')\"" }
  const result = runCourseAction(action, {
    write: (data) => {
      writes.push(data)
      return { ok: true, value: null }
    },
  })
  assert.deepEqual(result, { ok: true, value: null })
  assert.deepEqual(writes, [`${action.command}\n`])
})
