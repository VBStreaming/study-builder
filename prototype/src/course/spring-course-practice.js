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
    "deliverable": "실행 가능한 Spring Boot 시작 프로젝트",
    "requirements": [
      "StudymateApplication은 com.ducami.studymate 패키지에서 @SpringBootApplication과 main 메서드를 가집니다.",
      "build.gradle은 Java 21, Spring Web, Validation, Spring Data JPA와 테스트 의존성을 선언합니다.",
      "gradlew와 gradle/wrapper 파일을 사용해 로컬 Gradle 설치 없이 같은 버전으로 실행합니다."
    ],
    "acceptance": [
      "애플리케이션 Context가 오류 없이 생성됩니다.",
      "StudymateApplicationTests가 성공하고 BUILD SUCCESSFUL로 종료됩니다."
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
    "deliverable": "Gradle 빌드 구조 확인 기록",
    "requirements": [
      "./gradlew --version으로 Wrapper의 Gradle·JVM 버전을 확인합니다.",
      "./gradlew tasks 결과에서 build, test, bootRun 작업의 역할을 구분합니다.",
      "implementation, runtimeOnly, testImplementation 의존성 범위를 build.gradle에서 찾아 기록합니다."
    ],
    "acceptance": [
      "명령은 시스템 gradle이 아니라 프로젝트 Wrapper로 실행됩니다.",
      "확인한 Task와 의존성 범위가 실습 노트에 남습니다."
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
    "deliverable": "tb_studies Entity와 JPA Repository",
    "requirements": [
      "StudyEntity를 @Entity와 @Table(name = \"tb_studies\")로 매핑합니다.",
      "id는 Long·IDENTITY PK, title은 nullable=false String, content는 TEXT String으로 선언합니다.",
      "StudyRepository는 JpaRepository<StudyEntity, Long>을 상속하고 구현 클래스를 직접 만들지 않습니다."
    ],
    "acceptance": [
      "JPA가 tb_studies 테이블 매핑을 생성하고 Entity를 저장한 뒤 같은 ID로 조회합니다.",
      "저장한 title과 content가 조회 결과와 일치합니다."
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
    "deliverable": "Study 목록·상세 조회 API",
    "requirements": [
      "GET /api/v1/studies는 id와 title을 가진 StudySummaryResponse 목록을 반환합니다.",
      "GET /api/v1/studies/{id}는 id, title, content를 가진 StudyResponse를 반환합니다.",
      "StudyService는 findAll과 findById를 제공하고, 존재하지 않는 ID는 명시적인 예외로 처리합니다."
    ],
    "acceptance": [
      "Controller가 Entity를 직접 JSON으로 반환하지 않습니다.",
      "목록·상세 요청이 각각 올바른 DTO와 HTTP 200을 반환합니다."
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
    "deliverable": "POST /api/v1/studies 생성 API",
    "requirements": [
      "CreateStudyRequest는 title:String에 @NotBlank를 적용하고 content:String을 선택 입력으로 받습니다.",
      "Controller는 @RequestBody @Valid로 요청을 받고 StudyService.save에 전달합니다.",
      "Service는 새 StudyEntity를 저장하고 생성된 Long ID를 응답 DTO에 담습니다."
    ],
    "acceptance": [
      "유효한 요청은 HTTP 201과 생성 ID를 반환합니다.",
      "공백 title 요청은 HTTP 400이며 Repository 저장이 발생하지 않습니다."
    ],
    "file": "src/main/java/com/ducami/studymate/domain/study/dto/request/CreateStudyRequest.java",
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
    "deliverable": "PUT /api/v1/studies/{id} 수정 API",
    "requirements": [
      "UpdateStudyRequest는 title과 content를 선택 입력으로 받고 title이 전달되면 공백을 거부합니다.",
      "StudyService.update는 @Transactional 안에서 대상 Entity를 조회하고 Entity.update를 호출합니다.",
      "Entity.update는 null이 아닌 필드만 변경해 부분 변경 규칙을 명확히 합니다."
    ],
    "acceptance": [
      "수정 요청 뒤 title·content 변경값이 다시 조회됩니다.",
      "Repository.save를 다시 호출하지 않아도 Dirty Checking으로 UPDATE가 반영됩니다."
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
    "deliverable": "DELETE /api/v1/studies/{id} 삭제 API",
    "requirements": [
      "StudyService.delete는 @Transactional 안에서 ID로 Entity를 먼저 조회합니다.",
      "존재하는 Entity만 studyRepository.delete에 전달합니다.",
      "없는 ID는 StudyNotFoundException으로 공통 오류 처리 흐름에 전달합니다."
    ],
    "acceptance": [
      "존재하는 ID 삭제는 성공 응답을 반환하고 이후 조회되지 않습니다.",
      "없는 ID 삭제는 성공으로 위장하지 않고 정의된 오류 상태를 반환합니다."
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
    "deliverable": "tb_todos Entity와 Study N:1 연관관계",
    "requirements": [
      "TodoEntity를 @Table(name = \"tb_todos\")로 매핑하고 id는 Long·IDENTITY PK로 둡니다.",
      "study_id는 nullable=false FK이며 StudyEntity와 @ManyToOne(fetch = LAZY)로 연결합니다.",
      "content는 TEXT·nullable=false, status는 VARCHAR(20)·EnumType.STRING이며 기본값은 PENDING입니다."
    ],
    "acceptance": [
      "Todo 저장 시 study_id가 연결되고 조회한 Todo의 Study ID가 일치합니다.",
      "Enum ordinal이 아니라 PENDING 문자열이 저장됩니다."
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
    "deliverable": "Study 하위 Todo 생성·조회 API",
    "requirements": [
      "POST /api/v1/studies/{studyId}/todos는 @NotBlank content 요청을 받아 Todo ID를 생성합니다.",
      "GET /api/v1/studies/{studyId}/todos와 /{todoId}는 id, studyId, content, status를 반환합니다.",
      "Repository는 findAllByStudyIdOrderByIdAsc와 findByIdAndStudyId를 사용해 Study 경계를 쿼리에 포함합니다."
    ],
    "acceptance": [
      "목록은 ID 오름차순이며 지정한 Study의 Todo만 반환합니다.",
      "다른 Study ID로 같은 todoId를 조회하면 찾을 수 없음으로 처리합니다."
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
    "deliverable": "Todo 내용·상태 변경과 삭제 API",
    "requirements": [
      "PUT /api/v1/studies/{studyId}/todos/{todoId}는 @NotBlank content로 내용을 변경합니다.",
      "PATCH .../{todoId}/status는 @NotNull TodoStatus를 받아 상태만 변경합니다.",
      "DELETE .../{todoId}는 findByIdAndStudyId 공통 조회 후 Entity를 삭제합니다."
    ],
    "acceptance": [
      "내용 변경과 상태 변경이 서로의 필드를 덮어쓰지 않습니다.",
      "잘못된 studyId·todoId 조합은 변경이나 삭제 없이 오류를 반환합니다."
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
    "deliverable": "상태 코드와 ApplicationException 계층",
    "requirements": [
      "StatusCode 계약은 HTTP 상태, 애플리케이션 코드와 사용자 메시지를 제공합니다.",
      "StudyStatusCode는 STUDY_NOT_FOUND 등 Study 도메인 오류를 enum 상수로 정의합니다.",
      "ApplicationException은 StatusCode를 보관하고 StudyNotFoundException 같은 구체 예외가 이를 상속합니다."
    ],
    "acceptance": [
      "도메인 예외에서 정의한 상태 코드와 메시지를 읽을 수 있습니다.",
      "Controller나 Service에 동일한 오류 문자열을 반복하지 않습니다."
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
    "deliverable": "일관된 전역 오류 응답 처리",
    "requirements": [
      "GlobalExceptionHandler는 @RestControllerAdvice로 선언하고 ApplicationException을 상태 코드에 맞게 변환합니다.",
      "MethodArgumentNotValidException의 FieldError를 field와 message 구조로 수집합니다.",
      "예상하지 못한 예외는 내부 stack trace 없이 안전한 500 응답으로 변환합니다."
    ],
    "acceptance": [
      "도메인 오류와 Validation 오류가 같은 ErrorResponse 뼈대를 사용합니다.",
      "Controller에는 오류 변환용 try-catch가 없습니다."
    ],
    "file": "src/main/java/com/ducami/studymate/global/exception/handler/GlobalExceptionHandler.java",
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
    "deliverable": "ApiResponse<T> 성공 응답 계약",
    "requirements": [
      "ApiResponse<T>는 status, message, data를 가지며 data가 없는 응답도 표현합니다.",
      "ok와 created Factory Method는 ResponseEntity의 HTTP 상태와 Body status를 동일하게 맞춥니다.",
      "조회·생성·수정·삭제 Controller가 공통 Factory Method를 사용합니다."
    ],
    "acceptance": [
      "목록 조회는 200, 생성은 201이며 Body status가 각각 일치합니다.",
      "응답에 사용자 파일·Secret·내부 예외 정보가 추가되지 않습니다."
    ],
    "file": "src/main/java/com/ducami/studymate/global/data/ApiResponse.java",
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
    "deliverable": "tb_users 모델과 POST /api/v1/users/signup",
    "requirements": [
      "tb_users는 id:Long PK, name:VARCHAR(50), email:VARCHAR(100) UNIQUE, password:VARCHAR, role:VARCHAR(20)을 가집니다.",
      "SignupRequest는 name @NotBlank, email @NotBlank·@Email, password @NotBlank·@Size(min=8)를 적용합니다.",
      "UserService는 이메일 중복을 검사하고 BCrypt PasswordEncoder 결과만 저장하며 role은 USER로 시작합니다."
    ],
    "acceptance": [
      "유효한 회원가입은 HTTP 201과 id, name, email, role을 반환합니다.",
      "DB password는 요청 평문과 다르고 중복 이메일은 별도 오류로 거부됩니다."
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
    "deliverable": "POST /api/v1/auth/login 인증 API",
    "requirements": [
      "LoginRequest는 @Email 이메일과 @NotBlank 비밀번호를 받습니다.",
      "AuthService는 findByEmail 후 PasswordEncoder.matches로 해시를 비교합니다.",
      "없는 이메일과 잘못된 비밀번호는 모두 InvalidCredentialsException으로 처리해 계정 존재 여부를 숨깁니다."
    ],
    "acceptance": [
      "올바른 자격 증명만 성공 응답으로 이어집니다.",
      "잘못된 이메일과 비밀번호가 외부에는 같은 오류 계약으로 보입니다."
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
    "deliverable": "서명된 JWT Access Token 발급·검증",
    "requirements": [
      "JwtProperties는 Secret과 만료 시간을 설정에서 주입받고 소스에 실제 Secret을 하드코딩하지 않습니다.",
      "JwtProvider는 userId·role Claim과 만료 시간을 넣어 서명된 Access Token을 생성합니다.",
      "토큰 파싱은 서명·형식·만료를 검증하고 실패를 InvalidTokenException 또는 ExpiredTokenException으로 구분합니다."
    ],
    "acceptance": [
      "로그인 성공 응답의 accessToken에서 원래 userId와 role을 읽습니다.",
      "변조·만료 토큰은 인증 객체를 만들지 못하며 비밀번호 Claim은 존재하지 않습니다."
    ],
    "file": "src/main/java/com/ducami/studymate/global/security/jwt/JwtProvider.java",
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
    "deliverable": "Bearer JWT Filter와 SecurityFilterChain",
    "requirements": [
      "JwtAuthenticationFilter는 Authorization: Bearer 헤더가 있을 때만 토큰을 검증하고 UserPrincipal 인증을 구성합니다.",
      "인증 객체를 SecurityContext에 저장한 뒤 성공·헤더 없음 모두 filterChain.doFilter를 정확히 한 번 호출합니다.",
      "SecurityConfig는 /api/v1/users/signup과 /api/v1/auth/login을 공개하고 나머지를 인증 대상으로 두며 STATELESS를 사용합니다."
    ],
    "acceptance": [
      "유효한 토큰은 보호 API에 접근하고 토큰 없음·변조 토큰은 401을 반환합니다.",
      "요청 사이에 서버 세션 인증 상태가 남지 않습니다."
    ],
    "file": "src/main/java/com/ducami/studymate/global/security/jwt/filter/JwtAuthenticationFilter.java",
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
    "deliverable": "현재 사용자 주입과 Study·Todo 소유자 인가",
    "requirements": [
      "StudyEntity.owner는 tb_users owner_id FK, TodoEntity.author는 author_id FK로 각각 LAZY 연결합니다.",
      "Controller는 @AuthenticationPrincipal UserPrincipal의 userId를 생성·수정·삭제 Service에 전달합니다.",
      "Service는 변경·삭제 전에 validateOwner 또는 validateAuthor를 실행하고 불일치는 Forbidden 예외로 거부합니다."
    ],
    "acceptance": [
      "본인 리소스 생성·수정·삭제는 성공하고 다른 사용자 리소스 변경은 HTTP 403입니다.",
      "인증되지 않은 요청 401과 인증됐지만 권한 없는 요청 403이 구분됩니다."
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
