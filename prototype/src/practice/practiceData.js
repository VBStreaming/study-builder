export const practiceSteps = [
  { id: 1, title: "요청 흐름 확인", status: "complete" },
  { id: 2, title: "관련 파일 살펴보기", status: "complete" },
  { id: 3, title: "POST /posts 구현", status: "current" },
  { id: 4, title: "테스트 실행", status: "upcoming" },
  { id: 5, title: "학습서에 기록", status: "upcoming" },
];

export const fileTree = [
  { id: "build", label: "build.gradle", depth: 0, kind: "file" },
  { id: "src", label: "src", depth: 0, kind: "folder" },
  { id: "main", label: "main / java / study", depth: 1, kind: "folder" },
  { id: "controller", label: "PostController.java", depth: 2, kind: "java" },
  { id: "service", label: "PostService.java", depth: 3, kind: "java" },
  { id: "request", label: "PostCreateRequest.java", depth: 2, kind: "java" },
  { id: "test", label: "test / java / study", depth: 1, kind: "folder" },
  { id: "test-file", label: "PostControllerTest.java", depth: 2, kind: "java" },
  { id: "readme", label: "README.md", depth: 0, kind: "file" },
];

export const codeBefore = [
  "@RestController",
  '@RequestMapping("/api")',
  "public class PostController {",
  "",
  '    @PostMapping("/post")',
  "    public ResponseEntity<PostResponse> create(",
  "        @RequestBody PostCreateRequest request",
  "    ) {",
  "        return ResponseEntity",
  "            .status(HttpStatus.CREATED)",
  "            .body(postService.create(request));",
  "    }",
  "}",
];

export const codeAfter = codeBefore.map((line) =>
  line.includes('@PostMapping("/post")')
    ? '    @PostMapping("/posts")'
    : line,
);

export const command = {
  commandId: "post-controller-test",
  display: "./gradlew test --tests PostControllerTest",
  executable: "./gradlew",
  args: ["test", "--tests", "PostControllerTest"],
};

export const savedNoteText =
  "Spring은 HTTP Method와 요청 경로를 함께 사용해 Controller 메서드를 찾는다. 테스트는 POST /posts로 요청했지만 Controller가 /post로 선언되어 있어 매핑되지 않았고 404가 발생했다. 경로를 /posts로 맞춘 뒤 테스트가 통과했다.";
