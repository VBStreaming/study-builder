import { lstat, realpath } from "node:fs/promises";
import path from "node:path";

export const WORKSPACE_LIMITS = {
  maxRelativePathLength: 1_024,
  maxFileBytes: 2 * 1_024 * 1_024,
  maxTreeDepth: 20,
  maxTreeEntries: 10_000,
  maxContextBytes: 128 * 1_024,
} as const;

export type WorkspaceErrorCode =
  | "INVALID_INPUT"
  | "PERMISSION_DENIED"
  | "NOT_FOUND"
  | "IO_ERROR";

export type WorkspaceResult<T> =
  | { readonly ok: true; readonly value: T }
  | {
      readonly ok: false;
      readonly error: {
        readonly code: WorkspaceErrorCode;
        readonly message: string;
        readonly retryable: boolean;
      };
    };

export type WorkspaceGrant = {
  readonly displayName: string;
  readonly canonicalRoot: string;
};

export type WorkspacePathKind = "file" | "tree";

const PUBLIC_MESSAGES = {
  INVALID_INPUT: "입력값이 올바르지 않습니다.",
  PERMISSION_DENIED: "작업공간 접근이 허용되지 않았습니다.",
  NOT_FOUND: "파일 또는 폴더를 찾을 수 없습니다.",
  IO_ERROR: "파일 작업을 완료하지 못했습니다.",
} as const;

const IGNORED_NAMES = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  ".gradle",
  "target",
]);

const SECRET_NAMES = new Set([
  ".npmrc",
  ".pypirc",
  ".netrc",
  ".aws",
  ".ssh",
  "credentials",
  "credentials.json",
  "secrets",
  "secrets.json",
]);

const SECRET_EXTENSIONS = new Set([".key", ".pem", ".p12", ".pfx"]);

const TEXT_EXTENSIONS = new Set(
  ".bash .c .cpp .css .cts .gql .go .gradle .graphql .h .hpp .html .java .js .json .jsonc .jsx .kt .kts .md .mdx .mts .properties .py .rs .scss .sh .sql .toml .ts .tsx .txt .xml .yaml .yml .zsh".split(" "),
);

const TEXT_FILENAMES = new Set(["dockerfile", "gradlew", "makefile"]);

function failure<T>(code: WorkspaceErrorCode): WorkspaceResult<T> {
  return {
    ok: false,
    error: {
      code,
      message: PUBLIC_MESSAGES[code],
      retryable: code === "IO_ERROR",
    },
  };
}

function normalizeRelativePath(
  relativePath: unknown,
  kind: WorkspacePathKind,
): WorkspaceResult<string> {
  if (
    typeof relativePath !== "string"
    || relativePath.includes("\0")
    || relativePath.length > WORKSPACE_LIMITS.maxRelativePathLength
  ) {
    return failure("INVALID_INPUT");
  }
  if (relativePath === "") {
    return kind === "tree"
      ? { ok: true, value: "" }
      : failure("INVALID_INPUT");
  }
  if (
    relativePath.startsWith("/")
    || relativePath.startsWith("\\")
    || /^[A-Za-z]:/.test(relativePath)
  ) {
    return failure("INVALID_INPUT");
  }

  const components = relativePath.replaceAll("\\", "/").split("/");
  if (components.includes("..")) {
    return failure("PERMISSION_DENIED");
  }
  const normalized = components
    .filter((component) => component !== "" && component !== ".")
    .join(path.sep);
  return normalized.length === 0
    ? failure("INVALID_INPUT")
    : { ok: true, value: normalized };
}

function isErrnoException(
  error: unknown,
): error is Error & { readonly code: string } {
  return error instanceof Error
    && "code" in error
    && typeof error.code === "string";
}

function isContained(root: string, target: string): boolean {
  const relative = path.relative(root, target);
  return relative === ""
    || (!path.isAbsolute(relative)
      && relative !== ".."
      && !relative.startsWith(`..${path.sep}`));
}

export async function resolveWorkspacePath(
  grant: WorkspaceGrant,
  relativePath: unknown,
  kind: WorkspacePathKind = "file",
): Promise<WorkspaceResult<string>> {
  const normalized = normalizeRelativePath(relativePath, kind);
  if (!normalized.ok) {
    return normalized;
  }
  if (isIgnoredWorkspacePath(normalized.value)) {
    return failure("PERMISSION_DENIED");
  }

  try {
    const canonicalRoot = await realpath(grant.canonicalRoot);
    if (normalized.value === "") {
      return { ok: true, value: canonicalRoot };
    }

    let candidate = canonicalRoot;
    const components = normalized.value.split(path.sep);
    for (const component of components) {
      candidate = path.join(candidate, component);
      const stats = await lstat(candidate);
      if (stats.isSymbolicLink()) {
        return failure("PERMISSION_DENIED");
      }
    }

    const canonicalTarget = await realpath(candidate);
    return isContained(canonicalRoot, canonicalTarget)
      ? { ok: true, value: canonicalTarget }
      : failure("PERMISSION_DENIED");
  } catch (error) {
    if (
      isErrnoException(error)
      && (error.code === "ENOENT" || error.code === "ENOTDIR")
    ) {
      return failure("NOT_FOUND");
    }
    if (error instanceof Error) {
      return failure("IO_ERROR");
    }
    throw error;
  }
}

export function isIgnoredWorkspacePath(relativePath: string): boolean {
  return relativePath
    .replaceAll("\\", "/")
    .split("/")
    .some((component) => {
      const name = component.toLowerCase();
      return IGNORED_NAMES.has(name)
        || SECRET_NAMES.has(name)
        || name === ".env"
        || name.startsWith(".env.")
        || SECRET_EXTENSIONS.has(path.extname(name));
    });
}

export function isSupportedTextPath(relativePath: string): boolean {
  if (isIgnoredWorkspacePath(relativePath)) {
    return false;
  }
  const name = path.basename(relativePath).toLowerCase();
  return TEXT_FILENAMES.has(name) || TEXT_EXTENSIONS.has(path.extname(name));
}

function validateLimit(value: number, limit: number): WorkspaceResult<null> {
  return Number.isSafeInteger(value) && value >= 0 && value <= limit
    ? { ok: true, value: null }
    : failure("INVALID_INPUT");
}

export function validateFileSize(bytes: number): WorkspaceResult<null> {
  return validateLimit(bytes, WORKSPACE_LIMITS.maxFileBytes);
}

export function validateTreeEntryCount(entries: number): WorkspaceResult<null> {
  return validateLimit(entries, WORKSPACE_LIMITS.maxTreeEntries);
}

export function validateContextSize(bytes: number): WorkspaceResult<null> {
  return validateLimit(bytes, WORKSPACE_LIMITS.maxContextBytes);
}
