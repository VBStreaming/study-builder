const TEXT_EXTENSIONS = new Set([
  "c",
  "cpp",
  "css",
  "gradle",
  "groovy",
  "h",
  "hpp",
  "html",
  "java",
  "js",
  "json",
  "jsx",
  "kt",
  "kts",
  "md",
  "properties",
  "py",
  "sh",
  "sql",
  "ts",
  "tsx",
  "xml",
  "yaml",
  "yml",
]);

const EXCLUDED_SEGMENTS = new Set([
  ".git",
  ".gradle",
  ".idea",
  "build",
  "dist",
  "node_modules",
  "out",
  "target",
]);

const SENSITIVE_NAME = /(?:^|[._-])(?:env|credential|credentials|secret|secrets|private|token|keystore|truststore)(?:[._-]|$)/iu;
const SENSITIVE_EXTENSION = /\.(?:jks|keystore|p12|pfx|pem|key|crt|cer)$/iu;

function extension(path) {
  const name = path.split("/").at(-1) ?? "";
  const index = name.lastIndexOf(".");
  return index < 0 ? "" : name.slice(index + 1).toLowerCase();
}

function isSafeTextPath(path) {
  const segments = path.split("/");
  if (segments.some((segment) => EXCLUDED_SEGMENTS.has(segment))) return false;
  const name = segments.at(-1) ?? "";
  if (SENSITIVE_NAME.test(name) || SENSITIVE_EXTENSION.test(name)) return false;
  return TEXT_EXTENSIONS.has(extension(path)) || [
    "Dockerfile",
    "gradlew",
    "mvnw",
    "settings.gradle",
    "build.gradle",
  ].includes(name);
}

function directory(path) {
  return path.split("/").slice(0, -1).join("/");
}

function baseName(path) {
  return (path.split("/").at(-1) ?? "").replace(/(?:Test)?\.[^.]+$/u, "");
}

function score(path, selectedPath, stepFile) {
  const selectedDirectory = directory(selectedPath);
  const selectedBase = baseName(selectedPath);
  const candidateBase = baseName(path);
  let value = 0;

  if (path === stepFile) value += 1200;
  if (directory(path) === selectedDirectory) value += 900;
  if (candidateBase === selectedBase) value += 850;
  if (candidateBase === `${selectedBase}Test` || selectedBase === `${candidateBase}Test`) {
    value += 820;
  }
  if (/^(?:build|settings)\.gradle(?:\.kts)?$/u.test(path)) value += 780;
  if (/^pom\.xml$/u.test(path)) value += 780;
  if (/src\/main\/resources\/application\.(?:ya?ml|properties)$/u.test(path)) {
    value += 740;
  }
  if (/Application\.(?:java|kt)$/u.test(path)) value += 700;
  if (path.startsWith("src/main/java/") || path.startsWith("src/main/kotlin/")) {
    value += 420;
  }
  if (path.startsWith("src/test/")) value += 360;
  if (path.endsWith(".java") || path.endsWith(".kt")) value += 180;
  return value;
}

export function relatedContextPaths(
  entries,
  selectedPath,
  stepFile,
  maximum = 8,
) {
  if (!selectedPath) return [];
  return entries
    .filter(
      (entry) =>
        entry.kind === "file" &&
        entry.relativePath !== selectedPath &&
        isSafeTextPath(entry.relativePath),
    )
    .map((entry) => ({
      path: entry.relativePath,
      score: score(entry.relativePath, selectedPath, stepFile),
    }))
    .filter((candidate) => candidate.score > 0)
    .sort((left, right) =>
      right.score !== left.score
        ? right.score - left.score
        : left.path.localeCompare(right.path, "en"),
    )
    .slice(0, maximum)
    .map((candidate) => candidate.path);
}

export function contextSummary(paths) {
  if (paths.length === 0) return "현재 파일만 전송";
  return `현재 파일 + 관련 파일 ${paths.length}개`;
}
