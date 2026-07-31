import { useState } from "react";
import {
  createJavaFileContent,
  isJavaFilePath,
} from "../practice/java-file-template.js";

function javaSourceDirectory(entries) {
  const application = entries.find(
    (entry) =>
      entry.kind === "file"
      && entry.relativePath.startsWith("src/main/java/")
      && /Application\.java$/u.test(entry.name),
  );
  if (application) {
    return application.relativePath.split("/").slice(0, -1).join("/");
  }
  const preferred = entries
    .filter((entry) => entry.kind === "directory")
    .map((entry) => entry.relativePath)
    .filter((path) => path.startsWith("src/main/java/") && path !== "src/main/java")
    .sort((left, right) => left.split("/").length - right.split("/").length)[0];
  return preferred ?? "src/main/java/com/ducami/studymate";
}

function parentForEntry(entry) {
  if (!entry) return "";
  if (entry.kind === "directory") return entry.relativePath;
  return entry.relativePath.split("/").slice(0, -1).join("/");
}

function pathIn(entry, name) {
  const parent = parentForEntry(entry);
  return parent ? `${parent}/${name}` : name;
}

export function useWorkspaceActions(workspace) {
  const [action, setAction] = useState(null);
  const selectedEntry = workspace.entries.find(
    (entry) => entry.relativePath === workspace.selectedPath,
  ) ?? null;

  const confirm = async (input) => {
    if (!action) return;
    const payload = typeof input === "string"
      ? { relativePath: input, template: "auto" }
      : input;
    const relativePath = payload.relativePath;
    const content =
      action.type === "create-file" && isJavaFilePath(relativePath)
        ? createJavaFileContent(relativePath, payload.template)
        : "";
    const succeeded =
      action.type === "create-file"
        ? await workspace.create("file", relativePath, content)
        : action.type === "create-directory"
          ? await workspace.create("directory", relativePath)
          : action.type === "rename"
            ? await workspace.rename(action.entry, relativePath)
            : await workspace.trash(action.entry);
    if (succeeded) setAction(null);
  };

  return {
    action,
    createFile: (entry = selectedEntry) => {
      const parent = parentForEntry(entry);
      const javaContext = /(?:^|\/)src\/(?:main|test)\/java(?:\/|$)/u.test(parent);
      setAction({
        type: "create-file",
        initialValue: entry
          ? pathIn(entry, javaContext ? "NewClass.java" : "new-file.txt")
          : `${javaSourceDirectory(workspace.entries)}/NewClass.java`,
        template: "auto",
      });
    },
    createDirectory: (entry = selectedEntry) => setAction({
      type: "create-directory",
      initialValue: pathIn(entry, "new-folder"),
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
