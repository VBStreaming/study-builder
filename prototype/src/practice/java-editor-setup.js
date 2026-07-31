import {
  javaPackageForPath,
  javaTypeNameForPath,
} from "./java-file-template.js";

const registeredMonaco = new WeakSet();

export const JAVA_SPRING_SNIPPETS = [
  {
    label: "springapp",
    detail: "Spring Boot application class",
    documentation: "Spring Boot 애플리케이션 진입점을 만듭니다.",
    insertText: [
      "@SpringBootApplication",
      "public class ${1:Application} {",
      "",
      "    public static void main(String[] args) {",
      "        SpringApplication.run(${1:Application}.class, args);",
      "    }",
      "}",
    ].join("\n"),
  },
  {
    label: "restcontroller",
    detail: "Spring REST controller",
    documentation: "@RestController와 기본 요청 경로를 만듭니다.",
    insertText: [
      "@RestController",
      "@RequestMapping(\"${1:/api/v1}\")",
      "@RequiredArgsConstructor",
      "public class ${2:SampleController} {",
      "",
      "    ${0}",
      "}",
    ].join("\n"),
  },
  {
    label: "getmapping",
    detail: "Spring GET endpoint",
    documentation: "ResponseEntity를 반환하는 GET API를 만듭니다.",
    insertText: [
      "@GetMapping(\"${1:/path}\")",
      "public ResponseEntity<${2:Void}> ${3:get}() {",
      "    ${0:return ResponseEntity.ok().build();}",
      "}",
    ].join("\n"),
  },
  {
    label: "postmapping",
    detail: "Spring POST endpoint",
    documentation: "@Valid 요청 DTO를 받는 POST API를 만듭니다.",
    insertText: [
      "@PostMapping",
      "public ResponseEntity<${1:Response}> ${2:create}(",
      "    @Valid @RequestBody ${3:Request} request",
      ") {",
      "    ${0:return ResponseEntity.status(HttpStatus.CREATED).build();}",
      "}",
    ].join("\n"),
  },
  {
    label: "service",
    detail: "Spring service",
    documentation: "생성자 주입과 읽기 전용 트랜잭션을 사용하는 Service를 만듭니다.",
    insertText: [
      "@Service",
      "@RequiredArgsConstructor",
      "@Transactional(readOnly = true)",
      "public class ${1:SampleService} {",
      "",
      "    ${0}",
      "}",
    ].join("\n"),
  },
  {
    label: "transactional",
    detail: "Transactional method",
    documentation: "쓰기 트랜잭션 메서드를 만듭니다.",
    insertText: [
      "@Transactional",
      "public ${1:void} ${2:execute}() {",
      "    ${0}",
      "}",
    ].join("\n"),
  },
  {
    label: "entity",
    detail: "JPA entity",
    documentation: "ID 필드를 포함한 JPA Entity 골격을 만듭니다.",
    insertText: [
      "@Getter",
      "@Entity",
      "@Table(name = \"${1:tb_sample}\")",
      "@NoArgsConstructor(access = AccessLevel.PROTECTED)",
      "public class ${2:SampleEntity} {",
      "",
      "    @Id",
      "    @GeneratedValue(strategy = GenerationType.IDENTITY)",
      "    private Long id;",
      "",
      "    ${0}",
      "}",
    ].join("\n"),
  },
  {
    label: "repository",
    detail: "Spring Data JPA repository",
    documentation: "JpaRepository를 확장하는 Repository를 만듭니다.",
    insertText: "public interface ${1:SampleRepository} extends JpaRepository<${2:SampleEntity}, ${3:Long}> {\n}\n",
  },
  {
    label: "requestrecord",
    detail: "Validated request record",
    documentation: "Jakarta Validation을 사용하는 요청 DTO를 만듭니다.",
    insertText: [
      "public record ${1:SampleRequest}(",
      "    @NotBlank String ${2:value}",
      ") {",
      "}",
    ].join("\n"),
  },
  {
    label: "junit",
    detail: "JUnit 5 test",
    documentation: "Given-When-Then 구조의 JUnit 5 테스트를 만듭니다.",
    insertText: [
      "@Test",
      "void ${1:shouldWork}() {",
      "    // given",
      "    ${2}",
      "",
      "    // when",
      "    ${3}",
      "",
      "    // then",
      "    ${0}",
      "}",
    ].join("\n"),
  },
];

const SPRING_HOVERS = {
  "@RestController": "HTTP 요청을 처리하고 반환값을 응답 본문으로 직렬화하는 Spring MVC 컴포넌트입니다.",
  "@RequestMapping": "Controller 또는 메서드의 공통 요청 경로와 HTTP 조건을 지정합니다.",
  "@Service": "비즈니스 로직을 담당하는 Spring Bean임을 나타냅니다.",
  "@Transactional": "메서드 또는 클래스의 데이터베이스 작업을 하나의 트랜잭션 경계로 묶습니다.",
  "@Entity": "JPA가 관리하는 영속성 객체임을 나타냅니다.",
  "@Repository": "데이터 접근 계층의 Spring Bean임을 나타내며 데이터 접근 예외 변환을 적용합니다.",
  "@Valid": "요청 객체에 선언된 Jakarta Validation 제약 조건을 검사합니다.",
  "@RequiredArgsConstructor": "Lombok이 final 필드를 매개변수로 받는 생성자를 생성합니다.",
};

function normalizeModelPath(model) {
  const source = model?.uri?.path || model?.uri?.toString?.() || "";
  return String(source)
    .replace(/^file:\/\//u, "")
    .replace(/^study-builder:\/\/workspace\//u, "")
    .replace(/^\/+/, "");
}

export function editorOptionsForPath(relativePath) {
  const extension = String(relativePath ?? "").split(".").at(-1)?.toLowerCase();
  const javaLike = extension === "java" || extension === "kt";
  const configLike = ["json", "yaml", "yml", "xml", "properties", "gradle"].includes(extension);
  return {
    tabSize: javaLike ? 4 : configLike ? 2 : 2,
    insertSpaces: true,
    detectIndentation: false,
    formatOnPaste: javaLike,
    formatOnType: javaLike,
    autoIndent: "full",
    bracketPairColorization: { enabled: true },
    guides: {
      bracketPairs: true,
      indentation: true,
      highlightActiveIndentation: true,
    },
    folding: true,
    foldingHighlight: true,
    linkedEditing: true,
    matchBrackets: "always",
    quickSuggestions: {
      other: true,
      comments: false,
      strings: false,
    },
    suggest: {
      preview: true,
      showSnippets: true,
      snippetsPreventQuickSuggestions: false,
    },
    snippetSuggestions: "top",
    parameterHints: { enabled: true },
    inlayHints: { enabled: "on" },
    renderLineHighlight: "all",
    smoothScrolling: true,
  };
}

export function editorStatusForPath(relativePath) {
  const extension = String(relativePath ?? "").split(".").at(-1)?.toLowerCase();
  if (extension === "java") return { language: "Java", indentation: "Spaces: 4", runtime: "Java 21" };
  if (extension === "kt") return { language: "Kotlin", indentation: "Spaces: 4", runtime: "JVM" };
  if (extension === "gradle") return { language: "Gradle", indentation: "Spaces: 4", runtime: "Gradle" };
  if (extension === "yaml" || extension === "yml") return { language: "YAML", indentation: "Spaces: 2", runtime: "" };
  if (extension === "json") return { language: "JSON", indentation: "Spaces: 2", runtime: "" };
  return { language: extension?.toUpperCase() || "Plain Text", indentation: "Spaces: 2", runtime: "" };
}

export function registerJavaSpringEditor(monaco) {
  if (!monaco || registeredMonaco.has(monaco)) return;
  registeredMonaco.add(monaco);

  monaco.languages.registerCompletionItemProvider("java", {
    triggerCharacters: ["@"],
    provideCompletionItems(model, position) {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };
      return {
        suggestions: JAVA_SPRING_SNIPPETS.map((snippet) => ({
          label: snippet.label,
          kind: monaco.languages.CompletionItemKind.Snippet,
          detail: snippet.detail,
          documentation: snippet.documentation,
          insertText: snippet.insertText,
          insertTextRules:
            monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          range,
          sortText: `0-${snippet.label}`,
        })),
      };
    },
  });

  monaco.languages.registerHoverProvider("java", {
    provideHover(model, position) {
      const word = model.getWordAtPosition(position);
      if (!word) return null;
      const line = model.getLineContent(position.lineNumber);
      const annotation = `@${word.word}`;
      if (!line.includes(annotation) || !SPRING_HOVERS[annotation]) return null;
      return {
        range: new monaco.Range(
          position.lineNumber,
          word.startColumn - 1,
          position.lineNumber,
          word.endColumn,
        ),
        contents: [
          { value: `**${annotation}**` },
          { value: SPRING_HOVERS[annotation] },
        ],
      };
    },
  });

  monaco.languages.registerCodeActionProvider("java", {
    provideCodeActions(model) {
      const relativePath = normalizeModelPath(model);
      const packageName = javaPackageForPath(relativePath);
      if (!packageName || /^\s*package\s+[\w.]+\s*;/mu.test(model.getValue())) {
        return { actions: [], dispose() {} };
      }
      return {
        actions: [
          {
            title: `package ${packageName}; 추가`,
            kind: "quickfix",
            diagnostics: [],
            edit: {
              edits: [
                {
                  resource: model.uri,
                  textEdit: {
                    range: new monaco.Range(1, 1, 1, 1),
                    text: `package ${packageName};\n\n`,
                  },
                  versionId: model.getVersionId(),
                },
              ],
            },
            isPreferred: true,
          },
        ],
        dispose() {},
      };
    },
  });

}

export function expectedJavaTypeForPath(relativePath) {
  return javaTypeNameForPath(relativePath);
}
