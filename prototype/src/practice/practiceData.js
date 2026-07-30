export const practiceSteps = [
  {
    id: 1,
    pageId: "spring-chapter-00",
    chapter: "Chapter 00",
    title: "환경과 프로젝트",
    heading: "Studymate를 실행하세요",
    objective: "Spring Boot 프로젝트 구조를 확인하고 실제 테스트와 서버를 실행합니다.",
    task: ["Java 21 환경 확인", "./gradlew test 실행", "Swagger UI 확인"],
    file: "src/main/java/com/ducami/studymate/StudymateApplication.java",
  },
  {
    id: 2,
    pageId: "spring-chapter-01",
    chapter: "Chapter 01",
    title: "Study 조회 API",
    heading: "Study 조회 흐름을 따라가세요",
    objective: "Controller, Service, Repository, Entity와 응답 DTO의 역할을 코드에서 확인합니다.",
    task: ["GET /api/v1/studies 확인", "상세 조회의 Optional 확인", "응답 DTO 변환 위치 확인"],
    file: "src/main/java/com/ducami/studymate/domain/study/controller/StudyController.java",
  },
  {
    id: 3,
    pageId: "spring-chapter-02",
    chapter: "Chapter 02",
    title: "Study CRUD",
    heading: "Study 쓰기 API를 검증하세요",
    objective: "생성·수정·삭제와 Bean Validation, 트랜잭션, Dirty Checking을 확인합니다.",
    task: ["POST/PUT/DELETE 요청 확인", "@Valid 규칙 확인", "StudyControllerTest 통과"],
    file: "src/test/java/com/ducami/studymate/domain/study/controller/StudyControllerTest.java",
  },
  {
    id: 4,
    pageId: "spring-chapter-03",
    chapter: "Chapter 03",
    title: "Study와 Todo",
    heading: "Todo 연관관계를 확인하세요",
    objective: "Study별 Todo 생성·조회·상태 변경과 JPA 연관관계를 검증합니다.",
    task: ["@ManyToOne과 FK 확인", "Todo Query Method 확인", "TodoControllerTest 통과"],
    file: "src/main/java/com/ducami/studymate/domain/todo/entity/TodoEntity.java",
  },
  {
    id: 5,
    pageId: "spring-chapter-04",
    chapter: "Chapter 04",
    title: "응답과 예외",
    heading: "공통 응답 계약을 확인하세요",
    objective: "ApiResponse와 ApplicationException이 성공·실패 응답을 통일하는 흐름을 확인합니다.",
    task: ["ApiResponse<T> 확인", "@RestControllerAdvice 확인", "Validation 오류 응답 확인"],
    file: "src/main/java/com/ducami/studymate/global/exception/handler/GlobalExceptionHandler.java",
  },
  {
    id: 6,
    pageId: "spring-chapter-05",
    chapter: "Chapter 05",
    title: "회원가입과 로그인",
    heading: "사용자 인증 정보를 검증하세요",
    objective: "BCrypt 해시와 회원가입·로그인 서비스가 비밀번호를 안전하게 처리하는지 확인합니다.",
    task: ["PasswordEncoder Bean 확인", "중복 이메일 확인", "UserControllerTest 통과"],
    file: "src/main/java/com/ducami/studymate/domain/auth/service/AuthService.java",
  },
  {
    id: 7,
    pageId: "spring-chapter-06",
    chapter: "Chapter 06",
    title: "JWT와 Security",
    heading: "보호된 API 인증을 확인하세요",
    objective: "JWT 발급·검증과 Security Filter가 현재 사용자를 구성하는 흐름을 확인합니다.",
    task: ["Bearer Token 추출 확인", "SecurityContext 저장 확인", "전체 테스트 통과"],
    file: "src/main/java/com/ducami/studymate/global/security/jwt/filter/JwtAuthenticationFilter.java",
  },
];

export const command = {
  commandId: "studymate-test",
  display: "./gradlew test",
  executable: "./gradlew",
  args: ["test"],
};

export function practiceStep(step) {
  return practiceSteps.find((candidate) => candidate.id === step) ?? practiceSteps[0];
}

export function practiceNoteForRun(runSummary) {
  const summary = runSummary.trim();
  return summary
    ? `실습에서 실행한 테스트 결과:\n\n${summary}`
    : "실습에서 실행한 테스트 결과를 기록하지 못했습니다.";
}
