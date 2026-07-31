const JAVA_SOURCE_ROOTS = ["src/main/java/", "src/test/java/"];
const JAVA_IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/u;

export const JAVA_TEMPLATE_OPTIONS = [
  { value: "auto", label: "경로와 파일명으로 자동 선택" },
  { value: "java-class", label: "Java Class" },
  { value: "java-interface", label: "Java Interface" },
  { value: "java-record", label: "Java Record" },
  { value: "java-enum", label: "Java Enum" },
  { value: "spring-controller", label: "Spring Controller" },
  { value: "spring-service", label: "Spring Service" },
  { value: "spring-entity", label: "JPA Entity" },
  { value: "spring-repository", label: "Spring Data Repository" },
  { value: "junit-test", label: "JUnit Test" },
];

function normalizePath(relativePath) {
  return String(relativePath ?? "")
    .replaceAll("\\", "/")
    .replace(/^\.\//u, "")
    .replace(/\/{2,}/gu, "/");
}

function sourceRootDetails(relativePath) {
  const normalized = normalizePath(relativePath);
  for (const root of JAVA_SOURCE_ROOTS) {
    const index = normalized.indexOf(root);
    if (index >= 0) {
      return {
        normalized,
        root,
        sourceRelativePath: normalized.slice(index + root.length),
      };
    }
  }
  return { normalized, root: null, sourceRelativePath: normalized };
}

export function isJavaFilePath(relativePath) {
  return normalizePath(relativePath).toLowerCase().endsWith(".java");
}

export function javaTypeNameForPath(relativePath) {
  const normalized = normalizePath(relativePath);
  const fileName = normalized.split("/").at(-1) ?? "";
  if (!fileName.endsWith(".java")) return null;
  const typeName = fileName.slice(0, -5);
  return JAVA_IDENTIFIER.test(typeName) ? typeName : null;
}

export function javaPackageForPath(relativePath) {
  const { root, sourceRelativePath } = sourceRootDetails(relativePath);
  if (root === null) return null;
  const segments = sourceRelativePath.split("/").slice(0, -1).filter(Boolean);
  if (segments.length === 0) return null;
  return segments.every((segment) => JAVA_IDENTIFIER.test(segment))
    ? segments.join(".")
    : null;
}

export function inferJavaTemplate(relativePath) {
  const typeName = javaTypeNameForPath(relativePath) ?? "";
  const normalized = normalizePath(relativePath);
  if (normalized.includes("/src/test/java/") || normalized.startsWith("src/test/java/")) {
    return "junit-test";
  }
  if (typeName.endsWith("Controller")) return "spring-controller";
  if (typeName.endsWith("Service")) return "spring-service";
  if (typeName.endsWith("Repository")) return "spring-repository";
  if (typeName.endsWith("Entity")) return "spring-entity";
  if (typeName.endsWith("Record") || typeName.endsWith("Response") || typeName.endsWith("Request")) {
    return "java-record";
  }
  return "java-class";
}

function packagePrefix(packageName) {
  return packageName ? `package ${packageName};\n\n` : "";
}

function camelToSnake(value) {
  return value
    .replace(/([a-z0-9])([A-Z])/gu, "$1_$2")
    .replace(/([A-Z])([A-Z][a-z])/gu, "$1_$2")
    .toLowerCase();
}

function simpleStem(typeName, suffix) {
  const stem = typeName.endsWith(suffix)
    ? typeName.slice(0, -suffix.length)
    : typeName;
  return stem || typeName;
}

function classTemplate(packageName, typeName) {
  return `${packagePrefix(packageName)}public class ${typeName} {\n\n}\n`;
}

function interfaceTemplate(packageName, typeName) {
  return `${packagePrefix(packageName)}public interface ${typeName} {\n\n}\n`;
}

function recordTemplate(packageName, typeName) {
  return `${packagePrefix(packageName)}public record ${typeName}(\n) {\n}\n`;
}

function enumTemplate(packageName, typeName) {
  return `${packagePrefix(packageName)}public enum ${typeName} {\n\n}\n`;
}

function controllerTemplate(packageName, typeName) {
  return `${packagePrefix(packageName)}import lombok.RequiredArgsConstructor;\nimport org.springframework.web.bind.annotation.RequestMapping;\nimport org.springframework.web.bind.annotation.RestController;\n\n@RestController\n@RequestMapping("/api/v1")\n@RequiredArgsConstructor\npublic class ${typeName} {\n\n}\n`;
}

function serviceTemplate(packageName, typeName) {
  return `${packagePrefix(packageName)}import lombok.RequiredArgsConstructor;\nimport org.springframework.stereotype.Service;\nimport org.springframework.transaction.annotation.Transactional;\n\n@Service\n@RequiredArgsConstructor\n@Transactional(readOnly = true)\npublic class ${typeName} {\n\n}\n`;
}

function entityTemplate(packageName, typeName) {
  const tableStem = simpleStem(typeName, "Entity");
  const tableName = `tb_${camelToSnake(tableStem)}`;
  return `${packagePrefix(packageName)}import jakarta.persistence.Entity;\nimport jakarta.persistence.GeneratedValue;\nimport jakarta.persistence.GenerationType;\nimport jakarta.persistence.Id;\nimport jakarta.persistence.Table;\nimport lombok.AccessLevel;\nimport lombok.Getter;\nimport lombok.NoArgsConstructor;\n\n@Getter\n@Entity\n@Table(name = "${tableName}")\n@NoArgsConstructor(access = AccessLevel.PROTECTED)\npublic class ${typeName} {\n\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n}\n`;
}

function repositoryTemplate(packageName, typeName) {
  const entityName = `${simpleStem(typeName, "Repository")}Entity`;
  const entityPackage = packageName?.endsWith(".repository")
    ? `${packageName.slice(0, -".repository".length)}.entity`
    : packageName?.endsWith(".repo")
      ? `${packageName.slice(0, -".repo".length)}.entity`
      : null;
  const entityImport = entityPackage
    ? `import ${entityPackage}.${entityName};\n`
    : "";
  return `${packagePrefix(packageName)}${entityImport}import org.springframework.data.jpa.repository.JpaRepository;\n\npublic interface ${typeName} extends JpaRepository<${entityName}, Long> {\n}\n`;
}

function junitTemplate(packageName, typeName) {
  return `${packagePrefix(packageName)}import org.junit.jupiter.api.Test;\n\nclass ${typeName} {\n\n    @Test\n    void test() {\n    }\n}\n`;
}

const TEMPLATE_BUILDERS = {
  "java-class": classTemplate,
  "java-interface": interfaceTemplate,
  "java-record": recordTemplate,
  "java-enum": enumTemplate,
  "spring-controller": controllerTemplate,
  "spring-service": serviceTemplate,
  "spring-entity": entityTemplate,
  "spring-repository": repositoryTemplate,
  "junit-test": junitTemplate,
};

export function createJavaFileContent(relativePath, template = "auto") {
  if (!isJavaFilePath(relativePath)) return "";
  const typeName = javaTypeNameForPath(relativePath);
  if (typeName === null) return "";
  const packageName = javaPackageForPath(relativePath);
  const resolvedTemplate = template === "auto"
    ? inferJavaTemplate(relativePath)
    : template;
  const builder = TEMPLATE_BUILDERS[resolvedTemplate] ?? classTemplate;
  return builder(packageName, typeName);
}

export function describeJavaFile(relativePath, template = "auto") {
  const typeName = javaTypeNameForPath(relativePath);
  if (typeName === null) return null;
  const resolvedTemplate = template === "auto"
    ? inferJavaTemplate(relativePath)
    : template;
  const option = JAVA_TEMPLATE_OPTIONS.find((item) => item.value === resolvedTemplate);
  return {
    packageName: javaPackageForPath(relativePath),
    typeName,
    template: resolvedTemplate,
    templateLabel: option?.label ?? "Java Class",
  };
}
