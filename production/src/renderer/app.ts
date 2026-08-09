import type { StudyBuilderApi } from "../shared/electron-api.js"
import type { FileSystemEntry } from "../shared/filesystem-contracts.js"

declare global {
  interface Window {
    readonly studyBuilder: StudyBuilderApi
  }
}

const app = document.querySelector<HTMLDivElement>("#app")
if (app === null) throw new Error("Application root is missing")

let entries: readonly FileSystemEntry[] = []
let selectedPath: string | null = null
let revision: string | null = null
let savedContent = ""
let dirty = false
let externalChangeConflict = false
let unsubscribe: (() => void) | null = null

app.innerHTML = `
  <style>
    :root { color-scheme: dark; font-family: Inter, system-ui, sans-serif; background: #101318; color: #e8ecf1; }
    * { box-sizing: border-box; }
    body { margin: 0; }
    button, textarea { font: inherit; }
    button { border: 1px solid #3b4655; border-radius: 6px; background: #1d2631; color: inherit; padding: 8px 12px; cursor: pointer; }
    button:hover { background: #2a3745; }
    .shell { min-height: 100vh; display: grid; grid-template-rows: 56px 1fr 32px; }
    header { display: flex; align-items: center; gap: 12px; padding: 0 18px; border-bottom: 1px solid #28313c; }
    h1 { font-size: 16px; margin: 0 18px 0 0; }
    #workspace-name { color: #9aa7b5; }
    .body { display: grid; grid-template-columns: 290px 1fr; min-height: 0; }
    aside { border-right: 1px solid #28313c; padding: 16px; overflow: auto; }
    aside h2 { font-size: 12px; text-transform: uppercase; letter-spacing: .08em; color: #8794a3; margin: 0 0 10px; }
    #tree { display: grid; gap: 4px; }
    .entry { text-align: left; border: 0; background: transparent; padding: 7px 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .entry.directory { color: #8fc3ff; }
    .entry.selected { background: #26384d; }
    section { display: grid; grid-template-rows: 44px 1fr 220px 230px; min-width: 0; }
    .editor-bar { display: flex; align-items: center; gap: 12px; padding: 0 16px; border-bottom: 1px solid #28313c; }
    #file-name { color: #c4d0dc; flex: 1; }
    textarea { width: 100%; height: 100%; resize: none; border: 0; outline: 0; padding: 18px; background: #0d1014; color: #e8ecf1; font: 14px/1.6 ui-monospace, SFMono-Regular, Consolas, monospace; }
    .terminal { display: grid; grid-template-rows: 32px 1fr; border-top: 1px solid #28313c; min-height: 0; }
    .terminal-bar { display: flex; align-items: center; gap: 8px; padding: 0 12px; border-bottom: 1px solid #28313c; }
    .terminal-bar strong { font-size: 12px; text-transform: uppercase; letter-spacing: .08em; color: #8794a3; }
    #terminal-output { margin: 0; padding: 8px 12px; overflow: auto; white-space: pre-wrap; font: 12px/1.45 ui-monospace, SFMono-Regular, Consolas, monospace; color: #c7d3df; }
    #terminal-input { flex: 1; min-width: 0; border: 1px solid #3b4655; border-radius: 4px; background: #10161d; color: inherit; padding: 4px 7px; }
    .assistant { display: grid; grid-template-rows: 34px 1fr 36px; border-top: 1px solid #28313c; min-height: 0; }
    .assistant-bar { display: flex; align-items: center; gap: 8px; padding: 0 12px; border-bottom: 1px solid #28313c; }
    .assistant-bar strong { font-size: 12px; text-transform: uppercase; letter-spacing: .08em; color: #8794a3; }
    #assistant-answer { margin: 0; padding: 8px 12px; overflow: auto; white-space: pre-wrap; font: 12px/1.45 ui-monospace, SFMono-Regular, Consolas, monospace; }
    #assistant-question { width: 100%; border: 0; border-top: 1px solid #28313c; outline: 0; background: #10161d; color: inherit; padding: 8px 12px; }
    footer { display: flex; align-items: center; padding: 0 16px; border-top: 1px solid #28313c; color: #9aa7b5; font-size: 12px; }
    footer button { margin-left: auto; padding: 3px 8px; font-size: 11px; }
    .error { color: #ff9e9e; }
    dialog { width: min(420px, calc(100vw - 32px)); border: 1px solid #3b4655; border-radius: 8px; background: #171e27; color: #e8ecf1; padding: 0; box-shadow: 0 8px 24px rgba(0, 0, 0, .35); }
    dialog::backdrop { background: rgba(5, 8, 12, .72); }
    dialog form { display: grid; gap: 16px; padding: 20px; }
    dialog h2 { margin: 0; font-size: 16px; }
    dialog input { width: 100%; border: 1px solid #3b4655; border-radius: 4px; background: #10161d; color: inherit; padding: 8px 10px; }
    dialog input:focus, dialog button:focus-visible { outline: 2px solid #c16b56; outline-offset: 2px; }
    .dialog-actions { display: flex; justify-content: flex-end; gap: 8px; }
    #dialog-confirm { background: #8f4436; border-color: #ad5947; }
    #dialog-confirm:hover { background: #a65343; }
  </style>
  <div class="shell">
    <header><h1>Study Builder</h1><button id="pick">Open workspace</button><span id="workspace-name">No workspace selected</span></header>
    <div class="body"><aside><h2>Workspace files</h2><div id="tree"></div><button id="new-file">New file</button><button id="new-dir">New folder</button></aside>
      <section><div class="editor-bar"><span id="file-name">Select a text file</span><button id="refresh">Refresh</button><button id="reload" disabled>Reload</button><button id="rename" disabled>Rename</button><button id="trash" disabled>Trash</button><button id="save" disabled>Save</button></div><textarea id="editor" disabled spellcheck="false"></textarea><div class="terminal"><div class="terminal-bar"><strong>Terminal</strong><button id="terminal-open">Start</button><button id="terminal-close">Stop</button><input id="terminal-input" aria-label="Terminal input" placeholder="Type a command and press Enter" disabled /></div><pre id="terminal-output"></pre></div><div class="assistant"><div class="assistant-bar"><strong>Assistant</strong><button id="assistant-ask">Ask</button><button id="assistant-cancel">Cancel</button></div><pre id="assistant-answer"></pre><input id="assistant-question" aria-label="Assistant question" placeholder="Ask about this project and press Enter" /></div></section>
    </div>
    <footer><span id="status">Starting…</span><button id="dismiss-status" hidden>Dismiss</button></footer>
  </div>
  <dialog id="interaction-dialog" aria-labelledby="dialog-title">
    <form method="dialog">
      <h2 id="dialog-title"></h2>
      <input id="dialog-input" aria-labelledby="dialog-title" autocomplete="off" />
      <div class="dialog-actions"><button id="dialog-cancel" type="button">Cancel</button><button id="dialog-confirm" type="submit">Confirm</button></div>
    </form>
  </dialog>`

const workspaceName = document.querySelector<HTMLSpanElement>("#workspace-name")
const tree = document.querySelector<HTMLDivElement>("#tree")
const editor = document.querySelector<HTMLTextAreaElement>("#editor")
const fileName = document.querySelector<HTMLSpanElement>("#file-name")
const save = document.querySelector<HTMLButtonElement>("#save")
const reload = document.querySelector<HTMLButtonElement>("#reload")
const renameButton = document.querySelector<HTMLButtonElement>("#rename")
const trashButton = document.querySelector<HTMLButtonElement>("#trash")
const status = document.querySelector<HTMLElement>("#status")
const dismissStatus = document.querySelector<HTMLButtonElement>("#dismiss-status")
const terminalInput = document.querySelector<HTMLInputElement>("#terminal-input")
const terminalOutput = document.querySelector<HTMLPreElement>("#terminal-output")
const assistantQuestion = document.querySelector<HTMLInputElement>("#assistant-question")
const assistantAnswer = document.querySelector<HTMLPreElement>("#assistant-answer")
const interactionDialog = document.querySelector<HTMLDialogElement>("#interaction-dialog")
const dialogForm = document.querySelector<HTMLFormElement>("#interaction-dialog form")
const dialogTitle = document.querySelector<HTMLHeadingElement>("#dialog-title")
const dialogInput = document.querySelector<HTMLInputElement>("#dialog-input")
const dialogCancel = document.querySelector<HTMLButtonElement>("#dialog-cancel")
const dialogConfirm = document.querySelector<HTMLButtonElement>("#dialog-confirm")
let assistantDeltaUnsubscribe: (() => void) | null = null
let streamingAnswer = ""
let terminalRunning = false
let terminalDataUnsubscribe: (() => void) | null = null
let terminalExitUnsubscribe: (() => void) | null = null
let statusTimer: number | undefined

function setStatus(message: string, error = false): void {
  if (status === null) return
  if (statusTimer !== undefined) window.clearTimeout(statusTimer)
  status.textContent = message
  status.className = error ? "error" : ""
  if (dismissStatus !== null) dismissStatus.hidden = !error
  if (!error) {
    statusTimer = window.setTimeout(() => {
      if (status !== null) status.textContent = "Ready"
    }, 4000)
  }
}

dismissStatus?.addEventListener("click", () => setStatus("Ready"))

function resultError(result: { readonly ok: false; readonly error: { readonly message: string } }): void {
  setStatus(result.error.message, true)
}

function setExternalChangeConflict(value: boolean): void {
  externalChangeConflict = value
  if (reload !== null) reload.disabled = !value
}

function showInteractionDialog(message: string, initialValue?: string): Promise<string | null> {
  if (interactionDialog === null || dialogForm === null || dialogTitle === null || dialogInput === null || dialogCancel === null || dialogConfirm === null) {
    throw new Error("Interaction dialog is missing")
  }
  const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  dialogTitle.textContent = message
  dialogInput.hidden = initialValue === undefined
  dialogInput.value = initialValue ?? ""
  dialogConfirm.textContent = initialValue === undefined ? "Confirm" : "OK"

  return new Promise((resolve) => {
    let settled = false
    const finish = (value: string | null): void => {
      if (settled) return
      settled = true
      dialogForm.removeEventListener("submit", submit)
      interactionDialog.removeEventListener("cancel", cancel)
      interactionDialog.removeEventListener("close", close)
      dialogCancel.removeEventListener("click", cancelClick)
      if (interactionDialog.open) interactionDialog.close()
      previousFocus?.focus()
      resolve(value)
    }
    const submit = (event: SubmitEvent): void => {
      event.preventDefault()
      finish(dialogInput.hidden ? "confirmed" : dialogInput.value)
    }
    const cancel = (event: Event): void => {
      event.preventDefault()
      finish(null)
    }
    const cancelClick = (): void => finish(null)
    const close = (): void => finish(null)

    dialogForm.addEventListener("submit", submit)
    interactionDialog.addEventListener("cancel", cancel)
    interactionDialog.addEventListener("close", close)
    dialogCancel.addEventListener("click", cancelClick)
    interactionDialog.showModal()
    if (dialogInput.hidden) dialogConfirm.focus()
    else dialogInput.select()
  })
}

async function confirmInteraction(message: string): Promise<boolean> {
  return await showInteractionDialog(message) !== null
}

function appendTerminal(data: string): void {
  if (terminalOutput === null) return
  terminalOutput.textContent = `${terminalOutput.textContent ?? ""}${data}`
  terminalOutput.scrollTop = terminalOutput.scrollHeight
}

async function startTerminal(): Promise<void> {
  if (terminalRunning) return
  terminalDataUnsubscribe = window.studyBuilder.terminal.onData(appendTerminal)
  terminalExitUnsubscribe = window.studyBuilder.terminal.onExit(() => {
    terminalRunning = false
    if (terminalInput !== null) terminalInput.disabled = true
    setStatus("Terminal exited")
  })
  const result = await window.studyBuilder.terminal.open({ cols: 100, rows: 24 })
  if (!result.ok) {
    terminalDataUnsubscribe?.()
    terminalExitUnsubscribe?.()
    terminalDataUnsubscribe = null
    terminalExitUnsubscribe = null
    return resultError(result)
  }
  terminalRunning = true
  if (terminalInput !== null) terminalInput.disabled = false
  setStatus("Terminal ready")
}

async function stopTerminal(): Promise<void> {
  await window.studyBuilder.terminal.close()
  terminalRunning = false
  terminalDataUnsubscribe?.()
  terminalExitUnsubscribe?.()
  terminalDataUnsubscribe = null
  terminalExitUnsubscribe = null
  if (terminalInput !== null) terminalInput.disabled = true
}

function renderTree(): void {
  if (tree === null) return
  tree.replaceChildren()
  for (const entry of entries) {
    const button = document.createElement("button")
    button.className = `entry ${entry.kind}${entry.relativePath === selectedPath ? " selected" : ""}`
    button.textContent = `${entry.kind === "directory" ? "▸ " : ""}${entry.relativePath}`
    button.disabled = entry.kind === "directory"
    button.addEventListener("click", () => void openFile(entry.relativePath))
    tree.append(button)
  }
}

async function refresh(): Promise<void> {
  const result = await window.studyBuilder.workspace.list()
  if (!result.ok) return resultError(result)
  entries = result.value
  renderTree()
  setStatus(`${entries.length} entries`)
}

async function openFile(path: string): Promise<void> {
  if (dirty && !await confirmInteraction("Discard unsaved changes?")) return
  const result = await window.studyBuilder.file.read(path)
  if (!result.ok) {
    setExternalChangeConflict(false)
    return resultError(result)
  }
  selectedPath = result.value.relativePath
  revision = result.value.revision
  savedContent = result.value.content
  dirty = false
  setExternalChangeConflict(false)
  if (editor !== null) {
    editor.disabled = false
    editor.value = savedContent
  }
  if (fileName !== null) fileName.textContent = selectedPath
  if (save !== null) save.disabled = false
  if (renameButton !== null) renameButton.disabled = false
  if (trashButton !== null) trashButton.disabled = false
  renderTree()
  setStatus("File loaded")
}

async function reloadSelectedFile(discardDirty = false): Promise<void> {
  if (selectedPath === null || dirty && !discardDirty) return
  const result = await window.studyBuilder.file.read(selectedPath)
  if (!result.ok) {
    selectedPath = null
    revision = null
    savedContent = ""
    dirty = false
    setExternalChangeConflict(false)
    if (editor !== null) {
      editor.value = ""
      editor.disabled = true
    }
    if (fileName !== null) fileName.textContent = "Select a text file"
    if (save !== null) save.disabled = true
    if (renameButton !== null) renameButton.disabled = true
    if (trashButton !== null) trashButton.disabled = true
    return resultError(result)
  }
  revision = result.value.revision
  savedContent = result.value.content
  dirty = false
  setExternalChangeConflict(false)
  if (editor !== null) editor.value = savedContent
  setStatus("File reloaded after external change")
}

document.querySelector<HTMLButtonElement>("#pick")?.addEventListener("click", async () => {
  const result = await window.studyBuilder.workspace.pick()
  if (!result.ok) return resultError(result)
  if (workspaceName !== null) workspaceName.textContent = result.value.name ?? "Workspace"
  selectedPath = null
  revision = null
  dirty = false
  setExternalChangeConflict(false)
  if (editor !== null) { editor.value = ""; editor.disabled = true }
  await stopTerminal()
  await refresh()
})

document.querySelector<HTMLButtonElement>("#new-file")?.addEventListener("click", async () => {
  const path = await showInteractionDialog("Relative file path", "")
  if (path === null) return
  const result = await window.studyBuilder.file.create(path)
  if (!result.ok) return resultError(result)
  await refresh()
  await openFile(path)
})

document.querySelector<HTMLButtonElement>("#new-dir")?.addEventListener("click", async () => {
  const path = await showInteractionDialog("Relative folder path", "")
  if (path === null) return
  const result = await window.studyBuilder.file.createDirectory(path)
  if (!result.ok) return resultError(result)
  await refresh()
})

document.querySelector<HTMLButtonElement>("#refresh")?.addEventListener("click", () => void refresh())
reload?.addEventListener("click", () => {
  if (externalChangeConflict) void reloadSelectedFile(true)
})

renameButton?.addEventListener("click", async () => {
  if (selectedPath === null || revision === null) return
  const nextPath = await showInteractionDialog("New relative file path", selectedPath)
  if (nextPath === null || nextPath === selectedPath) return
  const result = await window.studyBuilder.file.rename({
    fromRelativePath: selectedPath,
    toRelativePath: nextPath,
    expectedRevision: revision,
  })
  if (!result.ok) return resultError(result)
  await refresh()
  await openFile(result.value.relativePath)
})

trashButton?.addEventListener("click", async () => {
  if (selectedPath === null || revision === null || !await confirmInteraction(`Move ${selectedPath} to the trash?`)) return
  const result = await window.studyBuilder.file.trash({ relativePath: selectedPath, expectedRevision: revision, confirmed: true })
  if (!result.ok) return resultError(result)
  selectedPath = null
  revision = null
  dirty = false
  setExternalChangeConflict(false)
  if (editor !== null) { editor.value = ""; editor.disabled = true }
  if (fileName !== null) fileName.textContent = "Select a text file"
  if (save !== null) save.disabled = true
  if (renameButton !== null) renameButton.disabled = true
  if (trashButton !== null) trashButton.disabled = true
  await refresh()
})

editor?.addEventListener("input", () => {
  dirty = editor.value !== savedContent
  setStatus(dirty ? "Unsaved changes" : "Saved")
})

save?.addEventListener("click", async () => {
  if (selectedPath === null || revision === null || editor === null) return
  const result = await window.studyBuilder.file.write({ relativePath: selectedPath, content: editor.value, expectedRevision: revision })
  if (!result.ok) return resultError(result)
  revision = result.value.revision
  savedContent = editor.value
  dirty = false
  setExternalChangeConflict(false)
  setStatus("Saved")
})

document.querySelector<HTMLButtonElement>("#terminal-open")?.addEventListener("click", () => void startTerminal())
document.querySelector<HTMLButtonElement>("#terminal-close")?.addEventListener("click", () => void stopTerminal())
terminalInput?.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || !terminalRunning || terminalInput.value.length === 0) return
  void window.studyBuilder.terminal.write(`${terminalInput.value}\n`)
  terminalInput.value = ""
})

async function askAssistant(): Promise<void> {
  if (assistantQuestion === null || assistantQuestion.value.trim().length === 0) return
  const question = assistantQuestion.value
  assistantQuestion.value = ""
  streamingAnswer = ""
  if (assistantAnswer !== null) assistantAnswer.textContent = ""
  const result = await window.studyBuilder.assistant.ask({
    question,
    ...(selectedPath === null ? {} : { selectedPath }),
    ...(editor === null || editor.disabled ? {} : { selectedText: editor.value }),
    ...(terminalOutput === null ? {} : { terminalOutput: terminalOutput.textContent ?? "" }),
  })
  if (!result.ok) return resultError(result)
  if (assistantAnswer !== null && streamingAnswer.length === 0) assistantAnswer.textContent = result.value.message.content
  setStatus("Assistant answered")
}

document.querySelector<HTMLButtonElement>("#assistant-ask")?.addEventListener("click", () => void askAssistant())
document.querySelector<HTMLButtonElement>("#assistant-cancel")?.addEventListener("click", () => void window.studyBuilder.assistant.cancel())
assistantQuestion?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") void askAssistant()
})

assistantDeltaUnsubscribe = window.studyBuilder.assistant.onDelta((delta) => {
  streamingAnswer += delta
  if (assistantAnswer !== null) assistantAnswer.textContent = streamingAnswer
})

unsubscribe = window.studyBuilder.workspace.onChanged((change) => {
  if (change.kind === "error") {
    setStatus(`${change.message} Retrying workspace watcher…`, true)
    return
  }
  void (async () => {
    await refresh()
    if (change.relativePath !== selectedPath) return
    if (dirty) {
      setExternalChangeConflict(true)
      setStatus("File changed externally; reload before saving", true)
      return
    }
    await reloadSelectedFile()
  })()
})

window.addEventListener("beforeunload", () => {
  unsubscribe?.()
  terminalDataUnsubscribe?.()
  terminalExitUnsubscribe?.()
  assistantDeltaUnsubscribe?.()
  void window.studyBuilder.terminal.close()
})
void window.studyBuilder.workspace.restore().then(async (result) => {
  if (!result.ok) return resultError(result)
  if (workspaceName !== null && result.value.name !== null) workspaceName.textContent = result.value.name
  await refresh()
})
