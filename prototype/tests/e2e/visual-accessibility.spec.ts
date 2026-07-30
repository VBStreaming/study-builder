import { chmod, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { expect, test } from "@playwright/test"
import type { Page, TestInfo } from "@playwright/test"
import type {} from "../../src/electron-api.d.ts"
import { markPracticeWorkspace } from "./helpers/practice-template"
import { startFakeProvider } from "./assistant-fixture"
import {
  createElectronSandbox,
  launchElectron,
  type ElectronFixture,
  type ElectronSandbox,
} from "./helpers/electron-app"

const require = createRequire(import.meta.url)
const { PNG, jpegjs } = require("playwright-core/lib/utilsBundle") as {
  readonly PNG: {
    readonly sync: {
      read(buffer: Buffer): DecodedImage
      write(image: DecodedImage): Buffer
    }
  }
  readonly jpegjs: {
    decode(buffer: Buffer, options: { readonly useTArray: boolean }): DecodedImage
  }
}

const projectRoot = fileURLToPath(new URL("../..", import.meta.url))
const repositoryRoot = resolve(projectRoot, "..")
const evidenceRoot = resolve(
  projectRoot,
  process.env["EVIDENCE_DIR"] ?? "test-results/task-15-visual",
)
const pixelThreshold = 0.15
const maximumDiffPixelRatio = 0.02
const updateVisualBaselines = process.env["UPDATE_VISUAL_BASELINES"] === "1"
const dynamicSelectors = [
  ".monaco-editor .cursor",
  ".xterm-cursor-layer",
  ".terminal-loader",
  '[data-testid="relative-time"]',
  '[data-testid="provider-latency"]',
] as const
const fixedClockScript = `(() => {
  const fixedTime = Date.parse("2026-07-29T12:00:00.000Z");
  const NativeDate = Date;
  class FixedDate extends NativeDate {
    constructor(...args) {
      super(...(args.length === 0 ? [fixedTime] : args));
    }
    static now() { return fixedTime; }
  }
  Object.defineProperty(globalThis, "Date", { configurable: true, value: FixedDate });
})();`
const proposal =
  '원인을 확인했습니다.<study-builder-proposal>{"relativePath":"src/main/java/study/PostController.java","baseRevision":0,"replacement":"@RestController\\n@RequestMapping(\\"/api\\")\\npublic class PostController {\\n\\n    @PostMapping(\\"/posts\\")\\n    public ResponseEntity<PostResponse> create(\\n        @RequestBody PostCreateRequest request\\n    ) {\\n        return ResponseEntity\\n            .status(HttpStatus.CREATED)\\n            .body(postService.create(request));\\n    }\\n}"}</study-builder-proposal>'

type DecodedImage = {
  readonly width: number
  readonly height: number
  readonly data: Uint8Array
}

type MutableImage = {
  width: number
  height: number
  data: Uint8Array
}

type MaskRectangle = {
  readonly selector: typeof dynamicSelectors[number]
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

type VisualResult = {
  readonly name: string
  readonly reference: string
  readonly width: number
  readonly height: number
  readonly threshold: number
  readonly diffPixelCount: number
  readonly diffPixelRatio: number
  readonly masks: readonly MaskRectangle[]
}

const visualResults: VisualResult[] = []
const activeRoots = new Set<string>()

function decodeImage(buffer: Buffer, path: string): MutableImage {
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8
  const decoded = isJpeg
    ? jpegjs.decode(buffer, { useTArray: true })
    : PNG.sync.read(pngPayload(buffer))
  return {
    width: decoded.width,
    height: decoded.height,
    data: new Uint8Array(decoded.data),
  }
}

function pngPayload(buffer: Buffer): Buffer {
  let offset = 8
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.toString("ascii", offset + 4, offset + 8)
    offset += length + 12
    if (type === "IEND") return buffer.subarray(0, offset)
  }
  throw new Error("PNG IEND chunk is missing")
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value))
}

function maskImage(image: MutableImage, masks: readonly MaskRectangle[]): void {
  for (const mask of masks) {
    const startX = clamp(Math.floor(mask.x), 0, image.width)
    const startY = clamp(Math.floor(mask.y), 0, image.height)
    const endX = clamp(Math.ceil(mask.x + mask.width), 0, image.width)
    const endY = clamp(Math.ceil(mask.y + mask.height), 0, image.height)
    for (let y = startY; y < endY; y += 1) {
      for (let x = startX; x < endX; x += 1) {
        const offset = (y * image.width + x) * 4
        image.data[offset] = 128
        image.data[offset + 1] = 128
        image.data[offset + 2] = 128
        image.data[offset + 3] = 255
      }
    }
  }
}

function colorDistance(left: Uint8Array, right: Uint8Array, offset: number): number {
  const red = (left[offset] ?? 0) - (right[offset] ?? 0)
  const green = (left[offset + 1] ?? 0) - (right[offset + 1] ?? 0)
  const blue = (left[offset + 2] ?? 0) - (right[offset + 2] ?? 0)
  return Math.sqrt((red * red + green * green + blue * blue) / (3 * 255 * 255))
}

function compareImages(
  actual: MutableImage,
  reference: MutableImage,
): { readonly diffPixelCount: number; readonly diff: MutableImage } {
  if (actual.width !== reference.width || actual.height !== reference.height) {
    throw new Error(
      `Screenshot dimensions differ: actual ${actual.width}x${actual.height}, `
      + `reference ${reference.width}x${reference.height}`,
    )
  }
  const diff: MutableImage = {
    width: actual.width,
    height: actual.height,
    data: new Uint8Array(actual.width * actual.height * 4),
  }
  let diffPixelCount = 0
  for (let offset = 0; offset < actual.data.length; offset += 4) {
    const different = colorDistance(actual.data, reference.data, offset) > pixelThreshold
    if (different) diffPixelCount += 1
    const target = different ? [255, 0, 0] : [reference.data[offset] ?? 0, reference.data[offset + 1] ?? 0, reference.data[offset + 2] ?? 0]
    diff.data[offset] = target[0] ?? 0
    diff.data[offset + 1] = target[1] ?? 0
    diff.data[offset + 2] = target[2] ?? 0
    diff.data[offset + 3] = 255
  }
  return { diffPixelCount, diff }
}

async function collectMasks(
  page: Page,
  rootSelector: string,
): Promise<MaskRectangle[]> {
  const root = await page.locator(rootSelector).boundingBox()
  if (root === null) throw new Error(`Missing visual root ${rootSelector}`)
  const masks: MaskRectangle[] = []
  for (const selector of dynamicSelectors) {
    const rectangles = await page.locator(selector).evaluateAll((elements) =>
      elements.flatMap((element) => {
        const rectangle = element.getBoundingClientRect()
        return rectangle.width > 0 && rectangle.height > 0
          ? [{ x: rectangle.x, y: rectangle.y, width: rectangle.width, height: rectangle.height }]
          : []
      }),
    )
    masks.push(
      ...rectangles.map((rectangle) => ({
        selector,
        x: rectangle.x - root.x,
        y: rectangle.y - root.y,
        width: rectangle.width,
        height: rectangle.height,
      })),
    )
  }
  return masks
}

async function writeManifest(): Promise<void> {
  await mkdir(evidenceRoot, { recursive: true })
  await writeFile(
    join(evidenceRoot, "ratios.json"),
    `${JSON.stringify({
      threshold: pixelThreshold,
      maximumDiffPixelRatio,
      allowedMasks: dynamicSelectors,
      results: visualResults,
    }, null, 2)}\n`,
  )
}

async function compareWithReference(
  page: Page,
  name: string,
  referenceRelativePath: string,
): Promise<void> {
  await page.evaluate(async () => document.fonts.ready)
  await page.locator(".editor-loading").waitFor({ state: "hidden" }).catch(() => undefined)
  const visualRoot = ".study-builder-content"
  const actualBuffer = await page.locator(visualRoot).screenshot({
    animations: "disabled",
    caret: "hide",
  })
  const referencePath = join(repositoryRoot, referenceRelativePath)
  if (updateVisualBaselines) await writeFile(referencePath, actualBuffer)
  const referenceBuffer = updateVisualBaselines
    ? actualBuffer
    : await readFile(referencePath)
  const actual = decodeImage(actualBuffer, `${name}.png`)
  const reference = decodeImage(referenceBuffer, referencePath)
  const masks = await collectMasks(page, visualRoot)
  maskImage(actual, masks)
  maskImage(reference, masks)
  const { diffPixelCount, diff } = compareImages(actual, reference)
  const diffPixelRatio = diffPixelCount / (actual.width * actual.height)
  const caseDirectory = join(evidenceRoot, name)
  await mkdir(caseDirectory, { recursive: true })
  await Promise.all([
    writeFile(join(caseDirectory, "actual.png"), PNG.sync.write(actual)),
    writeFile(join(caseDirectory, "reference.png"), PNG.sync.write(reference)),
    writeFile(join(caseDirectory, "diff.png"), PNG.sync.write(diff)),
  ])
  visualResults.push({
    name,
    reference: referenceRelativePath,
    width: actual.width,
    height: actual.height,
    threshold: pixelThreshold,
    diffPixelCount,
    diffPixelRatio,
    masks,
  })
  await writeManifest()
  expect(diffPixelRatio, `${name} visual diff ratio`).toBeLessThanOrEqual(
    maximumDiffPixelRatio,
  )
}

async function setContentSize(
  fixture: ElectronFixture,
  width: number,
  height: number,
): Promise<void> {
  const titleBarHeight = await fixture.page
    .getByTestId("window-titlebar")
    .evaluate((element) => element.getBoundingClientRect().height)
  const windowHeight = height + titleBarHeight
  await fixture.app.evaluate(
    ({ BrowserWindow }, size) => {
      const window = BrowserWindow.getAllWindows()[0]
      if (window === undefined) throw new Error("Study Builder window unavailable")
      window.setContentSize(size.width, size.height)
    },
    { width, height: windowHeight },
  )
  await expect.poll(() => fixture.page.evaluate(() => {
    const content = document.querySelector<HTMLElement>(".study-builder-content")
    return {
      width: window.innerWidth,
      height: window.innerHeight,
      contentHeight: content?.getBoundingClientRect().height ?? 0,
    }
  })).toEqual({ width, height: windowHeight, contentHeight: height })
}

async function createVisualSandbox(testInfo: TestInfo): Promise<ElectronSandbox> {
  const base = await createElectronSandbox(testInfo)
  activeRoots.add(base.root)
  return { ...base, workspace: join(base.root, "spring-study-board") }
}

async function prepareWorkspace(workspace: string): Promise<void> {
  await Promise.all([
    mkdir(join(workspace, "src/main/java/study"), { recursive: true }),
    mkdir(join(workspace, "src/test/java/study"), { recursive: true }),
  ])
  const controller = [
    "@RestController",
    '@RequestMapping("/api")',
    "public class PostController {",
    "",
    '    @PostMapping("/post")',
    "    public ResponseEntity<PostResponse> create(",
    "        @RequestBody PostCreateRequest request",
    "    ) {",
    "        return ResponseEntity",
    "            .status(HttpStatus.CREATED)",
    "            .body(postService.create(request));",
    "    }",
    "}",
  ].join("\n")
  await Promise.all([
    writeFile(join(workspace, "build.gradle"), "plugins { id 'java' }\n"),
    writeFile(join(workspace, "src/main/java/study/PostController.java"), controller),
    writeFile(join(workspace, "src/main/java/study/PostService.java"), "public class PostService {}\n"),
    writeFile(join(workspace, "src/main/java/study/PostCreateRequest.java"), "record PostCreateRequest(String title) {}\n"),
    writeFile(join(workspace, "src/test/java/study/PostControllerTest.java"), "class PostControllerTest {}\n"),
    writeFile(join(workspace, "README.md"), "# Spring Study Board\n"),
    writeFile(join(workspace, "gradlew"), [
      "#!/bin/sh",
      "sleep 0.35",
      "if grep -q '\"/posts\"' src/main/java/study/PostController.java; then",
      "  printf 'PostControllerTest passed\\n'",
      "  exit 0",
      "fi",
      "printf 'Expected status: 201\\nActual status: 404\\nPOST /posts\\n\\nPostControllerTest FAILED\\n'",
      "exit 1",
      "",
    ].join("\n")),
  ])
  await chmod(join(workspace, "gradlew"), 0o755)
  await markPracticeWorkspace(workspace)
}

async function launchVisualApp(testInfo: TestInfo): Promise<ElectronFixture> {
  const sandbox = await createVisualSandbox(testInfo)
  let fixture: ElectronFixture
  try {
    fixture = await launchElectron(testInfo, {
      sandbox,
      arguments: ["--force-device-scale-factor=1"],
      initScript: fixedClockScript,
      prepare: async ({ workspace }) => prepareWorkspace(workspace),
    })
  } catch (error) {
    await rm(sandbox.root, { recursive: true, force: true })
    activeRoots.delete(sandbox.root)
    throw error
  }
  await fixture.page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" })
  await fixture.page.addStyleTag({ content: `
    *, *::before, *::after {
      animation-delay: 0s !important;
      animation-duration: 0s !important;
      transition-delay: 0s !important;
      transition-duration: 0s !important;
      caret-color: transparent !important;
    }
  ` })
  await fixture.page.evaluate(async () => document.fonts.ready)
  return fixture
}

async function openSpringWiki(page: Page): Promise<void> {
  await page.getByRole("button", { name: "위키로 이어보기" }).click()
  await expect(
    page.getByRole("heading", {
      name: "Chapter 00. Spring Boot 시작과 프로젝트 생성",
    }),
  ).toBeVisible()
}

async function returnHome(page: Page): Promise<void> {
  await page.getByRole("button", { name: "홈으로" }).click()
  await expect(page.getByRole("heading", { name: "오늘 이어서 배울까요?" })).toBeVisible()
}

async function openPractice(page: Page): Promise<void> {
  await page.getByRole("button", { name: "학습 모드 열기" }).click()
  await expect(page.getByTestId("practice-screen")).toBeVisible()
  await page.getByRole("button", { name: "작업공간 폴더 선택" }).click()
  await expect(page.getByTestId("practice-screen")).toHaveAttribute(
    "data-environment-state",
    "ready",
  )
  await expect(page.locator(".code-editor .monaco-editor")).toBeVisible()
}

async function configureProvider(page: Page, baseUrl: string): Promise<void> {
  await page.getByRole("button", { name: "AI 제공자 설정" }).click()
  await page.getByLabel("제공자 이름").fill("Visual fixture")
  await page.getByLabel("유형").selectOption("openai-compatible")
  await page.getByLabel("Base URL").fill(baseUrl)
  await page.getByLabel("모델").fill("fixture-model")
  await page.getByLabel("API 키").fill("visual-fixture-key")
  await page.getByRole("button", { name: "추가", exact: true }).last().click()
  await page.getByRole("button", { name: "제공자 설정 닫기" }).click()
}

function luminance(color: string): number {
  const values = color.match(/\d+(?:\.\d+)?/gu)?.slice(0, 3).map(Number) ?? []
  if (values.length !== 3) return 0
  return (0.2126 * (values[0] ?? 0) + 0.7152 * (values[1] ?? 0) + 0.0722 * (values[2] ?? 0)) / 255
}

async function assertPracticeGeometry(
  page: Page,
  expected: { readonly nav: number; readonly guide: number; readonly tree: number; readonly treeMinimum?: number },
): Promise<void> {
  const geometry = await page.evaluate(() => {
    const rectangle = (selector: string) => {
      const element = document.querySelector(selector)
      if (!(element instanceof HTMLElement)) throw new Error(`Missing ${selector}`)
      return element.getBoundingClientRect()
    }
    const header = rectangle(".practice-header")
    const navigation = rectangle(".practice-navigation")
    const guide = rectangle(".learning-guide")
    const tree = rectangle(".project-file-tree")
    const editor = rectangle(".code-editor")
    return {
      headerHeight: header.height,
      navWidth: navigation.width,
      guideWidth: guide.width,
      treeWidth: tree.width,
      editorWidth: editor.width,
      order: [navigation.x, guide.x, tree.x, editor.x],
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
  expect(geometry.headerHeight).toBeGreaterThanOrEqual(55)
  expect(geometry.headerHeight).toBeLessThanOrEqual(57)
  expect(Math.abs(geometry.navWidth - expected.nav)).toBeLessThanOrEqual(1)
  expect(Math.abs(geometry.guideWidth - expected.guide)).toBeLessThanOrEqual(2)
  if (expected.treeMinimum === undefined) {
    expect(Math.abs(geometry.treeWidth - expected.tree)).toBeLessThanOrEqual(2)
  } else {
    expect(geometry.treeWidth).toBeGreaterThanOrEqual(expected.treeMinimum)
  }
  expect(geometry.editorWidth).toBeGreaterThan(0)
  expect(geometry.order).toEqual([...geometry.order].sort((left, right) => left - right))
  expect(geometry.overflow).toBe(0)
}

test.afterEach(async () => {
  await Promise.all(
    [...activeRoots].map((root) => rm(root, { recursive: true, force: true })),
  )
  activeRoots.clear()
  await writeManifest()
})

test("captures responsive approved states", async ({}, testInfo) => {
  test.setTimeout(120_000)
  visualResults.length = 0
  const fake = await startFakeProvider(proposal)
  const fixture = await launchVisualApp(testInfo)
  const { page } = fixture
  try {
    for (const [width, height] of [[1440, 900], [1280, 800], [1024, 768]] as const) {
      await setContentSize(fixture, width, height)
      await compareWithReference(
        page,
        `home-${width}`,
        `audit/local-prototype/home-${width}.png`,
      )
    }

    await setContentSize(fixture, 1440, 858)
    await openSpringWiki(page)
    await compareWithReference(page, "wiki-1440", "audit/01-default-reading-1440.png")
    await setContentSize(fixture, 1280, 800)
    await compareWithReference(page, "wiki-1280", "audit/09-narrow-1280.png")
    await returnHome(page)

    await openPractice(page)
    await configureProvider(page, fake.baseUrl)
    for (const [width, height] of [[1440, 900], [1280, 800], [1024, 768]] as const) {
      await setContentSize(fixture, width, height)
      await compareWithReference(
        page,
        `practice-default-${width}`,
        `audit/local-prototype/practice-default-${width}.png`,
      )
    }

    await setContentSize(fixture, 1440, 900)
    await page.getByRole("button", { name: "테스트 실행" }).last().click()
    await expect(page.getByText("실행하려는 명령")).toBeVisible()
    await compareWithReference(
      page,
      "command-approval-1440",
      "audit/local-prototype/command-approval-1440.png",
    )

    await page.getByRole("button", { name: "실행", exact: true }).click()
    await expect(page.getByText("테스트 결과 · 실패")).toBeVisible()
    await compareWithReference(
      page,
      "test-failed-1440",
      "audit/local-prototype/test-failed-1440.png",
    )

    await page.getByRole("button", { name: "AI와 원인 찾기" }).click()
    await expect(page.getByRole("button", { name: /이 문맥으로 질문하기/u })).toBeVisible()
    await compareWithReference(
      page,
      "agent-error-1440",
      "audit/local-prototype/agent-error-1440.png",
    )

    await page.getByRole("button", { name: /이 문맥으로 질문하기/u }).click()
    await page.getByRole("button", { name: /수정안 검토/u }).click()
    await expect(page.getByLabel("Diff Review")).toBeVisible()
    await compareWithReference(
      page,
      "diff-review-1440",
      "audit/local-prototype/diff-review-1440.png",
    )

    await page.getByRole("button", { name: "적용", exact: true }).click()
    await page.getByRole("button", { name: "저장", exact: true }).click()
    await page.getByRole("button", { name: "테스트 다시 실행" }).click()
    await page.getByRole("button", { name: "실행", exact: true }).click()
    await expect(page.getByText("테스트 결과 · 통과")).toBeVisible()
    await compareWithReference(
      page,
      "test-passed-1440",
      "audit/local-prototype/test-passed-1440.png",
    )

    await page.getByRole("button", { name: "이번 오류를 노트로 저장" }).click()
    await expect(page.getByRole("dialog", { name: "실습 노트 미리보기" })).toBeVisible()
    await compareWithReference(
      page,
      "save-note-preview-1440",
      "audit/local-prototype/save-note-preview-1440.png",
    )
  } finally {
    const receipt = await fixture.close()
    activeRoots.delete(fixture.root)
    await fake.close()
    expect(receipt).toEqual({ processExited: true, rootRemoved: true, leakedProcessIds: [] })
    expect(fixture.errors).toEqual([])
  }
})

test("enforces compact file tree keyboard and status rules", async ({}, testInfo) => {
  const fixture = await launchVisualApp(testInfo)
  const { page } = fixture
  try {
    await openPractice(page)

    await setContentSize(fixture, 1440, 900)
    await assertPracticeGeometry(page, { nav: 240, guide: 380, tree: 184 })
    await setContentSize(fixture, 1280, 800)
    await assertPracticeGeometry(page, { nav: 216, guide: 320, tree: 176 })
    await setContentSize(fixture, 1024, 768)
    await assertPracticeGeometry(page, { nav: 56, guide: 260, tree: 168, treeMinimum: 168 })

    const tokens = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement)
      const monaco = document.querySelector(".monaco-editor")
      return {
        paper: root.getPropertyValue("--paper").trim(),
        rust: root.getPropertyValue("--accent").trim(),
        sans: root.getPropertyValue("--font-sans").trim(),
        mono: root.getPropertyValue("--font-mono").trim(),
        monacoBackground: monaco instanceof HTMLElement
          ? getComputedStyle(monaco).backgroundColor
          : "",
      }
    })
    expect(tokens.paper.toLowerCase()).toBe("#fffefb")
    expect(tokens.rust.toLowerCase()).toBe("#a34d3b")
    expect(tokens.sans).not.toBe("")
    expect(tokens.mono).not.toBe("")
    expect(luminance(tokens.monacoBackground)).toBeGreaterThan(0.8)

    const fileSeparator = page.getByRole("separator", { name: "파일 목록 너비 조절" })
    await fileSeparator.focus()
    const before = Number(await fileSeparator.getAttribute("aria-valuenow"))
    await fileSeparator.press("ArrowRight")
    await expect(fileSeparator).toHaveAttribute("aria-valuenow", String(before + 8))
    await fileSeparator.press("ArrowLeft")
    await expect(fileSeparator).toHaveAttribute("aria-valuenow", String(before))

    await page.getByRole("button", { name: "새 파일" }).click()
    const workspaceDialog = page.getByRole("dialog", { name: "새 파일" })
    await expect(workspaceDialog).toHaveAttribute("aria-modal", "true")
    await expect(page.getByLabel("상대 경로")).toBeFocused()
    await page.getByRole("button", { name: "취소" }).click()
    await expect(workspaceDialog).toHaveCount(0)

    await page.getByRole("button", { name: "테스트 실행" }).last().click()
    await page.getByRole("button", { name: "실행", exact: true }).click()
    await expect(page.getByTestId("practice-screen")).toHaveAttribute("data-run-state", "running")
    const reducedMotion = await page.evaluate(() => ({
      matches: matchMedia("(prefers-reduced-motion: reduce)").matches,
      animationName: getComputedStyle(document.querySelector(".terminal-loader") as Element).animationName,
      terminalBackground: getComputedStyle(document.querySelector(".terminal-xterm") as Element).backgroundColor,
    }))
    expect(reducedMotion.matches).toBe(true)
    expect(reducedMotion.animationName).toBe("none")
    expect(luminance(reducedMotion.terminalBackground)).toBeGreaterThan(0.8)

    await expect(page.getByText("테스트 결과 · 실패")).toBeVisible()
    const failedStatus = page.locator(".terminal-result.failed strong")
    await expect(failedStatus).toContainText("테스트 결과 · 실패")
    await expect(failedStatus.locator("svg")).toHaveCount(1)

    const causeButton = page.getByRole("button", { name: "AI와 원인 찾기" })
    await causeButton.focus()
    await causeButton.click()
    const agentPanel = page.getByLabel("현재 오류에 연결된 도움")
    await expect(agentPanel).toBeFocused()
    await agentPanel.press("Escape")
    await expect(page.getByRole("button", { name: "현재 오류 도움 열기" })).toBeFocused()

    await page.getByRole("button", { name: "AI 제공자 설정" }).click()
    const providerDialog = page.getByRole("dialog", { name: "AI 제공자" })
    await expect(providerDialog).toBeVisible()
    await expect(providerDialog).toHaveAttribute("open", "")
    await page.getByRole("button", { name: "제공자 설정 닫기" }).click()
  } finally {
    const receipt = await fixture.close()
    activeRoots.delete(fixture.root)
    expect(receipt).toEqual({ processExited: true, rootRemoved: true, leakedProcessIds: [] })
    expect(fixture.errors).toEqual([])
  }
})
