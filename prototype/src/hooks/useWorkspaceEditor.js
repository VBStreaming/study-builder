import { useCallback, useEffect, useRef, useState } from "react"
import { workspaceService } from "../services/workspace-service.js"
import { afterNextPaint } from "../utils/after-paint.js"
import {
  closeEditorTabState,
  isEditorTabDirty,
  isPathInsideEntry,
  removeEditorTabsForEntry,
  renameEditorTabsForEntry,
  renamedEditorPath,
  updateEditorTab,
  upsertEditorTab,
} from "../practice/editor-tabs.js"

function touchesPath(change, relativePath) {
  return change.relativePath === relativePath
    || change.previousRelativePath === relativePath
    || relativePath.startsWith(`${change.relativePath}/`)
    || (
      change.previousRelativePath !== undefined
      && relativePath.startsWith(`${change.previousRelativePath}/`)
    )
}

function editorBuffer(loaded) {
  return {
    relativePath: loaded.relativePath,
    content: loaded.content,
    savedContent: loaded.content,
    revision: loaded.revision,
    conflict: false,
  }
}

export function useWorkspaceEditor({
  initialPath,
  onDirtyChange,
  onSelectPath,
  onEnvironmentChange,
  onWorkspaceChange,
}) {
  const [grant, setGrant] = useState(null)
  const [entries, setEntries] = useState([])
  const [selectedPath, setSelectedPath] = useState(null)
  const [openFiles, setOpenFiles] = useState([])
  const [activePath, setActivePath] = useState(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState(null)
  const [error, setError] = useState(null)
  const openFilesRef = useRef(openFiles)
  const activePathRef = useRef(activePath)
  const selectedPathRef = useRef(selectedPath)
  const dirtyChangeRef = useRef(onDirtyChange)
  const selectPathRef = useRef(onSelectPath)
  const environmentChangeRef = useRef(onEnvironmentChange)
  const workspaceChangeRef = useRef(onWorkspaceChange)
  const connectionAbortRef = useRef(null)

  const file = openFiles.find((candidate) => candidate.relativePath === activePath) ?? null
  const fileRef = useRef(file)
  const dirtyPaths = openFiles
    .filter(isEditorTabDirty)
    .map((candidate) => candidate.relativePath)
  const hasDirtyFiles = dirtyPaths.length > 0
  const hasDirtyFilesRef = useRef(hasDirtyFiles)
  const dirty = file !== null && isEditorTabDirty(file)
  const conflict = file?.conflict ?? false

  openFilesRef.current = openFiles
  activePathRef.current = activePath
  selectedPathRef.current = selectedPath
  fileRef.current = file
  hasDirtyFilesRef.current = hasDirtyFiles
  dirtyChangeRef.current = onDirtyChange
  selectPathRef.current = onSelectPath
  environmentChangeRef.current = onEnvironmentChange
  workspaceChangeRef.current = onWorkspaceChange

  const replaceOpenFiles = useCallback((update) => {
    const next = typeof update === "function" ? update(openFilesRef.current) : update
    openFilesRef.current = next
    fileRef.current = next.find((candidate) =>
      candidate.relativePath === activePathRef.current) ?? null
    hasDirtyFilesRef.current = next.some(isEditorTabDirty)
    setOpenFiles(next)
    return next
  }, [])

  const activateFile = useCallback((relativePath, { selectInTree = true } = {}) => {
    activePathRef.current = relativePath
    fileRef.current = openFilesRef.current.find((candidate) =>
      candidate.relativePath === relativePath) ?? null
    setActivePath(relativePath)
    if (selectInTree) {
      selectedPathRef.current = relativePath
      setSelectedPath(relativePath)
    }
    selectPathRef.current?.(relativePath)
  }, [])

  useEffect(() => {
    dirtyChangeRef.current?.(hasDirtyFiles)
  }, [hasDirtyFiles])

  useEffect(() => () => connectionAbortRef.current?.abort(), [])

  useEffect(() => {
    const preventClose = (event) => {
      if (!hasDirtyFilesRef.current) return
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", preventClose)
    return () => window.removeEventListener("beforeunload", preventClose)
  }, [])

  const refreshTree = useCallback(async () => {
    const nextEntries = await workspaceService.tree()
    setEntries(nextEntries)
    return nextEntries
  }, [])

  const loadFile = useCallback(async (
    relativePath,
    { force = false, activate = true } = {},
  ) => {
    const existing = openFilesRef.current.find((candidate) =>
      candidate.relativePath === relativePath)
    if (existing !== undefined && !force) {
      if (activate) activateFile(relativePath)
      setError(null)
      return existing
    }

    const loaded = await workspaceService.read(relativePath)
    const nextBuffer = editorBuffer(loaded)
    replaceOpenFiles((current) => upsertEditorTab(current, nextBuffer))
    if (activate) activateFile(nextBuffer.relativePath)
    setError(null)
    return nextBuffer
  }, [activateFile, replaceOpenFiles])

  const connect = useCallback(async (confirmed = false) => {
    if (
      hasDirtyFilesRef.current
      && !confirmed
      && !window.confirm("저장하지 않은 변경사항이 있습니다. 작업공간을 변경할까요?")
    ) {
      return null
    }
    connectionAbortRef.current?.abort()
    const connection = new AbortController()
    connectionAbortRef.current = connection
    setPending(true)
    setError(null)
    try {
      const selected = await workspaceService.pick()
      if (connection.signal.aborted) return null
      if (selected === null) {
        setMessage("폴더 선택을 취소했습니다.")
        return null
      }
      if (
        await environmentChangeRef.current?.("empty", connection.signal) === false
      ) return null
      setGrant(selected)
      await workspaceChangeRef.current?.(selected)
      if (connection.signal.aborted) return null
      if (
        await environmentChangeRef.current?.("detected", connection.signal) === false
      ) return null
      if (!(await afterNextPaint(connection.signal))) return null
      if (
        await environmentChangeRef.current?.("preparing", connection.signal) === false
      ) return null

      replaceOpenFiles([])
      activateFile(null)
      selectedPathRef.current = null
      setSelectedPath(null)

      const nextEntries = await refreshTree()
      if (connection.signal.aborted) return null
      const preferred = nextEntries.find((entry) =>
        entry.kind === "file"
        && (
          entry.relativePath === initialPath
          || entry.name === "PostController.java"
        )
      ) ?? nextEntries.find((entry) =>
        entry.kind === "file" && entry.name !== "gradlew"
      )
      if (preferred !== undefined) await loadFile(preferred.relativePath)
      if (connection.signal.aborted) return null
      setMessage(`${selected.name} 폴더를 연결했습니다.`)
      if (
        await environmentChangeRef.current?.("ready", connection.signal) === false
      ) return null
      return selected
    } catch (caught) {
      if (connection.signal.aborted) return null
      await environmentChangeRef.current?.("error", connection.signal)
      setError(caught instanceof Error ? caught.message : "작업공간을 열지 못했습니다.")
      return null
    } finally {
      if (connectionAbortRef.current === connection) {
        connectionAbortRef.current = null
        setPending(false)
      }
    }
  }, [activateFile, initialPath, loadFile, refreshTree, replaceOpenFiles])

  useEffect(() => {
    if (!workspaceService.isDesktop && grant === null) void connect()
  }, [connect, grant])

  useEffect(() => {
    if (grant === null) return undefined
    let active = true
    let watchId = null
    let unsubscribe = () => undefined
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const watch = await workspaceService.watch()
          if (!active) {
            await workspaceService.unwatch(watch.watchId)
            return
          }
          watchId = watch.watchId
          unsubscribe = workspaceService.onDidChange((event) => {
            if (!active || event.watchId !== watchId) return
            void (async () => {
              try {
                await refreshTree()
                const currentTabs = openFilesRef.current
                const replacements = new Map()
                const removedPaths = new Set()
                const conflictedPaths = new Set()

                for (const tab of currentTabs) {
                  const relevantChange = event.changes.find((change) =>
                    touchesPath(change, tab.relativePath))
                  if (relevantChange === undefined) continue
                  if (
                    relevantChange.relativePath === tab.relativePath
                    && relevantChange.revision === tab.revision
                  ) {
                    continue
                  }
                  if (isEditorTabDirty(tab)) {
                    conflictedPaths.add(tab.relativePath)
                    continue
                  }
                  if (relevantChange.kind === "removed") {
                    removedPaths.add(tab.relativePath)
                    continue
                  }
                  try {
                    replacements.set(
                      tab.relativePath,
                      editorBuffer(await workspaceService.read(tab.relativePath)),
                    )
                  } catch (caught) {
                    if (caught instanceof Error && caught.code === "NOT_FOUND") {
                      removedPaths.add(tab.relativePath)
                      continue
                    }
                    throw caught
                  }
                }

                let nextTabs = currentTabs.map((tab) => {
                  if (conflictedPaths.has(tab.relativePath)) {
                    return { ...tab, conflict: true }
                  }
                  return replacements.get(tab.relativePath) ?? tab
                })
                let nextActive = activePathRef.current
                for (const removedPath of removedPaths) {
                  const closed = closeEditorTabState(nextTabs, nextActive, removedPath)
                  nextTabs = closed.tabs
                  nextActive = closed.activePath
                }
                replaceOpenFiles(nextTabs)
                if (nextActive !== activePathRef.current) activateFile(nextActive)

                if (conflictedPaths.size > 0) {
                  setMessage(
                    conflictedPaths.size === 1
                      ? "열린 파일이 외부에서 변경되었습니다. 편집 내용은 유지했습니다."
                      : `${conflictedPaths.size}개 열린 파일이 외부에서 변경되었습니다. 편집 내용은 유지했습니다.`,
                  )
                } else if (replacements.size > 0 || removedPaths.size > 0) {
                  setMessage("열린 파일의 외부 변경을 반영했습니다.")
                }
              } catch (caught) {
                setError(caught instanceof Error ? caught.message : "외부 변경을 반영하지 못했습니다.")
              }
            })()
          })
        } catch (caught) {
          if (active) {
            setError(caught instanceof Error ? caught.message : "파일 변경 감시를 시작하지 못했습니다.")
          }
        }
      })()
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
      unsubscribe()
      if (watchId !== null) void workspaceService.unwatch(watchId)
    }
  }, [activateFile, grant, refreshTree, replaceOpenFiles])

  const selectEntry = useCallback(async (entry) => {
    selectedPathRef.current = entry.relativePath
    setSelectedPath(entry.relativePath)
    if (entry.kind === "directory") return true
    setPending(true)
    try {
      await loadFile(entry.relativePath)
      return true
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "파일을 열지 못했습니다.")
      return false
    } finally {
      setPending(false)
    }
  }, [loadFile])

  const selectOpenFile = useCallback((relativePath) => {
    const existing = openFilesRef.current.some((candidate) =>
      candidate.relativePath === relativePath)
    if (!existing) return false
    activateFile(relativePath)
    return true
  }, [activateFile])

  const closeFile = useCallback(async (relativePath) => {
    const target = openFilesRef.current.find((candidate) =>
      candidate.relativePath === relativePath)
    if (target === undefined) return true
    if (
      isEditorTabDirty(target)
      && !window.confirm(`${target.relativePath}의 저장하지 않은 변경사항을 버리고 닫을까요?`)
    ) {
      return false
    }

    const result = closeEditorTabState(
      openFilesRef.current,
      activePathRef.current,
      relativePath,
    )
    replaceOpenFiles(result.tabs)
    if (result.activePath !== activePathRef.current) {
      activateFile(result.activePath)
    } else if (selectedPathRef.current === relativePath) {
      selectedPathRef.current = result.activePath
      setSelectedPath(result.activePath)
    }
    return true
  }, [activateFile, replaceOpenFiles])

  const save = useCallback(async () => {
    const current = fileRef.current
    if (current === null || current.conflict) return false
    const submittedContent = current.content
    setPending(true)
    setError(null)
    try {
      const saved = await workspaceService.write(
        current.relativePath,
        submittedContent,
        current.revision,
      )
      replaceOpenFiles((tabs) => updateEditorTab(
        tabs,
        current.relativePath,
        (value) => ({
          ...value,
          savedContent: submittedContent,
          revision: saved.revision,
          conflict: false,
        }),
      ))
      setMessage("파일을 저장했습니다.")
      return true
    } catch (caught) {
      if (caught instanceof Error && caught.code === "CONFLICT") {
        replaceOpenFiles((tabs) => updateEditorTab(
          tabs,
          current.relativePath,
          { conflict: true },
        ))
      }
      setError(caught instanceof Error ? caught.message : "파일을 저장하지 못했습니다.")
      return false
    } finally {
      setPending(false)
    }
  }, [replaceOpenFiles])

  const reload = useCallback(async () => {
    const current = fileRef.current
    if (current === null) return false
    if (
      isEditorTabDirty(current)
      && !window.confirm("현재 편집 내용을 버리고 디스크 내용을 다시 불러올까요?")
    ) {
      return false
    }
    await loadFile(current.relativePath, { force: true })
    setMessage("디스크 내용을 다시 불러왔습니다.")
    return true
  }, [loadFile])

  const discard = useCallback(async () => {
    const candidates = openFilesRef.current.filter((tab) =>
      isEditorTabDirty(tab) || tab.conflict)
    if (candidates.length === 0) return true
    setPending(true)
    setError(null)
    try {
      const replacements = new Map()
      const removedPaths = []
      for (const tab of candidates) {
        try {
          replacements.set(
            tab.relativePath,
            editorBuffer(await workspaceService.read(tab.relativePath)),
          )
        } catch (caught) {
          if (caught instanceof Error && caught.code === "NOT_FOUND") {
            removedPaths.push(tab.relativePath)
            continue
          }
          throw caught
        }
      }
      let nextTabs = openFilesRef.current.map((tab) =>
        replacements.get(tab.relativePath) ?? tab)
      let nextActive = activePathRef.current
      for (const removedPath of removedPaths) {
        const result = closeEditorTabState(nextTabs, nextActive, removedPath)
        nextTabs = result.tabs
        nextActive = result.activePath
      }
      replaceOpenFiles(nextTabs)
      if (nextActive !== activePathRef.current) activateFile(nextActive)
      setMessage("열린 파일의 저장하지 않은 편집 내용을 정리했습니다.")
      return true
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "편집 내용을 정리하지 못했습니다.")
      return false
    } finally {
      setPending(false)
    }
  }, [activateFile, replaceOpenFiles])

  const create = useCallback(async (kind, relativePath) => {
    setPending(true)
    setError(null)
    try {
      if (kind === "file") {
        await workspaceService.createFile(relativePath)
      } else {
        await workspaceService.createDirectory(relativePath)
      }
      await refreshTree()
      selectedPathRef.current = relativePath
      setSelectedPath(relativePath)
      if (kind === "file") await loadFile(relativePath)
      setMessage(kind === "file" ? "새 파일을 만들었습니다." : "새 폴더를 만들었습니다.")
      return true
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "항목을 만들지 못했습니다.")
      return false
    } finally {
      setPending(false)
    }
  }, [loadFile, refreshTree])

  const rename = useCallback(async (entry, toRelativePath) => {
    const affectedTabs = openFilesRef.current.filter((tab) =>
      isPathInsideEntry(tab.relativePath, entry.relativePath))
    if (affectedTabs.some((tab) => isEditorTabDirty(tab) || tab.conflict)) {
      setError("저장하지 않은 파일이나 충돌한 파일은 이름을 변경할 수 없습니다. 먼저 저장하거나 다시 불러오세요.")
      return false
    }
    setPending(true)
    setError(null)
    try {
      await workspaceService.rename(
        entry.relativePath,
        toRelativePath,
        entry.revision,
      )
      await refreshTree()

      const renamed = renameEditorTabsForEntry(
        openFilesRef.current,
        activePathRef.current,
        entry.relativePath,
        toRelativePath,
      )
      const reloaded = new Map()
      for (const tab of affectedTabs) {
        const nextPath = renamedEditorPath(
          tab.relativePath,
          entry.relativePath,
          toRelativePath,
        )
        reloaded.set(nextPath, editorBuffer(await workspaceService.read(nextPath)))
      }
      replaceOpenFiles(renamed.tabs.map((tab) =>
        reloaded.get(tab.relativePath) ?? tab))
      if (renamed.activePath !== activePathRef.current) {
        activateFile(renamed.activePath, { selectInTree: false })
      }

      const nextSelected = selectedPathRef.current === null
        ? null
        : renamedEditorPath(
            selectedPathRef.current,
            entry.relativePath,
            toRelativePath,
          )
      selectedPathRef.current = nextSelected
      setSelectedPath(nextSelected)
      setMessage("이름을 변경했습니다.")
      return true
    } catch (caught) {
      const duplicateMessage = caught instanceof Error
        && caught.code === "IO_ERROR"
        && entry.kind === "directory"
        ? `${entry.relativePath}와 ${toRelativePath}가 모두 남아 있습니다. 두 폴더를 확인해 정리하세요.`
        : null
      setError(duplicateMessage ?? (
        caught instanceof Error ? caught.message : "이름을 변경하지 못했습니다."
      ))
      return false
    } finally {
      setPending(false)
    }
  }, [activateFile, refreshTree, replaceOpenFiles])

  const trash = useCallback(async (entry) => {
    const affectedTabs = openFilesRef.current.filter((tab) =>
      isPathInsideEntry(tab.relativePath, entry.relativePath))
    if (affectedTabs.some((tab) => isEditorTabDirty(tab) || tab.conflict)) {
      setError("저장하지 않은 파일이나 충돌한 파일은 휴지통으로 이동할 수 없습니다. 먼저 저장하거나 다시 불러오세요.")
      return false
    }
    setPending(true)
    setError(null)
    try {
      await workspaceService.trash(entry.relativePath, entry.revision)
      await refreshTree()
      const result = removeEditorTabsForEntry(
        openFilesRef.current,
        activePathRef.current,
        entry.relativePath,
      )
      replaceOpenFiles(result.tabs)
      if (result.activePath !== activePathRef.current) activateFile(result.activePath)
      if (
        selectedPathRef.current !== null
        && isPathInsideEntry(selectedPathRef.current, entry.relativePath)
      ) {
        selectedPathRef.current = result.activePath
        setSelectedPath(result.activePath)
      }
      setMessage("항목을 운영체제 휴지통으로 이동했습니다.")
      return true
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "휴지통으로 이동하지 못했습니다.")
      return false
    } finally {
      setPending(false)
    }
  }, [activateFile, refreshTree, replaceOpenFiles])

  const setContent = useCallback((content) => {
    const currentPath = activePathRef.current
    if (currentPath === null) return
    replaceOpenFiles((tabs) => updateEditorTab(
      tabs,
      currentPath,
      (current) => ({ ...current, content }),
    ))
  }, [replaceOpenFiles])

  return {
    grant,
    entries,
    selectedPath,
    openFiles,
    activePath,
    file,
    dirty,
    dirtyPaths,
    hasDirtyFiles,
    conflict,
    pending,
    message,
    error,
    connect,
    selectEntry,
    selectOpenFile,
    closeFile,
    setContent,
    save,
    reload,
    discard,
    create,
    rename,
    trash,
  }
}
