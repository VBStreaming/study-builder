export class WorkspaceServiceError extends Error {
  constructor(error) {
    super(error.message)
    this.name = "WorkspaceServiceError"
    this.code = error.code
    this.retryable = error.retryable
  }
}

function unavailableApi() {
  const failure = async () => ({
    ok: false,
    error: {
      code: "UNAVAILABLE",
      message: "실제 파일 실습은 Electron 데스크톱 앱에서만 사용할 수 있습니다.",
      retryable: false,
    },
  })
  return {
    workspace: {
      pick: failure,
      restore: failure,
      tree: failure,
      createDirectory: failure,
      rename: failure,
      trash: failure,
      watch: failure,
      unwatch: failure,
      initializeTemplate: failure,
      onDidChange: () => () => undefined,
    },
    file: {
      read: failure,
      create: failure,
      write: failure,
    },
  }
}

function unwrap(result) {
  if (result.ok) return result.value
  throw new WorkspaceServiceError(result.error)
}

const api = window.studyBuilder ?? unavailableApi()

export const workspaceService = {
  isDesktop: window.studyBuilder !== undefined,
  pick: async () => unwrap(await api.workspace.pick()),
  restore: async () => unwrap(await api.workspace.restore()),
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
  initializeTemplate: async () => unwrap(await api.workspace.initializeTemplate({
    templateId: "spring-boot-rest",
    confirmed: true,
  })),
  watch: async () => unwrap(await api.workspace.watch()),
  unwatch: async (watchId) => unwrap(await api.workspace.unwatch({ watchId })),
  onDidChange: (listener) => api.workspace.onDidChange(listener),
}
