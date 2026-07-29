import { useState } from "react";

export function useWorkspaceActions(workspace) {
  const [action, setAction] = useState(null);
  const selectedEntry = workspace.entries.find(
    (entry) => entry.relativePath === workspace.selectedPath,
  );
  const createPath = (name) => {
    if (!selectedEntry) return name;
    const parent = selectedEntry.kind === "directory"
      ? selectedEntry.relativePath
      : selectedEntry.relativePath.split("/").slice(0, -1).join("/");
    return parent ? `${parent}/${name}` : name;
  };

  const confirm = async (value) => {
    if (!action) return;
    const succeeded =
      action.type === "create-file"
        ? await workspace.create("file", value)
        : action.type === "create-directory"
          ? await workspace.create("directory", value)
          : action.type === "rename"
            ? await workspace.rename(action.entry, value)
            : await workspace.trash(action.entry);
    if (succeeded) setAction(null);
  };

  return {
    action,
    createFile: () => setAction({
      type: "create-file",
      initialValue: createPath("new-file.ts"),
    }),
    createDirectory: () => setAction({
      type: "create-directory",
      initialValue: createPath("new-folder"),
    }),
    rename: (entry) => setAction({
      type: "rename",
      entry,
      initialValue: entry.relativePath,
    }),
    trash: (entry) => setAction({ type: "trash", entry }),
    cancel: () => setAction(null),
    confirm,
  };
}
