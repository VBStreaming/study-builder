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
  </style>
  <div class="shell">
    <header><h1>Study Builder</h1><button id="pick">Open workspace</button><span id="workspace-name">No workspace selected</span></header>
    <div class="body"><aside><h2>Workspace files</h2><div id="tree"></div><button id="new-file">New file</button><button id="new-dir">New folder</button></aside>
      <section><div class="editor-bar"><span id="file-name">Select a text file</span><button id="refresh">Refresh</button><button id="rename" disabled>Rename</button><button id="trash" disabled>Trash</button><button id="save" disabled>Save</button></div><textarea id="editor" disabled spellcheck="false"></textarea><div class="terminal"><div class="terminal-bar"><strong>Terminal</strong><button id="terminal-open">Start</button><button id="terminal-close">Stop</button><input id="terminal-input" aria-label="Terminal input" placeholder="Type a command and press Enter" disabled /></div><pre id="terminal-output"></pre></div><div class="assistant"><div class="assistant-bar"><strong>Assistant</strong><button id="assistant-ask">Ask</button><button id="assistant-cancel">Cancel</button></div><pre id="assistant-answer"></pre><input id="assistant-question" aria-label="Assistant question" placeholder="Ask about this project and press Enter" /></div></section>
    </div>
    <footer><span id="status">Starting…</span><button id="dismiss-status" hidden>Dismiss</button></footer>
  </div>`

const workspaceName = document.querySelector<HTMLSpanElement>("#workspace-name")
const tree = document.querySelector<HTMLDivElement>("#tree")
const editor = document.querySelector<HTMLTextAreaElement>("#editor")
const fileName = document.querySelector<HTMLSpanElement>("#file-name")
const save = document.querySelector<HTMLButtonElement>("#save")
const renameButton = document.querySelector<HTMLButtonElement>("#rename")
const trashButton = document.querySelector<HTMLButtonElement>("#trash")
const status = document.querySelector<HTMLElement>("#status")
const dismissStatus = document.querySelector<HTMLButtonElement>("#dismiss-status")
const terminalInput = document.querySelector<HTMLInputElement>("#terminal-input")
const terminalOutput = document.querySelector<HTMLPreElement>("#terminal-output")
const assistantQuestion = document.querySelector<HTMLInputElement>("#assistant-question")
const assistantAnswer = document.querySelector<HTMLPreElement>("#assistant-answer")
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
  if (dirty && !window.confirm("Discard unsaved changes?")) return
  const result = await window.studyBuilder.file.read(path)
  if (!result.ok) return resultError(result)
  selectedPath = result.value.relativePath
  revision = result.value.revision
  savedContent = result.value.content
  dirty = false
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

async function reloadSelectedFile(): Promise<void> {
  if (selectedPath === null || dirty) return
  const result = await window.studyBuilder.file.read(selectedPath)
  if (!result.ok) {
    selectedPath = null
    revision = null
    savedContent = ""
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
  if (editor !== null) { editor.value = ""; editor.disabled = true }
  await stopTerminal()
  await refresh()
})

document.querySelector<HTMLButtonElement>("#new-file")?.addEventListener("click", async () => {
  const path = window.prompt("Relative file path")
  if (path === null) return
  const result = await window.studyBuilder.file.create(path)
  if (!result.ok) return resultError(result)
  await refresh()
  await openFile(path)
})

document.querySelector<HTMLButtonElement>("#new-dir")?.addEventListener("click", async () => {
  const path = window.prompt("Relative folder path")
  if (path === null) return
  const result = await window.studyBuilder.file.createDirectory(path)
  if (!result.ok) return resultError(result)
  await refresh()
})

document.querySelector<HTMLButtonElement>("#refresh")?.addEventListener("click", () => void refresh())

renameButton?.addEventListener("click", async () => {
  if (selectedPath === null || revision === null) return
  const nextPath = window.prompt("New relative file path", selectedPath)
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
  if (selectedPath === null || revision === null || !window.confirm(`Move ${selectedPath} to the trash?`)) return
  const result = await window.studyBuilder.file.trash({ relativePath: selectedPath, expectedRevision: revision, confirmed: true })
  if (!result.ok) return resultError(result)
  selectedPath = null
  revision = null
  dirty = false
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
  void (async () => {
    await refresh()
    if (change.relativePath !== selectedPath) return
    if (dirty) {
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
