export function isEditorTabDirty(tab) {
  return tab.content !== tab.savedContent
}

export function isPathInsideEntry(relativePath, entryPath) {
  return relativePath === entryPath || relativePath.startsWith(`${entryPath}/`)
}

export function upsertEditorTab(tabs, tab) {
  const index = tabs.findIndex((candidate) => candidate.relativePath === tab.relativePath)
  if (index === -1) return [...tabs, tab]
  return tabs.map((candidate, candidateIndex) => candidateIndex === index ? tab : candidate)
}

export function updateEditorTab(tabs, relativePath, update) {
  return tabs.map((tab) => {
    if (tab.relativePath !== relativePath) return tab
    return typeof update === "function" ? update(tab) : { ...tab, ...update }
  })
}

export function closeEditorTabState(tabs, activePath, relativePath) {
  const closingIndex = tabs.findIndex((tab) => tab.relativePath === relativePath)
  if (closingIndex === -1) return { tabs, activePath }

  const nextTabs = tabs.filter((tab) => tab.relativePath !== relativePath)
  if (activePath !== relativePath) return { tabs: nextTabs, activePath }

  return {
    tabs: nextTabs,
    activePath:
      nextTabs[closingIndex]?.relativePath
      ?? nextTabs[closingIndex - 1]?.relativePath
      ?? null,
  }
}

export function removeEditorTabsForEntry(tabs, activePath, entryPath) {
  const firstRemovedIndex = tabs.findIndex((tab) =>
    isPathInsideEntry(tab.relativePath, entryPath))
  if (firstRemovedIndex === -1) return { tabs, activePath }

  const nextTabs = tabs.filter((tab) => !isPathInsideEntry(tab.relativePath, entryPath))
  if (activePath === null || !isPathInsideEntry(activePath, entryPath)) {
    return { tabs: nextTabs, activePath }
  }

  return {
    tabs: nextTabs,
    activePath:
      nextTabs[firstRemovedIndex]?.relativePath
      ?? nextTabs[firstRemovedIndex - 1]?.relativePath
      ?? null,
  }
}

export function renamedEditorPath(relativePath, fromPath, toPath) {
  return isPathInsideEntry(relativePath, fromPath)
    ? `${toPath}${relativePath.slice(fromPath.length)}`
    : relativePath
}

export function renameEditorTabsForEntry(tabs, activePath, fromPath, toPath) {
  return {
    tabs: tabs.map((tab) => isPathInsideEntry(tab.relativePath, fromPath)
      ? {
          ...tab,
          relativePath: renamedEditorPath(tab.relativePath, fromPath, toPath),
        }
      : tab),
    activePath: activePath === null
      ? null
      : renamedEditorPath(activePath, fromPath, toPath),
  }
}
