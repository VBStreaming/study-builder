export class WorkspaceServiceError extends Error {
  constructor(error) {
    super(error.message)
    this.name = "WorkspaceServiceError"
    this.code = error.code
    this.retryable = error.retryable
  }
}

const demoFiles = new Map([
  ["build.gradle", { kind: "file", content: "plugins { id 'java' }\n", revision: 1 }],
  ["src", { kind: "directory", revision: 1 }],
  ["src/main", { kind: "directory", revision: 1 }],
  ["src/main/java", { kind: "directory", revision: 1 }],
  ["src/main/java/study", { kind: "directory", revision: 1 }],
  ["src/main/java/study/PostController.java", {
    kind: "file",
    content: [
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
    ].join("\n"),
    revision: 1,
  }],
  ["src/main/java/study/PostService.java", {
    kind: "file",
    content: "public class PostService {}\n",
    revision: 1,
  }],
  ["src/test", { kind: "directory", revision: 1 }],
  ["src/test/java", { kind: "directory", revision: 1 }],
  ["src/test/java/study", { kind: "directory", revision: 1 }],
  ["src/test/java/study/PostControllerTest.java", {
    kind: "file",
    content: "class PostControllerTest {}\n",
    revision: 1,
  }],
  ["README.md", { kind: "file", content: "# Spring Study Board\n", revision: 1 }],
])

let memoryRevision = 2
const memoryListeners = new Set()

const success = (value) => Promise.resolve({ ok: true, value })
const failure = (code, message) =>
  Promise.resolve({ ok: false, error: { code, message, retryable: code === "CONFLICT" } })

function parentPath(relativePath) {
  return relativePath.includes("/")
    ? relativePath.slice(0, relativePath.lastIndexOf("/"))
    : ""
}

function memoryEntries() {
  return [...demoFiles.entries()]
    .map(([relativePath, entry]) => ({
      relativePath,
      name: relativePath.split("/").at(-1),
      kind: entry.kind,
      revision: entry.revision,
      depth: relativePath.split("/").length - 1,
    }))
    .sort((left, right) => left.relativePath.localeCompare(right.relativePath))
}

function emitMemory(kind, relativePath, revision) {
  const event = {
    watchId: "watch_demo",
    sequence: memoryRevision,
    changes: [{ kind, relativePath, ...(revision === undefined ? {} : { revision }) }],
  }
  for (const listener of memoryListeners) listener(event)
}

function memoryApi() {
  return {
    workspace: {
      pick: () => success({ id: "workspace_demo", name: "SPRING-STUDY-BOARD", rootName: "SPRING-STUDY-BOARD" }),
      tree: () => success(memoryEntries()),
      createDirectory: ({ relativePath }) => {
        if (demoFiles.has(relativePath)) return failure("CONFLICT", "같은 이름의 항목이 있습니다.")
        if (parentPath(relativePath) && !demoFiles.has(parentPath(relativePath))) {
          return failure("NOT_FOUND", "상위 폴더를 찾을 수 없습니다.")
        }
        const revision = memoryRevision++
        demoFiles.set(relativePath, { kind: "directory", revision })
        emitMemory("created", relativePath, revision)
        return success({ relativePath, revision })
      },
      rename: ({ fromRelativePath, toRelativePath, expectedRevision }) => {
        const source = demoFiles.get(fromRelativePath)
        if (!source) return failure("NOT_FOUND", "항목을 찾을 수 없습니다.")
        if (source.revision !== expectedRevision || demoFiles.has(toRelativePath)) {
          return failure("CONFLICT", "다른 변경과 충돌했습니다.")
        }
        const moved = [...demoFiles.entries()].filter(([path]) =>
          path === fromRelativePath || path.startsWith(`${fromRelativePath}/`))
        for (const [path] of moved) demoFiles.delete(path)
        const revision = memoryRevision++
        for (const [path, entry] of moved) {
          const nextPath = `${toRelativePath}${path.slice(fromRelativePath.length)}`
          demoFiles.set(nextPath, { ...entry, revision })
        }
        emitMemory("renamed", toRelativePath, revision)
        return success({ fromRelativePath, relativePath: toRelativePath, revision })
      },
      trash: ({ relativePath, expectedRevision }) => {
        const source = demoFiles.get(relativePath)
        if (!source) return failure("NOT_FOUND", "항목을 찾을 수 없습니다.")
        if (source.revision !== expectedRevision) {
          return failure("CONFLICT", "다른 변경과 충돌했습니다.")
        }
        for (const path of [...demoFiles.keys()]) {
          if (path === relativePath || path.startsWith(`${relativePath}/`)) demoFiles.delete(path)
        }
        emitMemory("removed", relativePath)
        return success({ relativePath, trashed: true })
      },
      watch: () => success({ watchId: "watch_demo" }),
      unwatch: ({ watchId }) => success({ watchId, stopped: true }),
      onDidChange: (listener) => {
        memoryListeners.add(listener)
        return () => memoryListeners.delete(listener)
      },
    },
    file: {
      read: ({ relativePath }) => {
        const entry = demoFiles.get(relativePath)
        return entry?.kind === "file"
          ? success({ relativePath, content: entry.content, revision: entry.revision })
          : failure("NOT_FOUND", "파일을 찾을 수 없습니다.")
      },
      create: ({ relativePath, content = "" }) => {
        if (demoFiles.has(relativePath)) return failure("CONFLICT", "같은 이름의 항목이 있습니다.")
        if (parentPath(relativePath) && !demoFiles.has(parentPath(relativePath))) {
          return failure("NOT_FOUND", "상위 폴더를 찾을 수 없습니다.")
        }
        const revision = memoryRevision++
        demoFiles.set(relativePath, { kind: "file", content, revision })
        emitMemory("created", relativePath, revision)
        return success({ relativePath, revision })
      },
      write: ({ relativePath, content, expectedRevision }) => {
        const entry = demoFiles.get(relativePath)
        if (entry?.kind !== "file") return failure("NOT_FOUND", "파일을 찾을 수 없습니다.")
        if (entry.revision !== expectedRevision) {
          return failure("CONFLICT", "다른 변경과 충돌했습니다.")
        }
        const revision = memoryRevision++
        demoFiles.set(relativePath, { kind: "file", content, revision })
        emitMemory("changed", relativePath, revision)
        return success({ relativePath, revision })
      },
    },
  }
}

function unwrap(result) {
  if (result.ok) return result.value
  throw new WorkspaceServiceError(result.error)
}

const api = window.studyBuilder ?? memoryApi()

export const workspaceService = {
  isDesktop: window.studyBuilder !== undefined,
  pick: async () => unwrap(await api.workspace.pick()),
  tree: async () => unwrap(await api.workspace.tree({ relativePath: "", maxDepth: 20 })),
  read: async (relativePath) => unwrap(await api.file.read({ relativePath })),
  createFile: async (relativePath, content = "") =>
    unwrap(await api.file.create({ relativePath, content })),
  write: async (relativePath, content, expectedRevision) =>
    unwrap(await api.file.write({ relativePath, content, expectedRevision, confirmed: true })),
  createDirectory: async (relativePath) =>
    unwrap(await api.workspace.createDirectory({ relativePath })),
  rename: async (fromRelativePath, toRelativePath, expectedRevision) =>
    unwrap(await api.workspace.rename({ fromRelativePath, toRelativePath, expectedRevision })),
  trash: async (relativePath, expectedRevision) =>
    unwrap(await api.workspace.trash({ relativePath, expectedRevision, confirmed: true })),
  watch: async () => unwrap(await api.workspace.watch()),
  unwatch: async (watchId) => unwrap(await api.workspace.unwatch({ watchId })),
  onDidChange: (listener) => api.workspace.onDidChange(listener),
}
