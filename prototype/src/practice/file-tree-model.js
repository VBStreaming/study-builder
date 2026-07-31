export function pathParent(relativePath) {
  const parts = String(relativePath ?? "").split("/").filter(Boolean);
  parts.pop();
  return parts.join("/");
}

export function pathName(relativePath) {
  return String(relativePath ?? "").split("/").filter(Boolean).at(-1) ?? "";
}

export function joinRelativePath(parent, name) {
  const normalizedParent = String(parent ?? "").replace(/^\/+|\/+$/gu, "");
  const normalizedName = String(name ?? "").replace(/^\/+|\/+$/gu, "");
  return normalizedParent ? `${normalizedParent}/${normalizedName}` : normalizedName;
}

export function userWorkspaceEntries(entries) {
  return entries.filter(
    (entry) => entry.relativePath !== ".study-builder-template.json",
  );
}

function compareEntries(left, right) {
  if (left.kind !== right.kind) return left.kind === "directory" ? -1 : 1;
  return left.name.localeCompare(right.name, "en", {
    numeric: true,
    sensitivity: "base",
  });
}

export function ancestorPaths(relativePath) {
  const parts = String(relativePath ?? "").split("/").filter(Boolean);
  const output = [];
  for (let index = 1; index < parts.length; index += 1) {
    output.push(parts.slice(0, index).join("/"));
  }
  return output;
}

export function buildVisibleFileRows(entries, expandedPaths, query = "") {
  const childrenByParent = new Map();
  const entryByPath = new Map();
  for (const entry of entries) {
    entryByPath.set(entry.relativePath, entry);
    const parent = pathParent(entry.relativePath);
    const children = childrenByParent.get(parent) ?? [];
    children.push(entry);
    childrenByParent.set(parent, children);
  }
  for (const children of childrenByParent.values()) children.sort(compareEntries);

  const normalizedQuery = String(query).trim().toLowerCase();
  const includedPaths = new Set();
  if (normalizedQuery) {
    for (const entry of entries) {
      if (!entry.relativePath.toLowerCase().includes(normalizedQuery)) continue;
      includedPaths.add(entry.relativePath);
      ancestorPaths(entry.relativePath).forEach((path) => includedPaths.add(path));
      if (entry.kind === "directory") {
        for (const candidate of entries) {
          if (candidate.relativePath.startsWith(`${entry.relativePath}/`)) {
            includedPaths.add(candidate.relativePath);
          }
        }
      }
    }
  }

  const rows = [];
  const visit = (parent, depth) => {
    const children = childrenByParent.get(parent) ?? [];
    for (const entry of children) {
      if (normalizedQuery && !includedPaths.has(entry.relativePath)) continue;
      const childCount = (childrenByParent.get(entry.relativePath) ?? []).length;
      const expanded = normalizedQuery
        ? true
        : expandedPaths.has(entry.relativePath);
      rows.push({
        entry,
        depth,
        hasChildren: entry.kind === "directory" && childCount > 0,
        expanded,
      });
      if (entry.kind === "directory" && expanded) {
        visit(entry.relativePath, depth + 1);
      }
    }
  };
  visit("", 0);
  return rows;
}

export function inlineActionLocation(action) {
  if (!action || action.type === "trash") return null;
  const target = action.type === "rename"
    ? action.entry?.relativePath ?? action.initialValue ?? ""
    : action.initialValue ?? "";
  return {
    parentPath: pathParent(target),
    initialName: pathName(target),
    targetPath: target,
  };
}
