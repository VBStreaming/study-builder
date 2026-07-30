import type { AppData, WikiDocument } from "./app-schema.js";

const COURSE_URL =
  "https://app.notion.com/p/SpringBoot-3aa6e559a65080b8ace0f98e381cd264";

function chapter(
  id: string,
  title: string,
  objective: string,
  concepts: string,
  practice: string,
  code: string,
): WikiDocument {
  return {
    id,
    bookId: "spring",
    title,
    blocks: [
      { id: `${id}-objective-title`, kind: "heading", content: "학습 목표" },
      { id: `${id}-objective`, kind: "paragraph", content: objective },
      { id: `${id}-concept-title`, kind: "heading", content: "핵심 개념" },
      { id: `${id}-concept`, kind: "paragraph", content: concepts },
      { id: `${id}-code`, kind: "code", content: code },
      { id: `${id}-practice-title`, kind: "heading", content: "직접 확인하기" },
      { id: `${id}-practice`, kind: "paragraph", content: practice },
      {
        id: `${id}-source`,
        kind: "source",
        content: `DUCAMI Spring Boot 강의 원문\n${COURSE_URL}`,
      },
    ],
  };
}

const chapters: readonly WikiDocument[] = [
  chapter(
    "spring-chapter-00",
    "Chapter 00. Spring Boot 시작과 프로젝트 생성",
    "Spring Framework와 Spring Boot의 역할을 구분하고 Java 21, Gradle, HTTP, JSON, 관계형 데이터베이스와 JPA의 기초를 확인합니다.",
    "Studymate 프로젝트를 생성한 뒤 Controller, Service, Entity, Repository가 맡는 책임과 패키지 구조를 읽습니다.",
    "프로젝트를 생성하고 ./gradlew test와 ./gradlew bootRun을 실행한 뒤 Swagger UI가 열리는지 확인합니다.",
    "@SpringBootApplication\npublic class StudymateApplication {\n    public static void main(String[] args) {\n        SpringApplication.run(StudymateApplication.class, args);\n    }\n}",
  ),
  chapter(
    "spring-chapter-01",
    "Chapter 01. Study 조회 API",
    "Spring MVC 요청 흐름을 따라 Study 목록과 상세 조회 REST API를 구현합니다.",
    "StudyEntity, StudyRepository, 응답 DTO, StudyService, StudyController를 분리하고 Optional과 @Transactional(readOnly = true)의 의미를 확인합니다.",
    "GET /api/v1/studies와 GET /api/v1/studies/{id}를 호출하고 Repository의 데이터가 DTO로 변환되는 지점을 추적합니다.",
    "@GetMapping\npublic ApiResponse<List<StudySummaryResponse>> findAll() {\n    return ApiResponse.ok(studyService.findAll());\n}",
  ),
  chapter(
    "spring-chapter-02",
    "Chapter 02. Study CRUD와 Validation",
    "Study 생성, 수정, 삭제 흐름을 만들고 요청 DTO의 Bean Validation 규칙을 적용합니다.",
    "@RequestBody, @Valid, save(), 영속성 컨텍스트, Dirty Checking, @Transactional, PUT과 PATCH의 차이를 코드에서 확인합니다.",
    "정상 요청과 제목이 빈 요청을 각각 전송하고 201, 200, 204, 400 응답을 확인합니다.",
    "public record CreateStudyRequest(\n    @NotBlank String title,\n    @NotBlank String content\n) {}",
  ),
  chapter(
    "spring-chapter-03",
    "Chapter 03. Study와 Todo 관계",
    "Study에 속한 Todo를 만들고 조회·수정·삭제하는 API를 구현합니다.",
    "@ManyToOne, @JoinColumn, mappedBy, FetchType.LAZY, cascade와 orphanRemoval을 구분하고 연관관계의 주인을 확인합니다.",
    "특정 Study에 Todo를 생성한 뒤 상태를 변경하고 다른 Study의 Todo에 접근할 수 없는지 테스트합니다.",
    "@ManyToOne(fetch = FetchType.LAZY)\n@JoinColumn(name = \"study_id\", nullable = false)\nprivate StudyEntity study;",
  ),
  chapter(
    "spring-chapter-04",
    "Chapter 04. 공통 응답과 예외 처리",
    "성공·실패 응답 형식을 통일하고 도메인 예외를 HTTP 상태 코드로 변환합니다.",
    "StatusCode, ApplicationException, ErrorResponse, ApiResponse<T>, @RestControllerAdvice와 MethodArgumentNotValidException의 처리 흐름을 학습합니다.",
    "존재하지 않는 Study와 검증에 실패한 요청을 보내 status, message, data.code가 일관되게 반환되는지 확인합니다.",
    "public record ApiResponse<T>(\n    int status,\n    String message,\n    T data\n) {}",
  ),
  chapter(
    "spring-chapter-05",
    "Chapter 05. 회원가입과 로그인",
    "User 도메인을 추가하고 BCrypt로 비밀번호를 저장한 뒤 회원가입과 로그인 검증을 구현합니다.",
    "UserRole, 이메일 Unique 제약, PasswordEncoder Bean, BCrypt 해시, SignupRequest와 LoginRequest의 책임을 확인합니다.",
    "회원가입 후 같은 이메일의 중복 가입을 거절하고 올바른 비밀번호와 잘못된 비밀번호의 로그인 결과를 비교합니다.",
    "if (!passwordEncoder.matches(request.password(), user.getPassword())) {\n    throw new InvalidCredentialsException();\n}",
  ),
  chapter(
    "spring-chapter-06",
    "Chapter 06. JWT와 Spring Security",
    "로그인 결과로 JWT를 발급하고 이후 요청에서 인증·인가를 적용합니다.",
    "JwtProperties, JwtProvider, Bearer Token, JwtAuthenticationFilter, SecurityFilterChain, UserPrincipal과 SecurityContext의 관계를 학습합니다.",
    "로그인으로 받은 Access Token을 Authorization 헤더에 넣어 보호된 Study API를 호출하고 누락·변조·만료 토큰을 검증합니다.",
    "Authorization: Bearer <access-token>\n\nJwtAuthenticationFilter → Authentication → SecurityContext",
  ),
];

export function createSeedData(): AppData {
  return {
    schemaVersion: 1,
    books: [
      {
        id: "spring",
        title: "SpringBoot를 이용한 백엔드 서비스 만들기",
        goal: "Studymate의 Study·Todo·인증 API를 직접 구현하기",
        currentPageId: "spring-chapter-00",
        progress: 0,
        kind: "practice",
      },
    ],
    wikiDocuments: chapters,
    notes: [],
    recentLearning: [],
    navigation: {
      currentBookId: "spring",
      currentPageId: "spring-chapter-00",
      mode: "home",
      practiceStep: 1,
    },
    workspace: null,
    selectedFile: null,
    latestRunSummary: null,
    panelLayout: {
      navigationWidth: null,
      guideWidth: null,
      fileTreeWidth: null,
      terminalHeight: null,
    },
  };
}
