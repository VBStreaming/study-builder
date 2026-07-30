import type {
  WorkspaceGrant,
  WorkspaceResult,
} from "./workspace-policy.js";
import { lstat, realpath } from "node:fs/promises";
import path from "node:path";

export type NativeDirectoryPicker = (
  options: {
    readonly properties: readonly ["openDirectory"];
  },
) => Promise<{
  readonly canceled: boolean;
  readonly filePaths: readonly string[];
}>;

export async function pickWorkspace(
  showOpenDialog: NativeDirectoryPicker,
): Promise<WorkspaceResult<WorkspaceGrant | null>> {
  try {
    const selection = await showOpenDialog({ properties: ["openDirectory"] });
    if (selection.canceled) {
      return { ok: true, value: null };
    }

    const selectedPath = selection.filePaths[0];
    if (
      selectedPath === undefined
      || selection.filePaths.length !== 1
      || !path.isAbsolute(selectedPath)
    ) {
      return ioFailure();
    }
    return grantWorkspacePath(selectedPath);
  } catch (error) {
    if (error instanceof Error) {
      return ioFailure();
    }
    throw error;
  }
}

export async function grantWorkspacePath(
  selectedPath: string,
): Promise<WorkspaceResult<WorkspaceGrant>> {
  try {
    if (!path.isAbsolute(selectedPath)) return ioFailure();
    const canonicalRoot = await realpath(selectedPath);
    if (!(await lstat(canonicalRoot)).isDirectory()) return ioFailure();
    return {
      ok: true,
      value: {
        displayName: path.basename(canonicalRoot) || canonicalRoot,
        canonicalRoot,
      },
    };
  } catch (error) {
    if (error instanceof Error) return ioFailure();
    throw error;
  }
}

function ioFailure<T>(): WorkspaceResult<T> {
  return {
    ok: false,
    error: {
      code: "IO_ERROR",
      message: "파일 작업을 완료하지 못했습니다.",
      retryable: true,
    },
  };
}
