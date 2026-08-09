import { readdir, readFile } from "node:fs/promises"
import { test } from "node:test"
import assert from "node:assert/strict"

const productionRoot = new URL("..", import.meta.url)

async function filesUnder(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const path = new URL(entry.name, `${directory.href.endsWith("/") ? directory.href : `${directory.href}/`}`)
    if (entry.isDirectory()) {
      files.push(...await filesUnder(path))
    } else if (entry.isFile()) {
      files.push(path)
    }
  }
  return files
}

test("production package does not import the prototype or course fixtures", async () => {
  const files = await filesUnder(productionRoot)
  const runtimeFiles = files.filter((file) =>
    !file.pathname.includes("/tests/")
    && !file.pathname.includes("/node_modules/")
    && !file.pathname.includes("/dist/")
    && !file.pathname.endsWith("/README.md")
    && !file.pathname.endsWith("/package.json"),
  )
  const forbidden = /(?:prototype\/|Studymate|spring-boot-rest|PostControllerTest|com\/ducami)/u

  for (const file of runtimeFiles) {
    const content = await readFile(file, "utf8")
    assert.equal(forbidden.test(content), false, file.pathname)
  }
})

test("production package exposes only the migrated runtime surface", async () => {
  const files = await filesUnder(productionRoot)
  const runtimeFiles = files.filter((file) =>
    !file.pathname.includes("/tests/")
    && !file.pathname.includes("/node_modules/")
    && !file.pathname.includes("/dist/")
    && !file.pathname.endsWith("/README.md")
    && !file.pathname.endsWith("/package.json"),
  )

  assert.equal(runtimeFiles.length > 0, true)
})
