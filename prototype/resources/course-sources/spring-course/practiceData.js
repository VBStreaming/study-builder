export const practiceSteps = [
  {
    id: 1,
    pageId: "spring-chapter-00",
    chapter: "Chapter 00",
    title: "Spring Boot 프로젝트 생성",
    heading: "프로젝트를 실행하고 기본 구조를 확인하세요",
    objective: "Spring Boot 애플리케이션의 시작 흐름과 Gradle 프로젝트 구조를 설명하고 기본 테스트를 실행합니다.",
    concepts: [
      "Spring Framework와 Spring Boot의 관계",
      "Spring Container, Bean, IoC와 DI",
      "Gradle Wrapper와 의존성 관리",
      "HTTP·JSON·JPA의 기본 연결 구조",
    ],
    task: [
      "StudymateApplication.java의 main 메서드와 @SpringBootApplication을 확인합니다.",
      "build.gradle에서 Java 21과 Web·JPA·Validation 의존성을 구분합니다.",
      "./gradlew test를 실행해 시작 템플릿이 정상 빌드되는지 확인합니다.",
      "./gradlew bootRun으로 내장 서버가 시작되는지 확인합니다.",
    ],
    check: [
      "Spring Boot가 Spring Framework를 대체하는 기술인지 설명할 수 있나요?",
      "일반 객체와 Spring Bean의 생성 주체 차이를 설명할 수 있나요?",
      "gradle build와 ./gradlew build의 차이를 설명할 수 있나요?",
    ],
    file: "src/main/java/com/ducami/studymate/StudymateApplication.java",
    command: {
      commandId: "chapter-00-test",
      display: "./gradlew test --tests '*StudymateApplicationTests'",
      executable: "./gradlew",
      args: ["test", "--tests", "*StudymateApplicationTests"],
    },
    status: "current",
  },
  {
    id: 2,
    pageId: "spring-chapter-01",
    chapter: "Chapter 01",
    title: "Study 조회 API와 요청 흐름",
    heading: "Study 목록과 상세 조회 흐름을 구현하세요",
    objective: "Controller, Service, Repository와 JPA가 하나의 GET 요청을 처리하는 순서를 코드로 연결합니다.",
    concepts: [
      "DispatcherServlet과 요청 매핑",
      "Entity와 테이블 매핑",
      "Spring Data JPA Repository Proxy",
      "Response DTO와 JSON 직렬화",
    ],
    task: [
      "StudyEntity와 StudyRepository를 작성합니다.",
      "목록용 StudySummaryResponse와 상세용 StudyResponse를 분리합니다.",
      "GET /api/v1/studies와 GET /api/v1/studies/{id}를 구현합니다.",
      "StudyQueryControllerTest를 작성하고 두 조회 시나리오를 통과시킵니다.",
    ],
    check: [
      "Entity를 API 응답으로 그대로 반환하지 않는 이유는 무엇인가요?",
      "StudyRepository 구현 클래스를 작성하지 않아도 동작하는 이유는 무엇인가요?",
      "존재하지 않는 ID를 조회했을 때 현재 코드의 한계는 무엇인가요?",
    ],
    file: "src/main/java/com/ducami/studymate/domain/study/controller/StudyController.java",
    command: {
      commandId: "chapter-01-test",
      display: "./gradlew test --tests '*StudyQueryControllerTest'",
      executable: "./gradlew",
      args: ["test", "--tests", "*StudyQueryControllerTest"],
    },
    status: "upcoming",
  },
  {
    id: 3,
    pageId: "spring-chapter-02",
    chapter: "Chapter 02",
    title: "Study 생성·수정·삭제",
    heading: "Study CRUD와 입력 검증을 완성하세요",
    objective: "JSON 요청을 DTO로 받고 Validation과 쓰기 트랜잭션을 거쳐 DB 상태를 변경합니다.",
    concepts: [
      "@RequestBody와 JSON 역직렬화",
      "Bean Validation과 @Valid",
      "쓰기 트랜잭션과 JPA 변경 감지",
      "POST·PUT·DELETE 상태 코드",
    ],
    task: [
      "CreateStudyRequest와 UpdateStudyRequest에 입력 규칙을 작성합니다.",
      "StudyEntity에 생성과 update 메서드를 추가합니다.",
      "POST·PUT·DELETE Endpoint를 순서대로 구현합니다.",
      "정상 요청과 Validation 실패를 포함한 StudyCrudControllerTest를 통과시킵니다.",
    ],
    check: [
      "DB nullable 제약과 API Validation의 책임은 어떻게 다른가요?",
      "수정 메서드에서 repository.save를 다시 호출하지 않아도 UPDATE가 가능한 이유는 무엇인가요?",
      "PUT과 PATCH를 어떤 기준으로 구분할 수 있나요?",
    ],
    file: "src/main/java/com/ducami/studymate/domain/study/service/StudyService.java",
    command: {
      commandId: "chapter-02-test",
      display: "./gradlew test --tests '*StudyCrudControllerTest'",
      executable: "./gradlew",
      args: ["test", "--tests", "*StudyCrudControllerTest"],
    },
    status: "upcoming",
  },
  {
    id: 4,
    pageId: "spring-chapter-03",
    chapter: "Chapter 03",
    title: "Study별 Todo와 Entity 연관관계",
    heading: "Study에 속한 Todo API를 구현하세요",
    objective: "Foreign Key를 기준으로 Study와 Todo의 N:1 관계를 설계하고 중첩 리소스 API를 구현합니다.",
    concepts: [
      "Primary Key와 Foreign Key",
      "@ManyToOne과 @JoinColumn",
      "연관관계의 주인과 mappedBy",
      "LAZY 로딩과 Query Method",
    ],
    task: [
      "TodoStatus와 TodoEntity를 작성하고 Study 참조를 연결합니다.",
      "TodoRepository의 Study 조건 조회 메서드를 작성합니다.",
      "Study 하위 Todo 조회·생성·수정·상태 변경·삭제 API를 구현합니다.",
      "다른 Study의 Todo를 잘못 조회하거나 수정하지 못하도록 검증합니다.",
    ],
    check: [
      "왜 Foreign Key가 있는 Todo 쪽이 연관관계의 주인인가요?",
      "mappedBy에는 DB 컬럼명과 Java 필드명 중 무엇을 작성하나요?",
      "양방향 관계를 항상 만들지 않아도 되는 이유는 무엇인가요?",
    ],
    file: "src/main/java/com/ducami/studymate/domain/todo/entity/TodoEntity.java",
    command: {
      commandId: "chapter-03-test",
      display: "./gradlew test --tests '*TodoControllerTest'",
      executable: "./gradlew",
      args: ["test", "--tests", "*TodoControllerTest"],
    },
    status: "upcoming",
  },
  {
    id: 5,
    pageId: "spring-chapter-04",
    chapter: "Chapter 04",
    title: "공통 응답과 전역 예외 처리",
    heading: "성공과 실패 응답의 공통 규칙을 적용하세요",
    objective: "도메인 오류를 Java 타입으로 표현하고 전역 Handler에서 일관된 HTTP 응답으로 변환합니다.",
    concepts: [
      "사용자 정의 예외와 상속",
      "StatusCode Interface와 enum",
      "ApiResponse<T> 제네릭",
      "@RestControllerAdvice와 @ExceptionHandler",
    ],
    task: [
      "StatusCode와 도메인별 상태 코드 enum을 작성합니다.",
      "ApplicationException과 Study·Todo 예외를 작성합니다.",
      "GlobalExceptionHandler에 도메인·Validation 오류 처리를 추가합니다.",
      "Controller의 성공 응답을 ApiResponse<T> 형태로 통일합니다.",
    ],
    check: [
      "IllegalArgumentException보다 도메인 예외가 명확한 이유는 무엇인가요?",
      "ResponseEntity<ApiResponse<List<StudySummaryResponse>>>를 안쪽부터 읽을 수 있나요?",
      "Controller마다 try-catch를 반복하지 않아도 되는 이유는 무엇인가요?",
    ],
    file: "src/main/java/com/ducami/studymate/global/exception/GlobalExceptionHandler.java",
    command: {
      commandId: "chapter-04-test",
      display: "./gradlew test --tests '*GlobalExceptionHandlerTest'",
      executable: "./gradlew",
      args: ["test", "--tests", "*GlobalExceptionHandlerTest"],
    },
    status: "upcoming",
  },
  {
    id: 6,
    pageId: "spring-chapter-05",
    chapter: "Chapter 05",
    title: "회원가입과 로그인",
    heading: "사용자 저장과 비밀번호 검증을 구현하세요",
    objective: "사용자 정보를 저장하고 비밀번호를 단방향 해시로 처리한 뒤 로그인 입력을 검증합니다.",
    concepts: [
      "User Entity와 이메일 Unique 제약",
      "PasswordEncoder의 encode와 matches",
      "회원가입과 로그인 책임 분리",
      "Service 검증과 DB 제약의 역할",
    ],
    task: [
      "spring-security-crypto 의존성과 PasswordEncoder Bean을 추가합니다.",
      "UserEntity, UserRepository와 회원가입 DTO를 작성합니다.",
      "POST /api/v1/users/signup을 구현하고 비밀번호 해시를 확인합니다.",
      "POST /api/v1/auth/login을 구현하고 성공·실패 시나리오를 테스트합니다.",
    ],
    check: [
      "비밀번호를 양방향 암호화보다 해시로 저장하는 이유는 무엇인가요?",
      "같은 비밀번호의 BCrypt 결과가 달라도 matches가 가능한 이유는 무엇인가요?",
      "Service 중복 검사와 DB unique 제약을 함께 두는 이유는 무엇인가요?",
    ],
    file: "src/main/java/com/ducami/studymate/domain/user/service/UserService.java",
    command: {
      commandId: "chapter-05-test",
      display: "./gradlew test --tests '*AuthControllerTest'",
      executable: "./gradlew",
      args: ["test", "--tests", "*AuthControllerTest"],
    },
    status: "upcoming",
  },
  {
    id: 7,
    pageId: "spring-chapter-06",
    chapter: "Chapter 06",
    title: "JWT와 Spring Security",
    heading: "JWT 인증과 작성자 인가를 연결하세요",
    objective: "로그인 결과로 Access Token을 발급하고 Security Filter Chain에서 매 요청의 사용자를 인증합니다.",
    concepts: [
      "인증과 인가의 차이",
      "JWT Header·Payload·Signature",
      "Security Filter Chain과 SecurityContext",
      "401 인증 실패와 403 권한 부족",
    ],
    task: [
      "Spring Security와 JJWT 의존성 및 JwtProperties를 추가합니다.",
      "JwtProvider에서 Token 생성·검증·userId 추출을 구현합니다.",
      "JwtAuthenticationFilter와 SecurityFilterChain을 연결합니다.",
      "Study owner와 Todo author를 기준으로 수정·삭제 권한을 검증합니다.",
      "공개 API, 인증 API, 다른 사용자 접근 시나리오를 테스트합니다.",
    ],
    check: [
      "서명된 JWT의 Payload에 비밀번호를 넣으면 안 되는 이유는 무엇인가요?",
      "Filter가 Controller보다 먼저 인증을 처리하는 흐름을 설명할 수 있나요?",
      "인증된 사용자라도 다른 사용자의 Study를 수정할 수 없는 이유를 403과 연결해 설명할 수 있나요?",
    ],
    file: "src/main/java/com/ducami/studymate/global/security/JwtAuthenticationFilter.java",
    command: {
      commandId: "chapter-06-test",
      display: "./gradlew test --tests '*SecurityFlowTest'",
      executable: "./gradlew",
      args: ["test", "--tests", "*SecurityFlowTest"],
    },
    status: "upcoming",
  },
];

export function findPracticeStep(id) {
  return practiceSteps.find((step) => step.id === id) ?? practiceSteps[0];
}

export function findPracticeStepByPageId(pageId) {
  return practiceSteps.find((step) => step.pageId === pageId) ?? practiceSteps[0];
}

export const command = practiceSteps[0].command;

export const practiceStep = findPracticeStep;

export function practiceOutline(step) {
  return [
    { label: "개념", title: step.concepts.join(" · ") },
    { label: "구현", title: step.heading },
    { label: "직접 확인", title: step.task.join(" · ") },
    { label: "학습 확인", title: step.check.join(" · ") },
  ];
}

export function completedPracticeSteps(recentLearning = []) {
  return recentLearning.flatMap((entry) => {
    const match = /^practice-step-(\d+)$/u.exec(entry.id);
    if (match === null) return [];
    const step = Number(match[1]);
    return practiceSteps.some((candidate) => candidate.id === step) ? [step] : [];
  });
}

export function practiceNoteForRun(runSummary) {
  const summary = runSummary.trim();
  return summary
    ? `실습에서 실행한 테스트 결과:\n\n${summary}`
    : "실습에서 실행한 테스트 결과를 기록하지 못했습니다.";
}

export const savedNoteText =
  "테스트 결과와 코드 변경 이유를 현재 Chapter의 위키 문서에 기록합니다. 통과한 요청, 실패 원인, 수정한 파일과 다시 확인할 내용을 짧게 정리합니다.";
