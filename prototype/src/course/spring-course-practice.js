export const springCoursePracticeSteps = [
  {
    "id": 1,
    "unitId": "spring-practice-01",
    "pageId": "spring-chapter-00",
    "sectionHeading": "Spring Boot 프로젝트 생성",
    "chapter": "Chapter 00",
    "title": "프로젝트 생성과 패키지 구조",
    "heading": "시작 프로젝트의 구조와 실행 흐름을 확인하세요",
    "objective": "Spring Boot 애플리케이션의 시작 클래스와 Gradle 프로젝트 구조를 설명합니다.",
    "concepts": [
      "@SpringBootApplication",
      "Gradle Wrapper",
      "패키지별 책임"
    ],
    "task": [
      "시작 클래스와 build.gradle을 확인합니다.",
      "기본 Context 테스트를 실행합니다."
    ],
    "check": [
      "시작 클래스가 최상위 패키지에 있는 이유를 설명합니다.",
      "Wrapper를 사용하는 이유를 기록합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/StudymateApplication.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-01-test",
      "display": "./gradlew test --tests '*StudymateApplicationTests'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*StudymateApplicationTests"
      ]
    },
    "command": {
      "commandId": "practice-01-test",
      "display": "./gradlew test --tests '*StudymateApplicationTests'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*StudymateApplicationTests"
      ]
    },
    "status": "current"
  },
  {
    "id": 2,
    "unitId": "spring-practice-02",
    "pageId": "spring-chapter-00-gradle",
    "sectionHeading": "직접 확인하는 실험",
    "chapter": "Chapter 00",
    "title": "Gradle Task와 의존성 확인",
    "heading": "Gradle이 제공하는 작업을 직접 확인하세요",
    "objective": "Wrapper로 Gradle Task를 조회하고 실행 결과를 자신의 말로 정리합니다.",
    "concepts": [
      "Task",
      "Wrapper",
      "의존성 범위"
    ],
    "task": [
      "Wrapper 버전을 확인합니다.",
      "tasks 결과에서 build와 test를 찾습니다.",
      "확인한 내용을 실습 노트로 저장합니다."
    ],
    "check": [
      "모든 Task가 같은 목적을 가지지 않는다는 점을 확인합니다.",
      "시스템 Gradle 대신 Wrapper를 사용했는지 확인합니다."
    ],
    "file": "build.gradle",
    "verification": {
      "kind": "observation",
      "commandId": "practice-02-tasks",
      "display": "./gradlew tasks",
      "executable": "./gradlew",
      "args": [
        "tasks"
      ]
    },
    "command": {
      "commandId": "practice-02-tasks",
      "display": "./gradlew tasks",
      "executable": "./gradlew",
      "args": [
        "tasks"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 3,
    "unitId": "spring-practice-03",
    "pageId": "spring-chapter-00-jpa",
    "sectionHeading": "직접 실습",
    "chapter": "Chapter 00",
    "title": "첫 Entity와 Repository",
    "heading": "Entity와 Repository의 연결을 확인하세요",
    "objective": "테이블과 Entity를 연결하고 Repository로 저장과 조회를 검증합니다.",
    "concepts": [
      "Entity",
      "Primary Key",
      "JpaRepository"
    ],
    "task": [
      "StudyEntity를 작성합니다.",
      "StudyRepository를 작성합니다.",
      "PersistenceSmokeTest를 통과시킵니다."
    ],
    "check": [
      "Entity와 DTO의 역할을 구분합니다.",
      "Repository 구현 객체를 누가 만드는지 설명합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/domain/study/entity/StudyEntity.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-03-test",
      "display": "./gradlew test --tests '*PersistenceSmokeTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*PersistenceSmokeTest"
      ]
    },
    "command": {
      "commandId": "practice-03-test",
      "display": "./gradlew test --tests '*PersistenceSmokeTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*PersistenceSmokeTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 4,
    "unitId": "spring-practice-04",
    "pageId": "spring-chapter-01",
    "sectionHeading": "목록 조회",
    "chapter": "Chapter 01",
    "title": "Study 조회 API",
    "heading": "Study 목록과 상세 조회 흐름을 구현하세요",
    "objective": "Controller, Service와 Repository를 연결해 조회 API를 완성합니다.",
    "concepts": [
      "Spring MVC",
      "Response DTO",
      "Repository Proxy"
    ],
    "task": [
      "목록과 상세 Response DTO를 분리합니다.",
      "GET Endpoint 두 개를 구현합니다."
    ],
    "check": [
      "Entity를 그대로 반환하지 않는 이유를 설명합니다.",
      "요청 처리 순서를 기록합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/domain/study/controller/StudyController.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-04-test",
      "display": "./gradlew test --tests '*StudyQueryControllerTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*StudyQueryControllerTest"
      ]
    },
    "command": {
      "commandId": "practice-04-test",
      "display": "./gradlew test --tests '*StudyQueryControllerTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*StudyQueryControllerTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 5,
    "unitId": "spring-practice-05",
    "pageId": "spring-chapter-02",
    "sectionHeading": "스터디 생성",
    "chapter": "Chapter 02",
    "title": "Study 생성과 입력 검증",
    "heading": "생성 요청 계약과 Validation을 구현하세요",
    "objective": "JSON 요청을 DTO로 받고 유효한 Study만 저장합니다.",
    "concepts": [
      "@RequestBody",
      "@Valid",
      "Bean Validation"
    ],
    "task": [
      "CreateStudyRequest를 작성합니다.",
      "생성 Endpoint와 Validation을 연결합니다."
    ],
    "check": [
      "DB 제약과 API Validation의 차이를 설명합니다.",
      "잘못된 요청이 저장되지 않는지 확인합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/domain/study/dto/CreateStudyRequest.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-05-test",
      "display": "./gradlew test --tests '*StudyCreateValidationTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*StudyCreateValidationTest"
      ]
    },
    "command": {
      "commandId": "practice-05-test",
      "display": "./gradlew test --tests '*StudyCreateValidationTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*StudyCreateValidationTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 6,
    "unitId": "spring-practice-06",
    "pageId": "spring-chapter-02",
    "sectionHeading": "스터디 수정",
    "chapter": "Chapter 02",
    "title": "Study 수정과 Dirty Checking",
    "heading": "트랜잭션 안에서 Study 상태를 변경하세요",
    "objective": "Entity 상태 변경과 JPA Dirty Checking을 연결합니다.",
    "concepts": [
      "@Transactional",
      "Dirty Checking",
      "PUT과 PATCH"
    ],
    "task": [
      "UpdateStudyRequest를 작성합니다.",
      "Entity update와 Service 수정 흐름을 연결합니다."
    ],
    "check": [
      "save 재호출 없이 UPDATE되는 이유를 설명합니다.",
      "PUT과 PATCH의 차이를 기록합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/domain/study/service/StudyService.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-06-test",
      "display": "./gradlew test --tests '*StudyUpdateControllerTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*StudyUpdateControllerTest"
      ]
    },
    "command": {
      "commandId": "practice-06-test",
      "display": "./gradlew test --tests '*StudyUpdateControllerTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*StudyUpdateControllerTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 7,
    "unitId": "spring-practice-07",
    "pageId": "spring-chapter-02",
    "sectionHeading": "스터디 삭제",
    "chapter": "Chapter 02",
    "title": "Study 삭제와 트랜잭션",
    "heading": "존재 여부를 확인하고 Study를 삭제하세요",
    "objective": "삭제 계약과 실패 상황을 구분해 안전한 삭제 흐름을 만듭니다.",
    "concepts": [
      "DELETE",
      "존재 확인",
      "트랜잭션"
    ],
    "task": [
      "삭제 Service와 Endpoint를 작성합니다.",
      "없는 ID 삭제 결과를 확인합니다."
    ],
    "check": [
      "삭제 전 조회가 필요한 이유를 설명합니다.",
      "정상 상태 코드를 확인합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/domain/study/service/StudyService.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-07-test",
      "display": "./gradlew test --tests '*StudyDeleteTransactionTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*StudyDeleteTransactionTest"
      ]
    },
    "command": {
      "commandId": "practice-07-test",
      "display": "./gradlew test --tests '*StudyDeleteTransactionTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*StudyDeleteTransactionTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 8,
    "unitId": "spring-practice-08",
    "pageId": "spring-chapter-03",
    "sectionHeading": "Todo 데이터 설계",
    "chapter": "Chapter 03",
    "title": "Todo 모델과 연관관계",
    "heading": "Todo와 Study의 N:1 관계를 설계하세요",
    "objective": "Foreign Key와 JPA 연관관계를 같은 모델로 표현합니다.",
    "concepts": [
      "Foreign Key",
      "@ManyToOne",
      "연관관계의 주인"
    ],
    "task": [
      "TodoStatus와 TodoEntity를 작성합니다.",
      "Study 참조와 JoinColumn을 연결합니다."
    ],
    "check": [
      "Todo가 연관관계의 주인인 이유를 설명합니다.",
      "LAZY 로딩을 선택한 이유를 기록합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/domain/todo/entity/TodoEntity.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-08-test",
      "display": "./gradlew test --tests '*TodoRelationshipTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*TodoRelationshipTest"
      ]
    },
    "command": {
      "commandId": "practice-08-test",
      "display": "./gradlew test --tests '*TodoRelationshipTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*TodoRelationshipTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 9,
    "unitId": "spring-practice-09",
    "pageId": "spring-chapter-03",
    "sectionHeading": "Todo 생성",
    "chapter": "Chapter 03",
    "title": "Todo 생성과 조회",
    "heading": "Study 아래 Todo 생성과 조회를 구현하세요",
    "objective": "중첩 리소스 경로와 Repository Query Method를 연결합니다.",
    "concepts": [
      "중첩 리소스",
      "Query Method",
      "DTO"
    ],
    "task": [
      "Todo 생성 요청을 작성합니다.",
      "목록과 상세 조회를 구현합니다."
    ],
    "check": [
      "Study 조건이 쿼리에 포함되는지 확인합니다.",
      "다른 Study의 Todo를 조회하지 못하게 합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/domain/todo/controller/TodoController.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-09-test",
      "display": "./gradlew test --tests '*TodoQueryControllerTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*TodoQueryControllerTest"
      ]
    },
    "command": {
      "commandId": "practice-09-test",
      "display": "./gradlew test --tests '*TodoQueryControllerTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*TodoQueryControllerTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 10,
    "unitId": "spring-practice-10",
    "pageId": "spring-chapter-03",
    "sectionHeading": "Todo 수정·상태 변경·삭제",
    "chapter": "Chapter 03",
    "title": "Todo 변경과 삭제",
    "heading": "Todo 내용과 상태를 변경하고 삭제하세요",
    "objective": "반복 조회 로직을 정리하고 Todo 변경 API를 완성합니다.",
    "concepts": [
      "상태 변경",
      "공통 조회",
      "리소스 경계"
    ],
    "task": [
      "내용 수정과 상태 변경을 분리합니다.",
      "삭제와 잘못된 Study 접근을 검증합니다."
    ],
    "check": [
      "반복 조회를 한 곳에 둔 이유를 설명합니다.",
      "상태 변경 계약을 확인합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/domain/todo/service/TodoService.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-10-test",
      "display": "./gradlew test --tests '*TodoMutationControllerTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*TodoMutationControllerTest"
      ]
    },
    "command": {
      "commandId": "practice-10-test",
      "display": "./gradlew test --tests '*TodoMutationControllerTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*TodoMutationControllerTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 11,
    "unitId": "spring-practice-11",
    "pageId": "spring-chapter-04",
    "sectionHeading": "오류를 Java 타입으로 표현하기",
    "chapter": "Chapter 04",
    "title": "상태 코드와 도메인 예외",
    "heading": "오류를 명시적인 Java 타입으로 표현하세요",
    "objective": "도메인 오류와 HTTP 상태 정보를 하나의 계약으로 만듭니다.",
    "concepts": [
      "enum",
      "RuntimeException",
      "상태 계약"
    ],
    "task": [
      "StudyStatusCode를 작성합니다.",
      "ApplicationException과 도메인 예외를 연결합니다."
    ],
    "check": [
      "문자열 오류보다 타입이 나은 이유를 설명합니다.",
      "예외가 가진 상태 정보를 확인합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/global/exception/ApplicationException.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-11-test",
      "display": "./gradlew test --tests '*DomainExceptionTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*DomainExceptionTest"
      ]
    },
    "command": {
      "commandId": "practice-11-test",
      "display": "./gradlew test --tests '*DomainExceptionTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*DomainExceptionTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 12,
    "unitId": "spring-practice-12",
    "pageId": "spring-chapter-04",
    "sectionHeading": "전역 예외 처리",
    "chapter": "Chapter 04",
    "title": "전역 예외와 Validation 처리",
    "heading": "예외를 일관된 오류 응답으로 변환하세요",
    "objective": "Controller 밖의 공통 Handler에서 도메인·Validation 오류를 처리합니다.",
    "concepts": [
      "@RestControllerAdvice",
      "@ExceptionHandler",
      "필드 오류"
    ],
    "task": [
      "ApplicationException Handler를 작성합니다.",
      "Validation 필드 오류를 수집합니다."
    ],
    "check": [
      "Controller마다 try-catch가 필요 없는 이유를 설명합니다.",
      "오류 Body를 확인합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/global/exception/GlobalExceptionHandler.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-12-test",
      "display": "./gradlew test --tests '*GlobalExceptionHandlerTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*GlobalExceptionHandlerTest"
      ]
    },
    "command": {
      "commandId": "practice-12-test",
      "display": "./gradlew test --tests '*GlobalExceptionHandlerTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*GlobalExceptionHandlerTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 13,
    "unitId": "spring-practice-13",
    "pageId": "spring-chapter-04",
    "sectionHeading": "공통 성공 응답",
    "chapter": "Chapter 04",
    "title": "공통 성공 응답",
    "heading": "성공 응답 계약을 일관되게 적용하세요",
    "objective": "ApiResponse<T>를 만들고 Controller 응답을 같은 형태로 맞춥니다.",
    "concepts": [
      "제네릭",
      "Factory Method",
      "HTTP 상태"
    ],
    "task": [
      "ApiResponse<T>를 작성합니다.",
      "조회·생성·삭제 응답 계약을 적용합니다."
    ],
    "check": [
      "공통 응답이 필요한 범위를 설명합니다.",
      "HTTP 상태와 Body status를 비교합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/global/response/ApiResponse.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-13-test",
      "display": "./gradlew test --tests '*ApiResponseContractTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*ApiResponseContractTest"
      ]
    },
    "command": {
      "commandId": "practice-13-test",
      "display": "./gradlew test --tests '*ApiResponseContractTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*ApiResponseContractTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 14,
    "unitId": "spring-practice-14",
    "pageId": "spring-chapter-05",
    "sectionHeading": "회원가입 구현",
    "chapter": "Chapter 05",
    "title": "사용자와 회원가입",
    "heading": "비밀번호를 해시해 사용자를 저장하세요",
    "objective": "User 모델과 BCrypt 기반 회원가입 흐름을 구현합니다.",
    "concepts": [
      "BCrypt",
      "PasswordEncoder",
      "Unique 제약"
    ],
    "task": [
      "UserEntity와 Repository를 작성합니다.",
      "Signup 요청과 응답을 연결합니다."
    ],
    "check": [
      "평문 비밀번호가 저장되지 않는지 확인합니다.",
      "중복 이메일을 처리합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/domain/user/service/UserService.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-14-test",
      "display": "./gradlew test --tests '*SignupControllerTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*SignupControllerTest"
      ]
    },
    "command": {
      "commandId": "practice-14-test",
      "display": "./gradlew test --tests '*SignupControllerTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*SignupControllerTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 15,
    "unitId": "spring-practice-15",
    "pageId": "spring-chapter-05",
    "sectionHeading": "로그인 구현",
    "chapter": "Chapter 05",
    "title": "로그인 검증",
    "heading": "이메일과 비밀번호를 검증하세요",
    "objective": "사용자 조회와 비밀번호 비교를 인증 흐름으로 분리합니다.",
    "concepts": [
      "인증 검증",
      "matches",
      "동일 오류 응답"
    ],
    "task": [
      "LoginRequest를 작성합니다.",
      "AuthService와 AuthController를 연결합니다."
    ],
    "check": [
      "비밀번호를 복호화하지 않는 이유를 설명합니다.",
      "계정 존재 여부가 노출되지 않는지 확인합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/domain/auth/service/AuthService.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-15-test",
      "display": "./gradlew test --tests '*AuthControllerTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*AuthControllerTest"
      ]
    },
    "command": {
      "commandId": "practice-15-test",
      "display": "./gradlew test --tests '*AuthControllerTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*AuthControllerTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 16,
    "unitId": "spring-practice-16",
    "pageId": "spring-chapter-06",
    "sectionHeading": "JWT 구조와 Token 생성",
    "chapter": "Chapter 06",
    "title": "JWT 발급·파싱·검증",
    "heading": "로그인 성공 시 JWT를 발급하세요",
    "objective": "JWT 설정, 생성, Claim 파싱과 검증을 하나의 Provider에 모읍니다.",
    "concepts": [
      "JWT",
      "Claim",
      "서명과 만료"
    ],
    "task": [
      "JwtProvider를 작성합니다.",
      "로그인 응답에 Access Token을 포함합니다."
    ],
    "check": [
      "Payload에 비밀번호를 넣지 않는 이유를 설명합니다.",
      "만료와 서명 실패를 구분합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/global/security/JwtProvider.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-16-test",
      "display": "./gradlew test --tests '*JwtProviderTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*JwtProviderTest"
      ]
    },
    "command": {
      "commandId": "practice-16-test",
      "display": "./gradlew test --tests '*JwtProviderTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*JwtProviderTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 17,
    "unitId": "spring-practice-17",
    "pageId": "spring-chapter-06",
    "sectionHeading": "Filter에서 인증 처리하기",
    "chapter": "Chapter 06",
    "title": "인증 Filter와 Security Chain",
    "heading": "Bearer Token으로 인증 정보를 구성하세요",
    "objective": "JWT Filter가 Controller 전에 사용자를 인증하도록 연결합니다.",
    "concepts": [
      "OncePerRequestFilter",
      "SecurityContext",
      "STATELESS"
    ],
    "task": [
      "JwtAuthenticationFilter를 작성합니다.",
      "SecurityFilterChain에 공개·보호 경로를 설정합니다."
    ],
    "check": [
      "filterChain.doFilter 호출 이유를 설명합니다.",
      "세션을 사용하지 않는 설정을 확인합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/global/security/JwtAuthenticationFilter.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-17-test",
      "display": "./gradlew test --tests '*SecurityAuthenticationFlowTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*SecurityAuthenticationFlowTest"
      ]
    },
    "command": {
      "commandId": "practice-17-test",
      "display": "./gradlew test --tests '*SecurityAuthenticationFlowTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*SecurityAuthenticationFlowTest"
      ]
    },
    "status": "upcoming"
  },
  {
    "id": 18,
    "unitId": "spring-practice-18",
    "pageId": "spring-chapter-06",
    "sectionHeading": "현재 사용자 사용하기",
    "chapter": "Chapter 06",
    "title": "현재 사용자와 소유자 인가",
    "heading": "인증 사용자와 리소스 작성자를 비교하세요",
    "objective": "현재 사용자 주입과 소유자 검증으로 401과 403을 구분합니다.",
    "concepts": [
      "@AuthenticationPrincipal",
      "작성자 검증",
      "401과 403"
    ],
    "task": [
      "Study와 Todo에 작성자를 연결합니다.",
      "수정·삭제 전에 소유자를 검증합니다."
    ],
    "check": [
      "인증과 인가의 차이를 설명합니다.",
      "다른 사용자의 리소스가 403인지 확인합니다."
    ],
    "file": "src/main/java/com/ducami/studymate/domain/study/service/StudyService.java",
    "verification": {
      "kind": "command",
      "commandId": "practice-18-test",
      "display": "./gradlew test --tests '*AuthorizationFlowTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*AuthorizationFlowTest"
      ]
    },
    "command": {
      "commandId": "practice-18-test",
      "display": "./gradlew test --tests '*AuthorizationFlowTest'",
      "executable": "./gradlew",
      "args": [
        "test",
        "--tests",
        "*AuthorizationFlowTest"
      ]
    },
    "status": "upcoming"
  }
];
