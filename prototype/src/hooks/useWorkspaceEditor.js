import { useCallback, useEffect, useRef, useState } from "react"
import { workspaceService } from "../services/workspace-service.js"
import { afterNextPaint } from "../utils/after-paint.js"
import { userWorkspaceEntries } from "../practice/file-tree-model.js"

function touchesPath(change, relativePath) {
  return change.relativePath === relativePath
    || change.previousRelativePath === relativePath
    || relativePath.startsWith(`${change.relativePath}/`)
    || (
      change.previousRelativePath !== undefined
      && relativePath.startsWith(`${change.previousRelativePath}/`)
    )
}

export function useWorkspaceEditor({
  initialPath,
  restorePrevious = false,
  onDirtyChange,
  onSelectPath,
  onEnvironmentChange,
  onWorkspaceChange,
}) {
  const [grant, setGrant] = useState(null)
  const [entries, setEntries] = useState([])
  const [selectedPath, setSelectedPath] = useState(null)
  const [file, setFile] = useState(null)
  const [conflict, setConflict] = useState(false)
  const [pending, setPending] = useState(Boolean(restorePrevious && workspaceService.isDesktop))
  const [message, setMessage] = useState(
    workspaceService.isDesktop
      ? null
      : "실제 파일 실습은 Electron 데스크톱 앱에서 실행하세요.",
  )
  const [error, setError] = useState(null)
  const fileRef = useRef(file)
  const dirty = file !== null && file.content !== file.savedContent
  const dirtyRef = useRef(dirty)
  const dirtyChangeRef = useRef(onDirtyChange)
  const selectPathRef = useRef(onSelectPath)
  const environmentChangeRef = useRef(onEnvironmentChange)
  const workspaceChangeRef = useRef(onWorkspaceChange)
  const connectionAbortRef = useRef(null)
  const restoreAttemptedRef = useRef(false)
  fileRef.current = file
  dirtyRef.current = dirty
  dirtyChangeRef.current = onDirtyChange
  selectPathRef.current = onSelectPath
  environmentChangeRef.current = onEnvironmentChange
  workspaceChangeRef.current = onWorkspaceChange

  useEffect(() => {
    dirtyChangeRef.current?.(dirty)
  }, [dirty])

  // study-builder-practice-runtime: transient feedback
  useEffect(() => {
    if (message === null || error !== null) return undefined
    const timer = window.setTimeout(() => setMessage(null), 4200)
    return () => window.clearTimeout(timer)
  }, [message, error])

  useEffect(() => () => connectionAbortRef.current?.abort(), [])

  useEffect(() => {
    const preventClose = (event) => {
      if (!dirtyRef.current) return
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", preventClose)
    return () => window.removeEventListener("beforeunload", preventClose)
  }, [])

  const refreshTree = useCallback(async () => {
    const nextEntries = userWorkspaceEntries(await workspaceService.tree())
    setEntries(nextEntries)
    return nextEntries
  }, [])

  const loadFile = useCallback(async (relativePath) => {
    const loaded = await workspaceService.read(relativePath)
    setFile({
      relativePath: loaded.relativePath,
      content: loaded.content,
      savedContent: loaded.content,
      revision: loaded.revision,
    })
    setSelectedPath(loaded.relativePath)
    setConflict(false)
    setError(null)
    selectPathRef.current?.(loaded.relativePath)
    return loaded
  }, [])

  const connectUsing = useCallback(async (
    selectWorkspace,
    confirmed = false,
    restoring = false,
  ) => {
    if (
      dirtyRef.current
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
      const selected = await selectWorkspace()
      if (connection.signal.aborted) return null
      if (selected === null) {
        if (restoring) {
          setError("이전에 사용한 실습 폴더를 찾지 못했습니다. 폴더를 다시 선택해 주세요.")
          await workspaceChangeRef.current?.(null)
        } else setMessage("폴더 선택을 취소했습니다.")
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
      setFile(null)
      setConflict(false)
      const nextEntries = await refreshTree()
      if (connection.signal.aborted) return null
      const preferred = nextEntries.find((entry) =>
        entry.kind === "file"
        && (
          entry.relativePath === initialPath
          || entry.name === "StudyController.java"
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
  }, [initialPath, loadFile, refreshTree])

  const connect = useCallback(
    (confirmed = false) => {
      restoreAttemptedRef.current = true
      return connectUsing(() => workspaceService.pick(), confirmed, false)
    },
    [connectUsing],
  )

  useEffect(() => {
    if (!restorePrevious || restoreAttemptedRef.current) return
    restoreAttemptedRef.current = true
    void connectUsing(() => workspaceService.restore(), true, true)
  }, [connectUsing, restorePrevious])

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
                const openFile = fileRef.current
                const relevantChange = event.changes.find((change) =>
                  openFile !== null && touchesPath(change, openFile.relativePath))
                if (
                  openFile === null
                  || relevantChange === undefined
                ) {
                  return
                }
                if (
                  relevantChange.relativePath === openFile.relativePath
                  && relevantChange.revision === openFile.revision
                ) {
                  return
                }
                if (dirtyRef.current) {
                  setConflict(true)
                  setMessage("파일이 외부에서 변경되었습니다. 편집 내용은 유지했습니다.")
                  return
                }
                await loadFile(openFile.relativePath)
                setMessage("외부 변경을 불러왔습니다.")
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
  }, [grant, loadFile, refreshTree])

  const selectEntry = useCallback(async (entry) => {
    setSelectedPath(entry.relativePath)
    if (entry.kind === "directory") return true
    if (fileRef.current?.relativePath === entry.relativePath) return true
    if (
      dirtyRef.current
      && !window.confirm("저장하지 않은 변경사항을 버리고 다른 파일을 열까요?")
    ) {
      setSelectedPath(fileRef.current?.relativePath ?? null)
      return false
    }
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

  const save = useCallback(async () => {
    const current = fileRef.current
    if (current === null || conflict) return false
    setPending(true)
    setError(null)
    try {
      const saved = await workspaceService.write(
        current.relativePath,
        current.content,
        current.revision,
      )
      setFile((value) => value === null ? value : {
        ...value,
        savedContent: value.content,
        revision: saved.revision,
      })
      setMessage("파일을 저장했습니다.")
      return true
    } catch (caught) {
      if (caught instanceof Error && caught.code === "CONFLICT") setConflict(true)
      setError(caught instanceof Error ? caught.message : "파일을 저장하지 못했습니다.")
      return false
    } finally {
      setPending(false)
    }
  }, [conflict])

  const reload = useCallback(async () => {
    const current = fileRef.current
    if (current === null) return false
    if (
      dirtyRef.current
      && !window.confirm("현재 편집 내용을 버리고 디스크 내용을 다시 불러올까요?")
    ) {
      return false
    }
    await loadFile(current.relativePath)
    setMessage("디스크 내용을 다시 불러왔습니다.")
    return true
  }, [loadFile])

  const discard = useCallback(async () => {
    const current = fileRef.current
    if (current === null || !dirtyRef.current) return true
    try {
      await loadFile(current.relativePath)
      setMessage("저장하지 않은 편집 내용을 정리했습니다.")
      return true
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "편집 내용을 정리하지 못했습니다.")
      return false
    }
  }, [loadFile])

  const create = useCallback(async (kind, relativePath, content = "") => {
    setPending(true)
    setError(null)
    try {
      if (kind === "file") {
        await workspaceService.createFile(relativePath, content)
      } else {
        await workspaceService.createDirectory(relativePath)
      }
      await refreshTree()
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
    const current = fileRef.current
    if (
      dirtyRef.current
      && current !== null
      && (
        current.relativePath === entry.relativePath
        || current.relativePath.startsWith(`${entry.relativePath}/`)
      )
    ) {
      setError("저장하지 않은 파일은 이름을 변경할 수 없습니다. 먼저 저장하거나 다시 불러오세요.")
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
      setSelectedPath(toRelativePath)
      if (
        current !== null
        && (
          current.relativePath === entry.relativePath
          || current.relativePath.startsWith(`${entry.relativePath}/`)
        )
      ) {
        const nextPath = `${toRelativePath}${current.relativePath.slice(entry.relativePath.length)}`
        await loadFile(nextPath)
      }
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
  }, [loadFile, refreshTree])

  const trash = useCallback(async (entry) => {
    const current = fileRef.current
    if (
      dirtyRef.current
      && current !== null
      && (
        current.relativePath === entry.relativePath
        || current.relativePath.startsWith(`${entry.relativePath}/`)
      )
    ) {
      setError("저장하지 않은 파일은 휴지통으로 이동할 수 없습니다. 먼저 저장하거나 다시 불러오세요.")
      return false
    }
    setPending(true)
    setError(null)
    try {
      await workspaceService.trash(entry.relativePath, entry.revision)
      await refreshTree()
      if (
        current !== null
        && (
          current.relativePath === entry.relativePath
          || current.relativePath.startsWith(`${entry.relativePath}/`)
        )
      ) {
        setFile(null)
      }
      setSelectedPath(null)
      setMessage("항목을 운영체제 휴지통으로 이동했습니다.")
      return true
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "휴지통으로 이동하지 못했습니다.")
      return false
    } finally {
      setPending(false)
    }
  }, [refreshTree])

  return {
    grant,
    entries,
    selectedPath,
    file,
    dirty,
    conflict,
    pending,
    message,
    error,
    clearFeedback: () => {
      setMessage(null)
      setError(null)
    },
    connect,
    selectEntry,
    setContent: (content) => setFile((current) =>
      current === null ? current : { ...current, content }),
    save,
    reload,
    discard,
    create,
    rename,
    trash,
    refreshTree,
    loadFile,
  }
}
