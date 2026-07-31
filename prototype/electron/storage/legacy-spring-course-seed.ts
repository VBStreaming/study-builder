import type { WikiDocument } from "./app-schema.js";

export const LEGACY_SPRING_COURSE_WIKI_DOCUMENTS = [
  {
    "id": "spring-chapter-00",
    "bookId": "spring",
    "title": "Chapter 00. Spring Boot 프로젝트 생성",
    "blocks": [
      {
        "id": "spring-chapter-00-block-001",
        "kind": "paragraph",
        "content": "이번 Chapter에서는 기능을 만들기 전에 Spring Boot 애플리케이션이 어떤 구조로 시작되는지 확인합니다. 애너테이션을 먼저 외우기보다 Java 객체, Spring Container, Gradle, HTTP와 JPA가 이후 코드에서 어떤 역할을 맡는지 연결하는 것이 목적입니다."
      },
      {
        "id": "spring-chapter-00-block-002",
        "kind": "heading",
        "content": "학습 목표"
      },
      {
        "id": "spring-chapter-00-block-003",
        "kind": "paragraph",
        "content": "이 Chapter를 마치면 다음 내용을 설명할 수 있어야 합니다."
      },
      {
        "id": "spring-chapter-00-block-004",
        "kind": "paragraph",
        "content": "- Spring Framework와 Spring Boot의 관계\n- 일반 Java 객체와 Spring Bean의 차이\n- IoC와 DI가 Controller와 Service를 연결하는 방식\n- Gradle Wrapper가 필요한 이유\n- HTTP 요청, JSON, Entity와 DB가 이어지는 기본 흐름"
      },
      {
        "id": "spring-chapter-00-block-005",
        "kind": "heading",
        "content": "00-1. StudyMate에서 만들 서비스"
      },
      {
        "id": "spring-chapter-00-block-006",
        "kind": "paragraph",
        "content": "StudyMate는 사용자가 스터디를 만들고, 스터디마다 해야 할 일을 관리하는 REST API입니다. 과정은 다음 순서로 진행합니다."
      },
      {
        "id": "spring-chapter-00-block-007",
        "kind": "paragraph",
        "content": "| Chapter | 구현할 내용 |\n| --- | --- |\n| 00 | 프로젝트 시작 구조와 기초 개념 |\n| 01 | Study 목록·상세 조회 |\n| 02 | Study 생성·수정·삭제 |\n| 03 | Study별 Todo와 연관관계 |\n| 04 | 공통 응답과 전역 예외 처리 |\n| 05 | 회원가입과 로그인 검증 |\n| 06 | JWT 인증과 작성자 인가 |"
      },
      {
        "id": "spring-chapter-00-block-008",
        "kind": "paragraph",
        "content": "최종 목표는 코드를 통째로 외우는 것이 아닙니다. 하나의 요청이 어느 객체를 거쳐 처리되며, 각 객체가 어떤 책임을 맡는지 설명할 수 있어야 합니다."
      },
      {
        "id": "spring-chapter-00-block-009",
        "kind": "heading",
        "content": "00-2. Framework가 필요한 이유"
      },
      {
        "id": "spring-chapter-00-block-010",
        "kind": "paragraph",
        "content": "Java만으로도 HTTP 서버를 만들 수 있습니다. 하지만 실제 백엔드 애플리케이션에서는 요청 경로 연결, 객체 생성, DB 연결, 트랜잭션, 설정, 예외 응답과 테스트 환경을 반복해서 구성해야 합니다."
      },
      {
        "id": "spring-chapter-00-block-011",
        "kind": "paragraph",
        "content": "Framework는 이러한 공통 기반을 제공하고 개발자가 서비스의 핵심 기능에 집중할 수 있게 합니다. Spring Framework는 Java 애플리케이션에서 객체 생성과 연결, 웹 요청 처리, 트랜잭션과 데이터 접근 같은 기능을 제공합니다."
      },
      {
        "id": "spring-chapter-00-block-012",
        "kind": "paragraph",
        "content": "Library와 Framework의 차이는 실행 흐름을 누가 주도하는지에서 드러납니다. Library는 개발자 코드가 필요한 함수를 직접 호출합니다. Spring 애플리케이션에서는 Spring이 애플리케이션을 시작하고 요청에 맞는 Controller를 찾아 개발자 코드를 호출합니다."
      },
      {
        "id": "spring-chapter-00-block-013",
        "kind": "code",
        "content": "[text]\n클라이언트 요청\n→ 내장 Tomcat\n→ Spring MVC\n→ Controller\n→ Service\n→ Repository\n→ Database"
      },
      {
        "id": "spring-chapter-00-block-014",
        "kind": "paragraph",
        "content": "이처럼 Framework가 정한 실행 흐름 안에서 개발자 코드가 호출되는 구조를 제어의 역전이라고 설명할 수 있습니다."
      },
      {
        "id": "spring-chapter-00-block-015",
        "kind": "heading",
        "content": "00-3. Spring Container와 Bean"
      },
      {
        "id": "spring-chapter-00-block-016",
        "kind": "paragraph",
        "content": "Spring Boot 애플리케이션이 시작되면 `ApplicationContext`가 만들어집니다. 이 Container는 다음 작업을 수행합니다."
      },
      {
        "id": "spring-chapter-00-block-017",
        "kind": "paragraph",
        "content": "- 어떤 클래스를 Spring Bean으로 만들지 찾습니다.\n- Bean 객체를 생성합니다.\n- 필요한 Bean 사이의 의존성을 연결합니다.\n- 설정값을 적용합니다.\n- 애플리케이션 종료까지 Bean의 생명주기를 관리합니다."
      },
      {
        "id": "spring-chapter-00-block-018",
        "kind": "paragraph",
        "content": "모든 Java 객체가 Bean은 아닙니다. Spring Container가 생성하고 관리하는 객체만 Bean입니다."
      },
      {
        "id": "spring-chapter-00-block-019",
        "kind": "paragraph",
        "content": "| 구분 | 생성과 관리 주체 |\n| --- | --- |\n| 일반 객체 | 개발자가 `new`로 생성하고 직접 관리 |\n| Spring Bean | Spring Container가 생성하고 연결하며 관리 |"
      },
      {
        "id": "spring-chapter-00-block-020",
        "kind": "paragraph",
        "content": "Controller가 Service를 직접 만들면 Controller가 객체 생성 방식까지 알아야 합니다."
      },
      {
        "id": "spring-chapter-00-block-021",
        "kind": "code",
        "content": "[java]\npublic class StudyController {\n    private final StudyService studyService = new StudyService();\n}"
      },
      {
        "id": "spring-chapter-00-block-022",
        "kind": "paragraph",
        "content": "생성자 주입을 사용하면 Controller는 필요한 객체의 타입만 선언하고 실제 객체는 외부에서 전달받습니다."
      },
      {
        "id": "spring-chapter-00-block-023",
        "kind": "code",
        "content": "[java]\n@RestController\npublic class StudyController {\n\n    private final StudyService studyService;\n\n    public StudyController(StudyService studyService) {\n        this.studyService = studyService;\n    }\n}"
      },
      {
        "id": "spring-chapter-00-block-024",
        "kind": "paragraph",
        "content": "IoC는 객체 생성과 연결의 제어를 Container가 맡는 원칙입니다. DI는 객체가 필요한 의존성을 직접 만들지 않고 외부에서 전달받는 방식이며, IoC를 구현하는 대표적인 방법입니다."
      },
      {
        "id": "spring-chapter-00-block-025",
        "kind": "heading",
        "content": "00-4. Spring Boot가 추가하는 것"
      },
      {
        "id": "spring-chapter-00-block-026",
        "kind": "paragraph",
        "content": "Spring Boot는 Spring Framework를 없애거나 대체하지 않습니다. Spring을 더 빠르게 구성하고 실행할 수 있도록 다음 기능을 제공합니다."
      },
      {
        "id": "spring-chapter-00-block-027",
        "kind": "heading",
        "content": "Starter"
      },
      {
        "id": "spring-chapter-00-block-028",
        "kind": "paragraph",
        "content": "관련 라이브러리를 묶어 제공합니다."
      },
      {
        "id": "spring-chapter-00-block-029",
        "kind": "code",
        "content": "[groovy]\nimplementation 'org.springframework.boot:spring-boot-starter-web'"
      },
      {
        "id": "spring-chapter-00-block-030",
        "kind": "paragraph",
        "content": "위 Starter에는 Spring MVC, JSON 변환과 내장 웹 서버에 필요한 의존성이 함께 연결됩니다."
      },
      {
        "id": "spring-chapter-00-block-031",
        "kind": "heading",
        "content": "Auto-configuration"
      },
      {
        "id": "spring-chapter-00-block-032",
        "kind": "paragraph",
        "content": "Classpath에 있는 라이브러리와 작성한 설정을 바탕으로 필요한 기본 구성을 준비합니다. Spring Web이 있으면 MVC와 내장 서버 구성을 준비하고, H2와 JPA가 있으면 내장 DB 연결에 필요한 기본 구성을 적용할 수 있습니다."
      },
      {
        "id": "spring-chapter-00-block-033",
        "kind": "heading",
        "content": "Embedded Server"
      },
      {
        "id": "spring-chapter-00-block-034",
        "kind": "paragraph",
        "content": "별도의 Tomcat 서버에 애플리케이션을 복사하지 않아도 됩니다. Spring Boot 애플리케이션과 함께 내장 서버를 실행합니다."
      },
      {
        "id": "spring-chapter-00-block-035",
        "kind": "code",
        "content": "[bash]\n./gradlew bootRun"
      },
      {
        "id": "spring-chapter-00-block-036",
        "kind": "heading",
        "content": "Externalized Configuration"
      },
      {
        "id": "spring-chapter-00-block-037",
        "kind": "paragraph",
        "content": "`application.yaml`, 환경변수와 실행 인자를 사용해 환경별 설정을 분리할 수 있습니다."
      },
      {
        "id": "spring-chapter-00-block-038",
        "kind": "code",
        "content": "[yaml]\nspring:\n  application:\n    name: studymate"
      },
      {
        "id": "spring-chapter-00-block-039",
        "kind": "heading",
        "content": "00-5. 시작 클래스 읽기"
      },
      {
        "id": "spring-chapter-00-block-040",
        "kind": "paragraph",
        "content": "시작 템플릿의 메인 클래스는 다음과 같습니다."
      },
      {
        "id": "spring-chapter-00-block-041",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate;\n\nimport org.springframework.boot.SpringApplication;\nimport org.springframework.boot.autoconfigure.SpringBootApplication;\n\n@SpringBootApplication\npublic class StudymateApplication {\n\n    public static void main(String[] args) {\n        SpringApplication.run(StudymateApplication.class, args);\n    }\n}"
      },
      {
        "id": "spring-chapter-00-block-042",
        "kind": "paragraph",
        "content": "`main()`은 JVM이 실행하는 시작점입니다. `SpringApplication.run()`은 Spring Container를 만들고 자동 구성과 Component Scan을 수행한 뒤 내장 서버를 시작합니다."
      },
      {
        "id": "spring-chapter-00-block-043",
        "kind": "paragraph",
        "content": "`@SpringBootApplication`은 다음 역할을 묶은 편의 애너테이션입니다."
      },
      {
        "id": "spring-chapter-00-block-044",
        "kind": "paragraph",
        "content": "- `@SpringBootConfiguration`: 주요 설정 클래스임을 표시합니다.\n- `@EnableAutoConfiguration`: 의존성과 설정에 따른 자동 구성을 활성화합니다.\n- `@ComponentScan`: 현재 패키지 아래의 Component 계열 클래스를 찾습니다."
      },
      {
        "id": "spring-chapter-00-block-045",
        "kind": "paragraph",
        "content": "따라서 시작 클래스는 보통 프로젝트의 최상위 패키지에 둡니다. 이후 작성할 `com.ducami.studymate.domain.*` 패키지가 Component Scan 범위 안에 들어가기 때문입니다."
      },
      {
        "id": "spring-chapter-00-block-046",
        "kind": "heading",
        "content": "00-6. Gradle과 의존성"
      },
      {
        "id": "spring-chapter-00-block-047",
        "kind": "paragraph",
        "content": "소스 파일을 작성했다고 바로 실행 가능한 프로그램이 되는 것은 아닙니다. Java 컴파일, 외부 Library 다운로드, 테스트와 JAR 생성이 필요합니다. 이러한 전체 과정을 빌드라고 합니다."
      },
      {
        "id": "spring-chapter-00-block-048",
        "kind": "paragraph",
        "content": "Gradle은 Build Tool이며, `build.gradle`에는 Plugin과 의존성, Java 버전과 Task 설정이 선언됩니다."
      },
      {
        "id": "spring-chapter-00-block-049",
        "kind": "code",
        "content": "[groovy]\njava {\n    toolchain {\n        languageVersion = JavaLanguageVersion.of(21)\n    }\n}"
      },
      {
        "id": "spring-chapter-00-block-050",
        "kind": "paragraph",
        "content": "현재 과정은 Java 21을 사용합니다."
      },
      {
        "id": "spring-chapter-00-block-051",
        "kind": "code",
        "content": "[groovy]\ndependencies {\n    implementation 'org.springframework.boot:spring-boot-starter-web'\n    implementation 'org.springframework.boot:spring-boot-starter-data-jpa'\n    implementation 'org.springframework.boot:spring-boot-starter-validation'\n\n    compileOnly 'org.projectlombok:lombok'\n    annotationProcessor 'org.projectlombok:lombok'\n\n    runtimeOnly 'com.h2database:h2'\n    runtimeOnly 'com.mysql:mysql-connector-j'\n}"
      },
      {
        "id": "spring-chapter-00-block-052",
        "kind": "paragraph",
        "content": "의존성 범위는 사용 시점을 표현합니다."
      },
      {
        "id": "spring-chapter-00-block-053",
        "kind": "paragraph",
        "content": "| 범위 | 의미 |\n| --- | --- |\n| `implementation` | 메인 코드의 컴파일과 실행에 필요 |\n| `compileOnly` | 컴파일에는 필요하지만 실행 결과에는 직접 포함하지 않음 |\n| `annotationProcessor` | 컴파일 중 애너테이션을 처리 |\n| `runtimeOnly` | 실행할 때 필요 |\n| `testImplementation` | 테스트 코드 작성과 실행에 필요 |"
      },
      {
        "id": "spring-chapter-00-block-054",
        "kind": "paragraph",
        "content": "프로젝트에서는 시스템에 설치된 Gradle보다 Wrapper를 사용합니다."
      },
      {
        "id": "spring-chapter-00-block-055",
        "kind": "code",
        "content": "[bash]\n./gradlew test"
      },
      {
        "id": "spring-chapter-00-block-056",
        "kind": "paragraph",
        "content": "Wrapper를 사용하면 프로젝트가 지정한 Gradle 버전으로 같은 빌드를 실행할 수 있습니다."
      },
      {
        "id": "spring-chapter-00-block-057",
        "kind": "heading",
        "content": "00-7. HTTP와 JSON의 위치"
      },
      {
        "id": "spring-chapter-00-block-058",
        "kind": "paragraph",
        "content": "클라이언트는 HTTP 요청을 보내고 서버는 HTTP 응답을 반환합니다. 요청을 구분할 때는 메서드와 경로를 함께 봅니다."
      },
      {
        "id": "spring-chapter-00-block-059",
        "kind": "paragraph",
        "content": "| 메서드 | 일반적인 역할 |\n| --- | --- |\n| `GET` | 조회 |\n| `POST` | 생성 |\n| `PUT` | 전체 수정 |\n| `PATCH` | 일부 수정 |\n| `DELETE` | 삭제 |"
      },
      {
        "id": "spring-chapter-00-block-060",
        "kind": "paragraph",
        "content": "예를 들어 다음 두 요청은 경로가 같아도 서로 다른 Endpoint입니다."
      },
      {
        "id": "spring-chapter-00-block-061",
        "kind": "code",
        "content": "[http]\nGET /api/v1/studies\nPOST /api/v1/studies"
      },
      {
        "id": "spring-chapter-00-block-062",
        "kind": "paragraph",
        "content": "생성이나 수정 요청의 Body에는 JSON을 사용할 수 있습니다."
      },
      {
        "id": "spring-chapter-00-block-063",
        "kind": "code",
        "content": "[json]\n{\n  \"title\": \"Spring Boot 스터디\",\n  \"content\": \"매주 월요일에 진행합니다.\"\n}"
      },
      {
        "id": "spring-chapter-00-block-064",
        "kind": "paragraph",
        "content": "Spring MVC는 JSON Body를 Java Request DTO로 역직렬화하고, Controller가 반환한 Response DTO를 JSON으로 직렬화합니다."
      },
      {
        "id": "spring-chapter-00-block-065",
        "kind": "heading",
        "content": "00-8. 관계형 DB, JPA와 Hibernate"
      },
      {
        "id": "spring-chapter-00-block-066",
        "kind": "paragraph",
        "content": "애플리케이션의 Java 객체는 서버가 종료되면 메모리에서 사라질 수 있습니다. Study와 Todo를 다음 실행에서도 유지하려면 Database에 저장해야 합니다."
      },
      {
        "id": "spring-chapter-00-block-067",
        "kind": "paragraph",
        "content": "관계형 DB는 데이터를 테이블의 행과 열로 저장합니다. 각 행을 고유하게 구분하는 값이 Primary Key입니다."
      },
      {
        "id": "spring-chapter-00-block-068",
        "kind": "code",
        "content": "[text]\ntb_studies\n+----+-----------------------+-------------------------+\n| id | title                 | content                 |\n+----+-----------------------+-------------------------+\n|  1 | Spring Boot 스터디    | 매주 월요일 진행       |\n+----+-----------------------+-------------------------+"
      },
      {
        "id": "spring-chapter-00-block-069",
        "kind": "paragraph",
        "content": "Java 객체와 테이블 구조를 연결하는 방식을 ORM이라고 합니다. StudyMate에서는 세 개념을 구분해야 합니다."
      },
      {
        "id": "spring-chapter-00-block-070",
        "kind": "paragraph",
        "content": "| 기술 | 역할 |\n| --- | --- |\n| Jakarta Persistence, JPA | Java ORM의 표준 명세와 API |\n| Hibernate ORM | JPA 규칙을 실제로 실행하는 구현체 |\n| Spring Data JPA | Repository 작성을 편리하게 하는 Spring 프로젝트 |"
      },
      {
        "id": "spring-chapter-00-block-071",
        "kind": "paragraph",
        "content": "흐름은 다음과 같습니다."
      },
      {
        "id": "spring-chapter-00-block-072",
        "kind": "code",
        "content": "[text]\nRepository 메서드 호출\n→ Spring Data JPA가 JPA 작업으로 연결\n→ Hibernate가 SQL 생성\n→ JDBC Driver가 DB와 통신"
      },
      {
        "id": "spring-chapter-00-block-073",
        "kind": "paragraph",
        "content": "JPA를 하나의 Interface라고 표현하는 것은 정확하지 않습니다. JPA는 표준 명세이며 그 안에 `EntityManager` 같은 여러 Interface가 존재합니다."
      },
      {
        "id": "spring-chapter-00-block-074",
        "kind": "heading",
        "content": "00-9. 프로젝트 구조 확인"
      },
      {
        "id": "spring-chapter-00-block-075",
        "kind": "paragraph",
        "content": "시작 템플릿에는 완성된 도메인 코드가 없습니다."
      },
      {
        "id": "spring-chapter-00-block-076",
        "kind": "code",
        "content": "[text]\nstudymate/\n├── build.gradle\n├── settings.gradle\n├── gradlew\n├── gradlew.bat\n├── docs/\n│   └── LEARNING.md\n└── src/\n    ├── main/\n    │   ├── java/com/ducami/studymate/\n    │   │   └── StudymateApplication.java\n    │   └── resources/\n    │       └── application.yaml\n    └── test/\n        └── java/com/ducami/studymate/\n            └── StudymateApplicationTests.java"
      },
      {
        "id": "spring-chapter-00-block-077",
        "kind": "paragraph",
        "content": "Chapter 01부터 필요한 패키지를 직접 만듭니다."
      },
      {
        "id": "spring-chapter-00-block-078",
        "kind": "code",
        "content": "[text]\ncom.ducami.studymate.domain.study\n├── controller\n├── dto\n├── entity\n├── repository\n└── service"
      },
      {
        "id": "spring-chapter-00-block-079",
        "kind": "paragraph",
        "content": "패키지를 나누는 이유는 파일을 보기 좋게 정리하는 데서 끝나지 않습니다. HTTP, 기능 처리, DB 접근, 저장 상태와 API 데이터가 서로 다른 책임을 갖도록 분리하기 위해서입니다."
      },
      {
        "id": "spring-chapter-00-block-080",
        "kind": "heading",
        "content": "직접 확인하기"
      },
      {
        "id": "spring-chapter-00-block-081",
        "kind": "paragraph",
        "content": "먼저 테스트를 실행합니다."
      },
      {
        "id": "spring-chapter-00-block-082",
        "kind": "code",
        "content": "[bash]\n./gradlew test --tests '*StudymateApplicationTests'"
      },
      {
        "id": "spring-chapter-00-block-083",
        "kind": "paragraph",
        "content": "테스트가 성공하면 애플리케이션을 실행합니다."
      },
      {
        "id": "spring-chapter-00-block-084",
        "kind": "code",
        "content": "[bash]\n./gradlew bootRun"
      },
      {
        "id": "spring-chapter-00-block-085",
        "kind": "paragraph",
        "content": "로그에서 Spring Context와 내장 서버가 시작되는지 확인합니다. 아직 Controller를 만들지 않았으므로 `/api/v1/studies`를 호출해도 Study API가 존재하지 않는 것이 정상입니다."
      },
      {
        "id": "spring-chapter-00-block-086",
        "kind": "heading",
        "content": "학습 확인"
      },
      {
        "id": "spring-chapter-00-block-087",
        "kind": "paragraph",
        "content": "- Spring Boot 안에서도 Spring Container와 Spring MVC가 동작한다는 점을 설명할 수 있나요?\n- Bean을 개발자가 직접 `new`로 만들지 않아도 Controller 생성자에 전달되는 이유를 설명할 수 있나요?\n- JPA, Hibernate와 Spring Data JPA의 역할을 각각 한 문장으로 구분할 수 있나요?\n- `./gradlew test`가 어떤 과정을 수행하는지 설명할 수 있나요?"
      },
      {
        "id": "spring-chapter-00-block-088",
        "kind": "heading",
        "content": "다음 Chapter"
      },
      {
        "id": "spring-chapter-00-block-089",
        "kind": "paragraph",
        "content": "다음 Chapter에서는 Study 테이블을 Entity로 표현하고, Repository에서 조회한 값을 DTO로 바꿔 `GET /api/v1/studies`와 상세 조회 API를 구현합니다."
      },
      {
        "id": "spring-chapter-00-block-090",
        "kind": "heading",
        "content": "공식 참고 문서"
      },
      {
        "id": "spring-chapter-00-block-091",
        "kind": "paragraph",
        "content": "- [Spring IoC Container와 Bean](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)\n- [Spring Boot Auto-configuration](https://docs.spring.io/spring-boot/reference/using/auto-configuration.html)\n- [Spring Boot Build Systems](https://docs.spring.io/spring-boot/reference/using/build-systems.html)\n- [Spring Boot 코드 구조](https://docs.spring.io/spring-boot/reference/using/structuring-your-code.html)\n- [Spring MVC Annotated Controllers](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller.html)\n- [Spring Data JPA](https://docs.spring.io/spring-data/jpa/reference/jpa.html)"
      }
    ]
  },
  {
    "id": "spring-chapter-01",
    "bookId": "spring",
    "title": "Chapter 01. Study 조회 API와 요청 흐름",
    "blocks": [
      {
        "id": "spring-chapter-01-block-001",
        "kind": "paragraph",
        "content": "이번 Chapter부터 실제 StudyMate API를 구현합니다. 처음부터 생성·수정·삭제를 모두 만들지 않습니다. DB에 저장된 Study를 조회하면서 하나의 요청이 Spring MVC, Service, Repository와 JPA를 거쳐 응답으로 돌아오는 흐름을 먼저 완성합니다."
      },
      {
        "id": "spring-chapter-01-block-002",
        "kind": "heading",
        "content": "학습 목표"
      },
      {
        "id": "spring-chapter-01-block-003",
        "kind": "paragraph",
        "content": "- `GET /api/v1/studies` 목록 조회를 구현합니다.\n- `GET /api/v1/studies/{id}` 상세 조회를 구현합니다.\n- Entity, Repository, DTO, Service와 Controller의 책임을 구분합니다.\n- Java 객체가 JSON 응답으로 직렬화되는 흐름을 설명합니다."
      },
      {
        "id": "spring-chapter-01-block-004",
        "kind": "heading",
        "content": "01-1. 이번 Chapter의 API"
      },
      {
        "id": "spring-chapter-01-block-005",
        "kind": "paragraph",
        "content": "| 기능 | 메서드 | 경로 | 정상 상태 |\n| --- | --- | --- | --- |\n| Study 목록 조회 | `GET` | `/api/v1/studies` | `200 OK` |\n| Study 상세 조회 | `GET` | `/api/v1/studies/{id}` | `200 OK` |"
      },
      {
        "id": "spring-chapter-01-block-006",
        "kind": "paragraph",
        "content": "목록에서는 ID와 제목을 반환하고, 상세에서는 내용까지 반환합니다. 같은 Entity를 조회하더라도 화면이 필요로 하는 데이터가 다르기 때문에 Response DTO를 분리합니다."
      },
      {
        "id": "spring-chapter-01-block-007",
        "kind": "heading",
        "content": "01-2. 요청이 처리되는 전체 흐름"
      },
      {
        "id": "spring-chapter-01-block-008",
        "kind": "paragraph",
        "content": "클라이언트가 Controller 메서드를 직접 실행하는 것은 아닙니다."
      },
      {
        "id": "spring-chapter-01-block-009",
        "kind": "code",
        "content": "[text]\nGET /api/v1/studies\n→ 내장 Tomcat이 HTTP 요청 수신\n→ DispatcherServlet이 요청 정보 확인\n→ StudyController.findAll() 선택\n→ StudyService.findAll() 호출\n→ StudyRepository.findAll() 호출\n→ Hibernate가 SELECT 실행\n→ StudyEntity 목록 반환\n→ StudySummaryResponse 목록으로 변환\n→ Jackson이 JSON 배열로 직렬화\n→ 200 OK 응답"
      },
      {
        "id": "spring-chapter-01-block-010",
        "kind": "paragraph",
        "content": "`DispatcherServlet`은 Spring MVC의 중앙 진입점입니다. 애플리케이션 시작 시 등록된 요청 매핑을 바탕으로 HTTP 메서드와 경로에 맞는 Controller 메서드를 찾습니다."
      },
      {
        "id": "spring-chapter-01-block-011",
        "kind": "heading",
        "content": "01-3. 데이터 구조 먼저 정하기"
      },
      {
        "id": "spring-chapter-01-block-012",
        "kind": "paragraph",
        "content": "코드를 만들기 전에 저장할 값과 응답할 값을 정합니다."
      },
      {
        "id": "spring-chapter-01-block-013",
        "kind": "paragraph",
        "content": "| id | title | content |\n| ---: | --- | --- |\n| 1 | Spring Boot 스터디 | 매주 월요일 진행 |"
      },
      {
        "id": "spring-chapter-01-block-014",
        "kind": "paragraph",
        "content": "`id`는 Study 한 건을 구분하는 식별자입니다. `title`은 스터디 이름이고 `content`는 상세 설명입니다."
      },
      {
        "id": "spring-chapter-01-block-015",
        "kind": "heading",
        "content": "01-4. StudyEntity 작성"
      },
      {
        "id": "spring-chapter-01-block-016",
        "kind": "paragraph",
        "content": "파일을 만듭니다."
      },
      {
        "id": "spring-chapter-01-block-017",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/study/entity/StudyEntity.java"
      },
      {
        "id": "spring-chapter-01-block-018",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.entity;\n\nimport jakarta.persistence.Column;\nimport jakarta.persistence.Entity;\nimport jakarta.persistence.GeneratedValue;\nimport jakarta.persistence.GenerationType;\nimport jakarta.persistence.Id;\nimport jakarta.persistence.Table;\nimport lombok.AccessLevel;\nimport lombok.Getter;\nimport lombok.NoArgsConstructor;\n\n@Getter\n@Entity\n@Table(name = \"tb_studies\")\n@NoArgsConstructor(access = AccessLevel.PROTECTED)\npublic class StudyEntity {\n\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n\n    @Column(nullable = false, length = 100)\n    private String title;\n\n    @Column(columnDefinition = \"TEXT\")\n    private String content;\n}"
      },
      {
        "id": "spring-chapter-01-block-019",
        "kind": "paragraph",
        "content": "Entity도 Java 객체입니다. 다만 `@Entity`가 붙은 클래스는 JPA가 테이블과 연결하고 영속성 컨텍스트에서 관리합니다."
      },
      {
        "id": "spring-chapter-01-block-020",
        "kind": "paragraph",
        "content": "| Java 필드 | DB 컬럼 |\n| --- | --- |\n| `StudyEntity.id` | `tb_studies.id` |\n| `StudyEntity.title` | `tb_studies.title` |\n| `StudyEntity.content` | `tb_studies.content` |"
      },
      {
        "id": "spring-chapter-01-block-021",
        "kind": "paragraph",
        "content": "`@GeneratedValue(strategy = GenerationType.IDENTITY)`는 새 데이터를 저장할 때 DB의 자동 증가 값을 사용해 ID를 생성하도록 합니다."
      },
      {
        "id": "spring-chapter-01-block-022",
        "kind": "paragraph",
        "content": "JPA 구현체는 DB 조회 결과로 Entity 객체를 만들어야 하므로 기본 생성자가 필요합니다. `protected` 생성자는 JPA에는 객체 생성 경로를 제공하면서, 애플리케이션 코드가 의미 없는 빈 Entity를 쉽게 만들지 못하게 합니다."
      },
      {
        "id": "spring-chapter-01-block-023",
        "kind": "heading",
        "content": "01-5. StudyRepository 작성"
      },
      {
        "id": "spring-chapter-01-block-024",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/study/repository/StudyRepository.java"
      },
      {
        "id": "spring-chapter-01-block-025",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.repository;\n\nimport com.ducami.studymate.domain.study.entity.StudyEntity;\nimport org.springframework.data.jpa.repository.JpaRepository;\n\npublic interface StudyRepository\n        extends JpaRepository<StudyEntity, Long> {\n}"
      },
      {
        "id": "spring-chapter-01-block-026",
        "kind": "paragraph",
        "content": "직접 `findAll()`이나 `findById()`를 구현하지 않았지만 사용할 수 있습니다. 애플리케이션이 시작되면 Spring Data JPA가 Repository Interface를 분석해 Proxy 객체를 만들고 Bean으로 등록하기 때문입니다."
      },
      {
        "id": "spring-chapter-01-block-027",
        "kind": "code",
        "content": "[java]\nstudyRepository.findAll();\nstudyRepository.findById(id);"
      },
      {
        "id": "spring-chapter-01-block-028",
        "kind": "paragraph",
        "content": "`JpaRepository<StudyEntity, Long>`에서 첫 번째 타입은 관리할 Entity이고 두 번째 타입은 Entity ID의 타입입니다."
      },
      {
        "id": "spring-chapter-01-block-029",
        "kind": "paragraph",
        "content": "Repository를 사용한다고 SQL이 사라지는 것은 아닙니다. 개발자는 Repository API를 호출하고, Spring Data JPA와 Hibernate가 실제 JPA 호출과 SQL 실행을 처리합니다."
      },
      {
        "id": "spring-chapter-01-block-030",
        "kind": "heading",
        "content": "01-6. Response DTO 분리"
      },
      {
        "id": "spring-chapter-01-block-031",
        "kind": "paragraph",
        "content": "목록 응답 파일을 만듭니다."
      },
      {
        "id": "spring-chapter-01-block-032",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/study/dto/response/StudySummaryResponse.java"
      },
      {
        "id": "spring-chapter-01-block-033",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.dto.response;\n\nimport com.ducami.studymate.domain.study.entity.StudyEntity;\n\npublic record StudySummaryResponse(\n        Long id,\n        String title\n) {\n    public static StudySummaryResponse from(StudyEntity study) {\n        return new StudySummaryResponse(\n                study.getId(),\n                study.getTitle()\n        );\n    }\n}"
      },
      {
        "id": "spring-chapter-01-block-034",
        "kind": "paragraph",
        "content": "상세 응답도 만듭니다."
      },
      {
        "id": "spring-chapter-01-block-035",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.dto.response;\n\nimport com.ducami.studymate.domain.study.entity.StudyEntity;\n\npublic record StudyResponse(\n        Long id,\n        String title,\n        String content\n) {\n    public static StudyResponse from(StudyEntity study) {\n        return new StudyResponse(\n                study.getId(),\n                study.getTitle(),\n                study.getContent()\n        );\n    }\n}"
      },
      {
        "id": "spring-chapter-01-block-036",
        "kind": "paragraph",
        "content": "Entity는 DB 저장 구조와 JPA가 관리하는 상태를 표현합니다. Response DTO는 외부에 공개할 API 계약을 표현합니다."
      },
      {
        "id": "spring-chapter-01-block-037",
        "kind": "paragraph",
        "content": "Entity를 그대로 반환하면 내부 필드나 연관관계가 의도하지 않게 응답에 포함될 수 있고, DB 구조 변경이 외부 API에 직접 영향을 줄 수 있습니다. 목록처럼 일부 값만 필요한 경우에도 불필요한 데이터가 전달됩니다."
      },
      {
        "id": "spring-chapter-01-block-038",
        "kind": "paragraph",
        "content": "`from()`은 Entity를 Response DTO로 바꾸는 규칙을 DTO 내부에 모읍니다."
      },
      {
        "id": "spring-chapter-01-block-039",
        "kind": "heading",
        "content": "01-7. StudyService 목록 조회"
      },
      {
        "id": "spring-chapter-01-block-040",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/study/service/StudyService.java"
      },
      {
        "id": "spring-chapter-01-block-041",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.service;\n\nimport com.ducami.studymate.domain.study.dto.response.StudyResponse;\nimport com.ducami.studymate.domain.study.dto.response.StudySummaryResponse;\nimport com.ducami.studymate.domain.study.entity.StudyEntity;\nimport com.ducami.studymate.domain.study.repository.StudyRepository;\nimport java.util.ArrayList;\nimport java.util.List;\nimport java.util.Optional;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.stereotype.Service;\nimport org.springframework.transaction.annotation.Transactional;\n\n@Service\n@RequiredArgsConstructor\n@Transactional(readOnly = true)\npublic class StudyService {\n\n    private final StudyRepository studyRepository;\n\n    public List<StudySummaryResponse> findAll() {\n        List<StudyEntity> studies = studyRepository.findAll();\n        List<StudySummaryResponse> responses = new ArrayList<>();\n\n        for (StudyEntity study : studies) {\n            responses.add(StudySummaryResponse.from(study));\n        }\n\n        return responses;\n    }\n\n    public StudyResponse findById(Long id) {\n        Optional<StudyEntity> studyOptional = studyRepository.findById(id);\n\n        if (studyOptional.isEmpty()) {\n            throw new IllegalArgumentException(\n                    \"스터디가 존재하지 않습니다.\"\n            );\n        }\n\n        return StudyResponse.from(studyOptional.get());\n    }\n}"
      },
      {
        "id": "spring-chapter-01-block-042",
        "kind": "paragraph",
        "content": "Service는 기능을 처리하는 순서를 관리합니다. Controller에서 Repository를 바로 호출할 수도 있지만, 기능이 늘어나면 검증, 권한 확인과 여러 DB 작업이 HTTP 코드에 섞입니다. Service를 분리하면 Controller는 HTTP에, Service는 기능 흐름에 집중할 수 있습니다."
      },
      {
        "id": "spring-chapter-01-block-043",
        "kind": "paragraph",
        "content": "`@Transactional(readOnly = true)`는 이 클래스의 기본 작업이 조회임을 표현합니다. Java 객체 변경을 강제로 막는 기능은 아니며, DB Driver와 JPA 구현체에 읽기 전용 작업이라는 힌트를 전달합니다."
      },
      {
        "id": "spring-chapter-01-block-044",
        "kind": "paragraph",
        "content": "변환 과정을 이해한 뒤에는 Stream으로 줄일 수 있습니다."
      },
      {
        "id": "spring-chapter-01-block-045",
        "kind": "code",
        "content": "[java]\nreturn studyRepository.findAll()\n        .stream()\n        .map(StudySummaryResponse::from)\n        .toList();"
      },
      {
        "id": "spring-chapter-01-block-046",
        "kind": "paragraph",
        "content": "처음부터 짧은 코드만 외우기보다 Repository 결과가 DTO 목록으로 바뀌는 과정을 먼저 이해합니다."
      },
      {
        "id": "spring-chapter-01-block-047",
        "kind": "heading",
        "content": "01-8. StudyController 작성"
      },
      {
        "id": "spring-chapter-01-block-048",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/study/controller/StudyController.java"
      },
      {
        "id": "spring-chapter-01-block-049",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.controller;\n\nimport com.ducami.studymate.domain.study.dto.response.StudyResponse;\nimport com.ducami.studymate.domain.study.dto.response.StudySummaryResponse;\nimport com.ducami.studymate.domain.study.service.StudyService;\nimport java.util.List;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.web.bind.annotation.GetMapping;\nimport org.springframework.web.bind.annotation.PathVariable;\nimport org.springframework.web.bind.annotation.RequestMapping;\nimport org.springframework.web.bind.annotation.RestController;\n\n@RestController\n@RequestMapping(\"/api/v1/studies\")\n@RequiredArgsConstructor\npublic class StudyController {\n\n    private final StudyService studyService;\n\n    @GetMapping\n    public ResponseEntity<List<StudySummaryResponse>> findAll() {\n        return ResponseEntity.ok(studyService.findAll());\n    }\n\n    @GetMapping(\"/{id}\")\n    public ResponseEntity<StudyResponse> findById(\n            @PathVariable Long id\n    ) {\n        return ResponseEntity.ok(studyService.findById(id));\n    }\n}"
      },
      {
        "id": "spring-chapter-01-block-050",
        "kind": "paragraph",
        "content": "`@RequestMapping(\"/api/v1/studies\")`는 공통 경로를 선언합니다. 추가 경로가 없는 `@GetMapping`과 합쳐져 목록 Endpoint가 되고, `@GetMapping(\"/{id}\")`와 합쳐져 상세 Endpoint가 됩니다."
      },
      {
        "id": "spring-chapter-01-block-051",
        "kind": "paragraph",
        "content": "`@PathVariable`은 URL의 값을 Java 매개변수로 전달합니다. `GET /api/v1/studies/1` 요청의 `1`은 `Long id`로 변환됩니다."
      },
      {
        "id": "spring-chapter-01-block-052",
        "kind": "heading",
        "content": "01-9. 조회할 샘플 데이터 준비"
      },
      {
        "id": "spring-chapter-01-block-053",
        "kind": "paragraph",
        "content": "처음 확인할 때는 `src/main/resources/data.sql`을 사용할 수 있습니다."
      },
      {
        "id": "spring-chapter-01-block-054",
        "kind": "code",
        "content": "[sql]\nINSERT INTO tb_studies(title, content)\nVALUES ('Spring Boot 스터디', '매주 월요일 진행');\n\nINSERT INTO tb_studies(title, content)\nVALUES ('알고리즘 스터디', '매주 수요일 진행');"
      },
      {
        "id": "spring-chapter-01-block-055",
        "kind": "paragraph",
        "content": "Hibernate가 테이블을 만든 뒤 `data.sql`을 실행하려면 로컬 학습 설정에서 초기화 순서를 지정할 수 있습니다."
      },
      {
        "id": "spring-chapter-01-block-056",
        "kind": "code",
        "content": "[yaml]\nspring:\n  jpa:\n    defer-datasource-initialization: true\n    hibernate:\n      ddl-auto: create-drop\n  sql:\n    init:\n      mode: always"
      },
      {
        "id": "spring-chapter-01-block-057",
        "kind": "paragraph",
        "content": "이 설정은 로컬 실습용입니다. 운영 환경에서 `create-drop`을 사용하면 애플리케이션 종료 시 데이터가 사라지므로 그대로 사용하지 않습니다."
      },
      {
        "id": "spring-chapter-01-block-058",
        "kind": "heading",
        "content": "01-10. API 확인"
      },
      {
        "id": "spring-chapter-01-block-059",
        "kind": "paragraph",
        "content": "서버를 실행합니다."
      },
      {
        "id": "spring-chapter-01-block-060",
        "kind": "code",
        "content": "[bash]\n./gradlew bootRun"
      },
      {
        "id": "spring-chapter-01-block-061",
        "kind": "paragraph",
        "content": "목록을 조회합니다."
      },
      {
        "id": "spring-chapter-01-block-062",
        "kind": "code",
        "content": "[bash]\ncurl -i http://localhost:8080/api/v1/studies"
      },
      {
        "id": "spring-chapter-01-block-063",
        "kind": "paragraph",
        "content": "예상 Body는 다음과 같습니다."
      },
      {
        "id": "spring-chapter-01-block-064",
        "kind": "code",
        "content": "[json]\n[\n  {\n    \"id\": 1,\n    \"title\": \"Spring Boot 스터디\"\n  },\n  {\n    \"id\": 2,\n    \"title\": \"알고리즘 스터디\"\n  }\n]"
      },
      {
        "id": "spring-chapter-01-block-065",
        "kind": "paragraph",
        "content": "상세를 조회합니다."
      },
      {
        "id": "spring-chapter-01-block-066",
        "kind": "code",
        "content": "[bash]\ncurl -i http://localhost:8080/api/v1/studies/1"
      },
      {
        "id": "spring-chapter-01-block-067",
        "kind": "code",
        "content": "[json]\n{\n  \"id\": 1,\n  \"title\": \"Spring Boot 스터디\",\n  \"content\": \"매주 월요일 진행\"\n}"
      },
      {
        "id": "spring-chapter-01-block-068",
        "kind": "heading",
        "content": "01-11. 현재 예외 처리의 한계"
      },
      {
        "id": "spring-chapter-01-block-069",
        "kind": "paragraph",
        "content": "존재하지 않는 ID에서 `IllegalArgumentException`을 던진다고 자동으로 `404 Not Found`가 되지는 않습니다. Java 예외를 어떤 HTTP 상태와 JSON 응답으로 바꿀지 아직 정하지 않았기 때문입니다."
      },
      {
        "id": "spring-chapter-01-block-070",
        "kind": "paragraph",
        "content": "이번 Chapter에서는 값이 없을 수 있다는 흐름을 분리하는 데 집중합니다. Chapter 04에서 `StudyNotFoundException`과 전역 예외 처리기를 추가해 `404` 응답으로 바꿉니다."
      },
      {
        "id": "spring-chapter-01-block-071",
        "kind": "heading",
        "content": "직접 확인하기"
      },
      {
        "id": "spring-chapter-01-block-072",
        "kind": "paragraph",
        "content": "`StudyQueryControllerTest`를 작성해 다음 조건을 검증합니다."
      },
      {
        "id": "spring-chapter-01-block-073",
        "kind": "paragraph",
        "content": "1. 목록 요청은 `200 OK`와 JSON 배열을 반환합니다.\n2. 상세 요청은 `id`, `title`, `content`를 반환합니다.\n3. 목록 응답에는 상세 `content`가 포함되지 않습니다.\n4. 없는 ID의 현재 응답을 기록해 Chapter 04에서 비교합니다."
      },
      {
        "id": "spring-chapter-01-block-074",
        "kind": "code",
        "content": "[bash]\n./gradlew test --tests '*StudyQueryControllerTest'"
      },
      {
        "id": "spring-chapter-01-block-075",
        "kind": "heading",
        "content": "학습 확인"
      },
      {
        "id": "spring-chapter-01-block-076",
        "kind": "paragraph",
        "content": "- `GET /api/v1/studies`가 처리되는 순서를 Tomcat부터 JSON 응답까지 설명할 수 있나요?\n- Repository Interface의 구현 클래스를 직접 작성하지 않아도 되는 이유를 설명할 수 있나요?\n- 목록 DTO와 상세 DTO를 분리한 이유를 설명할 수 있나요?\n- `Optional`이 상세 조회에서 필요한 이유를 설명할 수 있나요?"
      },
      {
        "id": "spring-chapter-01-block-077",
        "kind": "heading",
        "content": "다음 Chapter"
      },
      {
        "id": "spring-chapter-01-block-078",
        "kind": "paragraph",
        "content": "다음 Chapter에서는 JSON Body를 Request DTO로 받고, Validation과 쓰기 트랜잭션을 사용해 Study 생성·수정·삭제를 구현합니다."
      },
      {
        "id": "spring-chapter-01-block-079",
        "kind": "heading",
        "content": "공식 참고 문서"
      },
      {
        "id": "spring-chapter-01-block-080",
        "kind": "paragraph",
        "content": "- [Spring MVC Request Mapping](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html)\n- [Spring MVC Response Body](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/responsebody.html)\n- [Spring Data JPA Repositories](https://docs.spring.io/spring-data/jpa/reference/repositories.html)\n- [Spring Data JPA Transactionality](https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html)"
      }
    ]
  },
  {
    "id": "spring-chapter-02",
    "bookId": "spring",
    "title": "Chapter 02. Study 생성·수정·삭제",
    "blocks": [
      {
        "id": "spring-chapter-02-block-001",
        "kind": "paragraph",
        "content": "Chapter 01에서는 DB에 저장된 Study를 조회했습니다. 이번 Chapter에서는 새로운 Study를 만들고, 기존 값을 수정하거나 삭제합니다. JSON 요청이 Java 객체로 바뀌는 과정, 입력값 검증과 JPA 변경 감지를 순서대로 확인합니다."
      },
      {
        "id": "spring-chapter-02-block-002",
        "kind": "heading",
        "content": "학습 목표"
      },
      {
        "id": "spring-chapter-02-block-003",
        "kind": "paragraph",
        "content": "- `POST /api/v1/studies`로 Study를 생성합니다.\n- `PUT /api/v1/studies/{id}`로 Study를 수정합니다.\n- `DELETE /api/v1/studies/{id}`로 Study를 삭제합니다.\n- `@RequestBody`, `@Valid`, 쓰기 트랜잭션과 Dirty Checking을 설명합니다."
      },
      {
        "id": "spring-chapter-02-block-004",
        "kind": "heading",
        "content": "02-1. 이번 Chapter의 API"
      },
      {
        "id": "spring-chapter-02-block-005",
        "kind": "paragraph",
        "content": "| 기능 | 메서드 | 경로 | 정상 상태 |\n| --- | --- | --- | --- |\n| Study 생성 | `POST` | `/api/v1/studies` | `201 Created` |\n| Study 수정 | `PUT` | `/api/v1/studies/{id}` | `204 No Content` |\n| Study 삭제 | `DELETE` | `/api/v1/studies/{id}` | `204 No Content` |"
      },
      {
        "id": "spring-chapter-02-block-006",
        "kind": "paragraph",
        "content": "조회는 주로 `SELECT`를 실행하고 DB 상태를 바꾸지 않습니다. 생성·수정·삭제는 각각 `INSERT`, `UPDATE`, `DELETE`와 연결되며 쓰기 트랜잭션이 필요합니다."
      },
      {
        "id": "spring-chapter-02-block-007",
        "kind": "heading",
        "content": "02-2. 생성 요청 계약부터 정하기"
      },
      {
        "id": "spring-chapter-02-block-008",
        "kind": "paragraph",
        "content": "요청은 다음 형태로 보냅니다."
      },
      {
        "id": "spring-chapter-02-block-009",
        "kind": "code",
        "content": "[http]\nPOST /api/v1/studies\nContent-Type: application/json"
      },
      {
        "id": "spring-chapter-02-block-010",
        "kind": "code",
        "content": "[json]\n{\n  \"title\": \"Spring Boot 스터디\",\n  \"content\": \"매주 월요일에 진행합니다.\"\n}"
      },
      {
        "id": "spring-chapter-02-block-011",
        "kind": "paragraph",
        "content": "Spring MVC는 JSON을 Request DTO로 바꿉니다. 이 변환을 역직렬화라고 합니다."
      },
      {
        "id": "spring-chapter-02-block-012",
        "kind": "code",
        "content": "[text]\nDispatcherServlet\n→ 요청 매핑으로 StudyController.create() 선택\n→ @RequestBody 확인\n→ HttpMessageConverter 선택\n→ Jackson이 JSON을 CreateStudyRequest로 변환\n→ Validation 실행\n→ Controller 메서드 호출"
      },
      {
        "id": "spring-chapter-02-block-013",
        "kind": "paragraph",
        "content": "`@RequestBody`가 직접 JSON을 읽는 것은 아닙니다. Spring MVC가 변환기를 선택하고 일반적인 Spring Boot JSON 구성에서는 Jackson이 실제 변환을 수행합니다."
      },
      {
        "id": "spring-chapter-02-block-014",
        "kind": "heading",
        "content": "02-3. CreateStudyRequest 작성"
      },
      {
        "id": "spring-chapter-02-block-015",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/study/dto/request/CreateStudyRequest.java"
      },
      {
        "id": "spring-chapter-02-block-016",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.dto.request;\n\nimport jakarta.validation.constraints.NotBlank;\nimport jakarta.validation.constraints.Size;\n\npublic record CreateStudyRequest(\n        @NotBlank(message = \"제목은 필수입니다.\")\n        @Size(max = 100, message = \"제목은 100자 이하여야 합니다.\")\n        String title,\n\n        @Size(max = 2000, message = \"내용은 2000자 이하여야 합니다.\")\n        String content\n) {\n}"
      },
      {
        "id": "spring-chapter-02-block-017",
        "kind": "paragraph",
        "content": "Request DTO는 API가 받을 입력 계약을 표현합니다. Entity는 DB에 저장할 상태와 JPA 매핑을 표현합니다. 두 구조는 역할이 다르기 때문에 분리합니다."
      },
      {
        "id": "spring-chapter-02-block-018",
        "kind": "paragraph",
        "content": "`@NotBlank`는 `null`, 빈 문자열과 공백만 있는 문자열을 허용하지 않습니다. DB의 `nullable = false`는 `null`을 제한하지만 공백 문자열까지 막지 못합니다."
      },
      {
        "id": "spring-chapter-02-block-019",
        "kind": "paragraph",
        "content": "| 검증 위치 | 책임 |\n| --- | --- |\n| Request Validation | 사용자가 보낸 값이 API 규칙에 맞는지 검사 |\n| DB 제약 | 최종 저장 구조의 무결성 보호 |"
      },
      {
        "id": "spring-chapter-02-block-020",
        "kind": "paragraph",
        "content": "두 검증은 대체 관계가 아닙니다."
      },
      {
        "id": "spring-chapter-02-block-021",
        "kind": "heading",
        "content": "02-4. StudyEntity에 생성 경로 추가"
      },
      {
        "id": "spring-chapter-02-block-022",
        "kind": "paragraph",
        "content": "Entity가 어떤 값으로 만들어질 수 있는지 명확하게 표현합니다."
      },
      {
        "id": "spring-chapter-02-block-023",
        "kind": "code",
        "content": "[java]\nprivate StudyEntity(String title, String content) {\n    this.title = title;\n    this.content = content;\n}\n\npublic static StudyEntity create(\n        String title,\n        String content\n) {\n    return new StudyEntity(title, content);\n}"
      },
      {
        "id": "spring-chapter-02-block-024",
        "kind": "paragraph",
        "content": "Service에서는 다음처럼 사용합니다."
      },
      {
        "id": "spring-chapter-02-block-025",
        "kind": "code",
        "content": "[java]\nStudyEntity study = StudyEntity.create(\n        request.title(),\n        request.content()\n);"
      },
      {
        "id": "spring-chapter-02-block-026",
        "kind": "paragraph",
        "content": "이 시점에는 Java 메모리에 객체만 존재하고 `id`는 `null`입니다. Repository에 저장한 뒤 DB가 생성한 ID가 Entity에 반영됩니다."
      },
      {
        "id": "spring-chapter-02-block-027",
        "kind": "paragraph",
        "content": "Request DTO 전체를 Entity 생성자에 전달할 수도 있지만, 필요한 값만 넘기면 Entity가 웹 계층의 DTO 타입에 직접 의존하지 않습니다."
      },
      {
        "id": "spring-chapter-02-block-028",
        "kind": "heading",
        "content": "02-5. 생성 Service 작성"
      },
      {
        "id": "spring-chapter-02-block-029",
        "kind": "paragraph",
        "content": "Chapter 01의 `StudyService`에 쓰기 메서드를 추가합니다."
      },
      {
        "id": "spring-chapter-02-block-030",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic Long create(CreateStudyRequest request) {\n    StudyEntity study = StudyEntity.create(\n            request.title(),\n            request.content()\n    );\n\n    StudyEntity saved = studyRepository.save(study);\n    return saved.getId();\n}"
      },
      {
        "id": "spring-chapter-02-block-031",
        "kind": "paragraph",
        "content": "클래스에 `@Transactional(readOnly = true)`가 있어도 메서드의 `@Transactional`이 더 구체적인 설정으로 적용됩니다."
      },
      {
        "id": "spring-chapter-02-block-032",
        "kind": "paragraph",
        "content": "새 Entity를 `save()`에 전달하면 JPA가 영속성 컨텍스트에서 관리하고 DB에 `INSERT`합니다. `GenerationType.IDENTITY`에서는 ID를 얻기 위해 저장 시점에 INSERT가 실행될 수 있습니다."
      },
      {
        "id": "spring-chapter-02-block-033",
        "kind": "heading",
        "content": "02-6. 생성 Controller 연결"
      },
      {
        "id": "spring-chapter-02-block-034",
        "kind": "code",
        "content": "[java]\n@PostMapping\npublic ResponseEntity<Void> create(\n        @Valid @RequestBody CreateStudyRequest request\n) {\n    studyService.create(request);\n\n    return ResponseEntity\n            .status(HttpStatus.CREATED)\n            .build();\n}"
      },
      {
        "id": "spring-chapter-02-block-035",
        "kind": "paragraph",
        "content": "새 리소스를 만들었으므로 `201 Created`를 반환합니다. 현재는 Body를 비워 두지만, Chapter 04에서 공통 응답을 도입하며 생성 ID를 응답 데이터에 넣습니다."
      },
      {
        "id": "spring-chapter-02-block-036",
        "kind": "paragraph",
        "content": "DTO에 제약 애너테이션만 붙여서는 Controller 입력 검증이 시작되지 않습니다. 매개변수에 `@Valid`가 있어야 합니다."
      },
      {
        "id": "spring-chapter-02-block-037",
        "kind": "heading",
        "content": "02-7. 생성 기능 먼저 확인하기"
      },
      {
        "id": "spring-chapter-02-block-038",
        "kind": "paragraph",
        "content": "수정과 삭제를 한꺼번에 작성하지 말고 생성부터 확인합니다."
      },
      {
        "id": "spring-chapter-02-block-039",
        "kind": "paragraph",
        "content": "1. 서버를 실행합니다.\n2. 정상 JSON을 보냅니다.\n3. `save()` 전 Entity ID가 `null`인지 확인합니다.\n4. 저장 후 ID가 생겼는지 확인합니다.\n5. 목록 조회에서 새 Study가 보이는지 확인합니다.\n6. 공백 제목을 보내 `400 Bad Request`가 되는지 확인합니다."
      },
      {
        "id": "spring-chapter-02-block-040",
        "kind": "code",
        "content": "[bash]\ncurl -i -X POST http://localhost:8080/api/v1/studies \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"title\":\"Spring Boot 스터디\",\"content\":\"매주 월요일 진행\"}'"
      },
      {
        "id": "spring-chapter-02-block-041",
        "kind": "paragraph",
        "content": "잘못된 요청도 보냅니다."
      },
      {
        "id": "spring-chapter-02-block-042",
        "kind": "code",
        "content": "[bash]\ncurl -i -X POST http://localhost:8080/api/v1/studies \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"title\":\"   \",\"content\":\"제목이 공백입니다.\"}'"
      },
      {
        "id": "spring-chapter-02-block-043",
        "kind": "paragraph",
        "content": "현재 Validation 오류의 JSON 형태는 Spring 기본 응답일 수 있습니다. Chapter 04에서 필드별 오류를 일정한 구조로 바꿉니다."
      },
      {
        "id": "spring-chapter-02-block-044",
        "kind": "heading",
        "content": "02-8. 수정 요청 DTO 작성"
      },
      {
        "id": "spring-chapter-02-block-045",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/study/dto/request/UpdateStudyRequest.java"
      },
      {
        "id": "spring-chapter-02-block-046",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.dto.request;\n\nimport jakarta.validation.constraints.NotBlank;\nimport jakarta.validation.constraints.Size;\n\npublic record UpdateStudyRequest(\n        @NotBlank(message = \"제목은 필수입니다.\")\n        @Size(max = 100, message = \"제목은 100자 이하여야 합니다.\")\n        String title,\n\n        @Size(max = 2000, message = \"내용은 2000자 이하여야 합니다.\")\n        String content\n) {\n}"
      },
      {
        "id": "spring-chapter-02-block-047",
        "kind": "paragraph",
        "content": "생성과 수정의 입력 규칙이 같아 보여도 API 계약은 분리할 수 있습니다. 이후 생성에만 필요한 값이나 수정에만 필요한 값이 생길 수 있기 때문입니다."
      },
      {
        "id": "spring-chapter-02-block-048",
        "kind": "heading",
        "content": "02-9. Entity의 상태 변경 메서드"
      },
      {
        "id": "spring-chapter-02-block-049",
        "kind": "paragraph",
        "content": "Entity에 의도가 드러나는 변경 메서드를 추가합니다."
      },
      {
        "id": "spring-chapter-02-block-050",
        "kind": "code",
        "content": "[java]\npublic void update(String title, String content) {\n    this.title = title;\n    this.content = content;\n}"
      },
      {
        "id": "spring-chapter-02-block-051",
        "kind": "paragraph",
        "content": "모든 필드에 Setter를 열어 두기보다 `update()`처럼 허용한 동작을 통해 상태를 변경합니다. 객체가 상태 변경 규칙을 관리할 수 있고, 호출 코드에서도 어떤 작업인지 드러납니다."
      },
      {
        "id": "spring-chapter-02-block-052",
        "kind": "heading",
        "content": "02-10. 수정 Service와 Dirty Checking"
      },
      {
        "id": "spring-chapter-02-block-053",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic void update(Long id, UpdateStudyRequest request) {\n    StudyEntity study = studyRepository.findById(id)\n            .orElseThrow(() -> new IllegalArgumentException(\n                    \"스터디가 존재하지 않습니다.\"\n            ));\n\n    study.update(request.title(), request.content());\n}"
      },
      {
        "id": "spring-chapter-02-block-054",
        "kind": "paragraph",
        "content": "조회한 Entity는 트랜잭션 안에서 영속 상태입니다. 필드를 변경하면 JPA가 초기 상태와 현재 상태를 비교해 트랜잭션 종료 시점에 필요한 `UPDATE`를 실행합니다. 이를 변경 감지, Dirty Checking이라고 합니다."
      },
      {
        "id": "spring-chapter-02-block-055",
        "kind": "paragraph",
        "content": "따라서 수정 후 `studyRepository.save(study)`를 반드시 다시 호출할 필요는 없습니다. 중요한 조건은 Entity가 현재 영속성 컨텍스트에서 관리되고 있고, 변경이 쓰기 트랜잭션 안에서 일어나는 것입니다."
      },
      {
        "id": "spring-chapter-02-block-056",
        "kind": "heading",
        "content": "02-11. 수정 Controller"
      },
      {
        "id": "spring-chapter-02-block-057",
        "kind": "code",
        "content": "[java]\n@PutMapping(\"/{id}\")\npublic ResponseEntity<Void> update(\n        @PathVariable Long id,\n        @Valid @RequestBody UpdateStudyRequest request\n) {\n    studyService.update(id, request);\n    return ResponseEntity.noContent().build();\n}"
      },
      {
        "id": "spring-chapter-02-block-058",
        "kind": "paragraph",
        "content": "응답 Body가 필요하지 않으므로 `204 No Content`를 사용합니다."
      },
      {
        "id": "spring-chapter-02-block-059",
        "kind": "heading",
        "content": "02-12. 삭제 구현"
      },
      {
        "id": "spring-chapter-02-block-060",
        "kind": "paragraph",
        "content": "Service는 삭제할 대상을 먼저 확인합니다."
      },
      {
        "id": "spring-chapter-02-block-061",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic void delete(Long id) {\n    StudyEntity study = studyRepository.findById(id)\n            .orElseThrow(() -> new IllegalArgumentException(\n                    \"스터디가 존재하지 않습니다.\"\n            ));\n\n    studyRepository.delete(study);\n}"
      },
      {
        "id": "spring-chapter-02-block-062",
        "kind": "paragraph",
        "content": "Controller를 연결합니다."
      },
      {
        "id": "spring-chapter-02-block-063",
        "kind": "code",
        "content": "[java]\n@DeleteMapping(\"/{id}\")\npublic ResponseEntity<Void> delete(\n        @PathVariable Long id\n) {\n    studyService.delete(id);\n    return ResponseEntity.noContent().build();\n}"
      },
      {
        "id": "spring-chapter-02-block-064",
        "kind": "paragraph",
        "content": "대상 존재 여부를 확인하지 않고 `deleteById(id)`만 호출할 수도 있지만, API에서 없는 리소스를 어떻게 처리할지 명확하게 정하려면 조회 후 도메인 오류를 발생시키는 방식이 이해하기 쉽습니다."
      },
      {
        "id": "spring-chapter-02-block-065",
        "kind": "heading",
        "content": "02-13. PUT과 PATCH 구분"
      },
      {
        "id": "spring-chapter-02-block-066",
        "kind": "paragraph",
        "content": "`PUT`은 일반적으로 리소스 전체 표현을 교체하는 의미로 사용하고, `PATCH`는 일부 필드만 변경하는 의미로 사용합니다."
      },
      {
        "id": "spring-chapter-02-block-067",
        "kind": "paragraph",
        "content": "현재 수정 요청은 제목과 내용을 모두 받기 때문에 `PUT`을 사용합니다. 제목만 선택적으로 바꾸는 기능을 만들면 nullable 필드 처리와 변경 규칙을 별도로 설계하고 `PATCH`를 고려할 수 있습니다."
      },
      {
        "id": "spring-chapter-02-block-068",
        "kind": "paragraph",
        "content": "HTTP 메서드 이름만 보고 구현을 결정하지 말고 API가 어떤 입력을 받고 어떤 상태를 바꾸는지 계약으로 정합니다."
      },
      {
        "id": "spring-chapter-02-block-069",
        "kind": "heading",
        "content": "02-14. 전체 CRUD 확인"
      },
      {
        "id": "spring-chapter-02-block-070",
        "kind": "paragraph",
        "content": "다음 순서로 요청합니다."
      },
      {
        "id": "spring-chapter-02-block-071",
        "kind": "paragraph",
        "content": "1. Study 생성\n2. 생성된 ID로 상세 조회\n3. 제목과 내용 수정\n4. 상세 조회로 변경 확인\n5. Study 삭제\n6. 삭제한 ID 재조회"
      },
      {
        "id": "spring-chapter-02-block-072",
        "kind": "code",
        "content": "[bash]\n./gradlew test --tests '*StudyCrudControllerTest'"
      },
      {
        "id": "spring-chapter-02-block-073",
        "kind": "paragraph",
        "content": "테스트에는 다음 조건을 포함합니다."
      },
      {
        "id": "spring-chapter-02-block-074",
        "kind": "paragraph",
        "content": "- 정상 생성은 `201 Created`\n- 공백 제목은 `400 Bad Request`\n- 수정은 `204 No Content`이고 다시 조회하면 값이 변경됨\n- 삭제는 `204 No Content`\n- 존재하지 않는 ID의 현재 오류 응답을 기록함"
      },
      {
        "id": "spring-chapter-02-block-075",
        "kind": "heading",
        "content": "학습 확인"
      },
      {
        "id": "spring-chapter-02-block-076",
        "kind": "paragraph",
        "content": "- JSON Body가 Controller 매개변수로 전달되는 과정을 설명할 수 있나요?\n- `@NotBlank`와 DB의 `nullable = false`가 같은 검증이 아닌 이유를 설명할 수 있나요?\n- 영속 Entity를 변경한 뒤 UPDATE가 실행되는 이유를 설명할 수 있나요?\n- 생성·수정·삭제에 사용한 상태 코드가 각각 무엇을 의미하는지 설명할 수 있나요?"
      },
      {
        "id": "spring-chapter-02-block-077",
        "kind": "heading",
        "content": "다음 Chapter"
      },
      {
        "id": "spring-chapter-02-block-078",
        "kind": "paragraph",
        "content": "다음 Chapter에서는 Todo 테이블에 `study_id` Foreign Key를 추가하고, `@ManyToOne`으로 Study와 Todo를 연결해 중첩 리소스 API를 구현합니다."
      },
      {
        "id": "spring-chapter-02-block-079",
        "kind": "heading",
        "content": "공식 참고 문서"
      },
      {
        "id": "spring-chapter-02-block-080",
        "kind": "paragraph",
        "content": "- [Spring MVC Request Body](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html)\n- [Spring MVC Validation](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-validation.html)\n- [Spring Data JPA Transactionality](https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html)\n- [Jakarta Bean Validation](https://jakarta.ee/specifications/bean-validation/)"
      }
    ]
  },
  {
    "id": "spring-chapter-03",
    "bookId": "spring",
    "title": "Chapter 03. Study별 Todo와 Entity 연관관계",
    "blocks": [
      {
        "id": "spring-chapter-03-block-001",
        "kind": "paragraph",
        "content": "Chapter 02까지는 Study 한 종류의 데이터만 다뤘습니다. 사용자가 스터디 안에서 해야 할 일을 관리하려면 Todo가 필요합니다. Todo는 어느 Study에 속하는지 반드시 구분해야 하므로 DB와 Java 객체에 관계를 표현해야 합니다."
      },
      {
        "id": "spring-chapter-03-block-002",
        "kind": "heading",
        "content": "학습 목표"
      },
      {
        "id": "spring-chapter-03-block-003",
        "kind": "paragraph",
        "content": "- Study와 Todo의 `1:N`, `N:1` 관계를 설명합니다.\n- Todo 테이블의 `study_id` Foreign Key를 설계합니다.\n- `@ManyToOne`, `@JoinColumn`과 `FetchType.LAZY`를 적용합니다.\n- Study 하위 Todo CRUD API를 구현합니다."
      },
      {
        "id": "spring-chapter-03-block-004",
        "kind": "heading",
        "content": "03-1. 이번 Chapter의 API"
      },
      {
        "id": "spring-chapter-03-block-005",
        "kind": "paragraph",
        "content": "| 기능 | 메서드 | 경로 |\n| --- | --- | --- |\n| Study의 Todo 목록 | `GET` | `/api/v1/studies/{studyId}/todos` |\n| Todo 상세 | `GET` | `/api/v1/studies/{studyId}/todos/{todoId}` |\n| Todo 생성 | `POST` | `/api/v1/studies/{studyId}/todos` |\n| Todo 내용 수정 | `PUT` | `/api/v1/studies/{studyId}/todos/{todoId}` |\n| Todo 상태 변경 | `PATCH` | `/api/v1/studies/{studyId}/todos/{todoId}/status` |\n| Todo 삭제 | `DELETE` | `/api/v1/studies/{studyId}/todos/{todoId}` |"
      },
      {
        "id": "spring-chapter-03-block-006",
        "kind": "paragraph",
        "content": "URL은 Todo가 Study 아래에 속한다는 관계를 표현합니다."
      },
      {
        "id": "spring-chapter-03-block-007",
        "kind": "code",
        "content": "[text]\n/api/v1/studies/1/todos\n→ Study 1의 Todo 모음\n\n/api/v1/studies/1/todos/10\n→ Study 1에 속한 Todo 10"
      },
      {
        "id": "spring-chapter-03-block-008",
        "kind": "paragraph",
        "content": "경로에 `studyId`와 `todoId`가 모두 있으므로 서비스는 Todo가 실제로 해당 Study에 속하는지도 확인해야 합니다."
      },
      {
        "id": "spring-chapter-03-block-009",
        "kind": "heading",
        "content": "03-2. DB 관계부터 설계하기"
      },
      {
        "id": "spring-chapter-03-block-010",
        "kind": "paragraph",
        "content": "Study 테이블입니다."
      },
      {
        "id": "spring-chapter-03-block-011",
        "kind": "paragraph",
        "content": "| id | title |\n| ---: | --- |\n| 1 | Spring Boot 스터디 |"
      },
      {
        "id": "spring-chapter-03-block-012",
        "kind": "paragraph",
        "content": "Todo 테이블입니다."
      },
      {
        "id": "spring-chapter-03-block-013",
        "kind": "paragraph",
        "content": "| id | study_id | content | status |\n| ---: | ---: | --- | --- |\n| 10 | 1 | Entity 작성 | `PENDING` |\n| 11 | 1 | Repository 작성 | `DONE` |"
      },
      {
        "id": "spring-chapter-03-block-014",
        "kind": "paragraph",
        "content": "`tb_todos.study_id = 1`은 해당 Todo가 `tb_studies.id = 1`인 Study에 속한다는 뜻입니다."
      },
      {
        "id": "spring-chapter-03-block-015",
        "kind": "paragraph",
        "content": "Primary Key는 현재 테이블의 행을 고유하게 구분하고, Foreign Key는 다른 테이블의 행을 참조합니다."
      },
      {
        "id": "spring-chapter-03-block-016",
        "kind": "code",
        "content": "[text]\ntb_todos.study_id\n→ tb_studies.id 참조"
      },
      {
        "id": "spring-chapter-03-block-017",
        "kind": "paragraph",
        "content": "DB에 Foreign Key 제약이 있으면 존재하지 않는 Study를 참조하는 Todo 저장을 막을 수 있습니다."
      },
      {
        "id": "spring-chapter-03-block-018",
        "kind": "heading",
        "content": "03-3. 같은 관계를 두 방향에서 읽기"
      },
      {
        "id": "spring-chapter-03-block-019",
        "kind": "paragraph",
        "content": "Study 한 개에는 Todo 여러 개가 속할 수 있습니다."
      },
      {
        "id": "spring-chapter-03-block-020",
        "kind": "paragraph",
        "content": "| 기준 | 관계 |\n| --- | --- |\n| Study에서 여러 Todo를 봄 | `OneToMany`, 1:N |\n| 여러 Todo가 하나의 Study를 참조 | `ManyToOne`, N:1 |"
      },
      {
        "id": "spring-chapter-03-block-021",
        "kind": "paragraph",
        "content": "두 표현은 서로 다른 관계가 아니라 같은 DB 관계를 반대 방향에서 읽은 것입니다."
      },
      {
        "id": "spring-chapter-03-block-022",
        "kind": "heading",
        "content": "03-4. TodoStatus enum"
      },
      {
        "id": "spring-chapter-03-block-023",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/todo/enums/TodoStatus.java"
      },
      {
        "id": "spring-chapter-03-block-024",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.todo.enums;\n\npublic enum TodoStatus {\n    PENDING,\n    DONE\n}"
      },
      {
        "id": "spring-chapter-03-block-025",
        "kind": "paragraph",
        "content": "상태를 자유로운 문자열로 두면 `DONE`, `done`, `finish`처럼 같은 의미가 여러 값으로 저장될 수 있습니다. enum은 가능한 값을 Java 타입으로 제한합니다."
      },
      {
        "id": "spring-chapter-03-block-026",
        "kind": "heading",
        "content": "03-5. TodoEntity 작성"
      },
      {
        "id": "spring-chapter-03-block-027",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/todo/entity/TodoEntity.java"
      },
      {
        "id": "spring-chapter-03-block-028",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.todo.entity;\n\nimport com.ducami.studymate.domain.study.entity.StudyEntity;\nimport com.ducami.studymate.domain.todo.enums.TodoStatus;\nimport jakarta.persistence.Column;\nimport jakarta.persistence.Entity;\nimport jakarta.persistence.EnumType;\nimport jakarta.persistence.Enumerated;\nimport jakarta.persistence.FetchType;\nimport jakarta.persistence.GeneratedValue;\nimport jakarta.persistence.GenerationType;\nimport jakarta.persistence.Id;\nimport jakarta.persistence.JoinColumn;\nimport jakarta.persistence.ManyToOne;\nimport jakarta.persistence.Table;\nimport lombok.AccessLevel;\nimport lombok.Getter;\nimport lombok.NoArgsConstructor;\n\n@Getter\n@Entity\n@Table(name = \"tb_todos\")\n@NoArgsConstructor(access = AccessLevel.PROTECTED)\npublic class TodoEntity {\n\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n\n    @ManyToOne(fetch = FetchType.LAZY)\n    @JoinColumn(name = \"study_id\", nullable = false)\n    private StudyEntity study;\n\n    @Column(nullable = false, columnDefinition = \"TEXT\")\n    private String content;\n\n    @Enumerated(EnumType.STRING)\n    @Column(nullable = false, length = 20)\n    private TodoStatus status;\n\n    private TodoEntity(StudyEntity study, String content) {\n        this.study = study;\n        this.content = content;\n        this.status = TodoStatus.PENDING;\n    }\n\n    public static TodoEntity create(\n            StudyEntity study,\n            String content\n    ) {\n        return new TodoEntity(study, content);\n    }\n\n    public void updateContent(String content) {\n        this.content = content;\n    }\n\n    public void changeStatus(TodoStatus status) {\n        this.status = status;\n    }\n}"
      },
      {
        "id": "spring-chapter-03-block-029",
        "kind": "heading",
        "content": "03-6. `@ManyToOne`과 `@JoinColumn`"
      },
      {
        "id": "spring-chapter-03-block-030",
        "kind": "code",
        "content": "[java]\n@ManyToOne(fetch = FetchType.LAZY)\n@JoinColumn(name = \"study_id\", nullable = false)\nprivate StudyEntity study;"
      },
      {
        "id": "spring-chapter-03-block-031",
        "kind": "paragraph",
        "content": "Java에서는 `TodoEntity.study`가 `StudyEntity` 객체를 참조합니다. DB에는 객체 전체가 한 컬럼에 들어가지 않고, `study_id` Foreign Key가 저장됩니다."
      },
      {
        "id": "spring-chapter-03-block-032",
        "kind": "paragraph",
        "content": "`@ManyToOne`은 여러 Todo가 Study 하나를 참조한다는 객체 관계를 JPA에 알립니다. `@JoinColumn`은 관계를 저장할 Todo 테이블의 Foreign Key 컬럼을 지정합니다."
      },
      {
        "id": "spring-chapter-03-block-033",
        "kind": "heading",
        "content": "03-7. 왜 Todo가 연관관계의 주인인가"
      },
      {
        "id": "spring-chapter-03-block-034",
        "kind": "paragraph",
        "content": "JPA 양방향 관계에서 DB Foreign Key 값을 실제로 관리하는 필드를 연관관계의 주인이라고 합니다."
      },
      {
        "id": "spring-chapter-03-block-035",
        "kind": "paragraph",
        "content": "Foreign Key는 `tb_todos.study_id`에 있고 이를 변경하는 Java 필드는 `TodoEntity.study`입니다. 따라서 Todo 쪽이 관계를 저장하는 주인입니다."
      },
      {
        "id": "spring-chapter-03-block-036",
        "kind": "paragraph",
        "content": "연관관계의 주인은 더 중요하거나 상위에 있는 객체라는 뜻이 아닙니다. 어느 필드의 변경이 DB Foreign Key에 반영되는지 나타내는 매핑 개념입니다."
      },
      {
        "id": "spring-chapter-03-block-037",
        "kind": "heading",
        "content": "03-8. `FetchType.LAZY`"
      },
      {
        "id": "spring-chapter-03-block-038",
        "kind": "paragraph",
        "content": "Todo를 조회할 때 Study 정보가 항상 필요하지는 않습니다. LAZY는 연관된 Study를 실제로 사용할 때 조회하도록 요청하는 전략입니다."
      },
      {
        "id": "spring-chapter-03-block-039",
        "kind": "code",
        "content": "[text]\nTodo 목록 조회\n→ 우선 Todo 데이터 조회\n→ 코드에서 Study 정보에 접근\n→ 필요한 경우 Study 추가 조회"
      },
      {
        "id": "spring-chapter-03-block-040",
        "kind": "paragraph",
        "content": "LAZY는 JPA Provider에 대한 힌트입니다. 실제 SQL은 조회 방식, 트랜잭션과 영속성 컨텍스트 상태에 따라 달라질 수 있으므로 SQL 로그로 확인합니다."
      },
      {
        "id": "spring-chapter-03-block-041",
        "kind": "paragraph",
        "content": "목록의 Todo마다 Study를 별도 조회하면 N+1 문제가 생길 수 있습니다. 이번 Chapter에서는 기본 동작을 이해하고, Fetch Join과 조회 최적화는 심화 학습으로 남깁니다."
      },
      {
        "id": "spring-chapter-03-block-042",
        "kind": "heading",
        "content": "03-9. Study에서 Todo 목록 보기"
      },
      {
        "id": "spring-chapter-03-block-043",
        "kind": "paragraph",
        "content": "기능상 Study 객체에서도 Todo 목록을 탐색해야 할 때만 반대 방향을 추가합니다."
      },
      {
        "id": "spring-chapter-03-block-044",
        "kind": "code",
        "content": "[java]\n@OneToMany(mappedBy = \"study\")\nprivate List<TodoEntity> todos = new ArrayList<>();"
      },
      {
        "id": "spring-chapter-03-block-045",
        "kind": "paragraph",
        "content": "`mappedBy = \"study\"`에는 DB 컬럼명 `study_id`가 아니라 관계를 소유하는 Java 필드명 `TodoEntity.study`를 작성합니다."
      },
      {
        "id": "spring-chapter-03-block-046",
        "kind": "paragraph",
        "content": "Todo에서 Study만 참조하는 단방향 관계만으로도 Foreign Key 저장과 Todo API 구현은 가능합니다. 양방향 관계는 편리하지만 양쪽 객체 상태를 맞춰야 하고 JSON 직렬화와 조회가 복잡해질 수 있으므로 실제 요구가 있을 때 추가합니다."
      },
      {
        "id": "spring-chapter-03-block-047",
        "kind": "paragraph",
        "content": "`cascade`와 `orphanRemoval`도 생명주기가 정말 함께 움직이는 관계에서만 선택합니다. 옵션을 이해하지 않고 `CascadeType.ALL`을 기본값처럼 붙이지 않습니다."
      },
      {
        "id": "spring-chapter-03-block-048",
        "kind": "heading",
        "content": "03-10. enum 저장 방식"
      },
      {
        "id": "spring-chapter-03-block-049",
        "kind": "code",
        "content": "[java]\n@Enumerated(EnumType.STRING)\nprivate TodoStatus status;"
      },
      {
        "id": "spring-chapter-03-block-050",
        "kind": "paragraph",
        "content": "`STRING`은 DB에 `PENDING`, `DONE`이라는 이름을 저장합니다. `ORDINAL`은 선언 순서인 0, 1을 저장하므로 enum 순서를 바꾸면 기존 데이터 의미가 달라질 수 있습니다. 상태처럼 의미가 중요한 값은 문자열 저장이 유지보수하기 쉽습니다."
      },
      {
        "id": "spring-chapter-03-block-051",
        "kind": "heading",
        "content": "03-11. TodoRepository 작성"
      },
      {
        "id": "spring-chapter-03-block-052",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/todo/repository/TodoRepository.java"
      },
      {
        "id": "spring-chapter-03-block-053",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.todo.repository;\n\nimport com.ducami.studymate.domain.todo.entity.TodoEntity;\nimport java.util.List;\nimport java.util.Optional;\nimport org.springframework.data.jpa.repository.JpaRepository;\n\npublic interface TodoRepository\n        extends JpaRepository<TodoEntity, Long> {\n\n    List<TodoEntity> findAllByStudyIdOrderByIdAsc(Long studyId);\n\n    Optional<TodoEntity> findByIdAndStudyId(\n            Long todoId,\n            Long studyId\n    );\n}"
      },
      {
        "id": "spring-chapter-03-block-054",
        "kind": "paragraph",
        "content": "Query Method 이름은 의미 단위로 나눠 읽습니다."
      },
      {
        "id": "spring-chapter-03-block-055",
        "kind": "code",
        "content": "[text]\nfindAll\nByStudyId\nOrderByIdAsc"
      },
      {
        "id": "spring-chapter-03-block-056",
        "kind": "paragraph",
        "content": "여러 Todo를 Study ID 조건으로 찾고 ID 오름차순으로 정렬한다는 의미입니다."
      },
      {
        "id": "spring-chapter-03-block-057",
        "kind": "paragraph",
        "content": "상세 조회에서 `findById(todoId)`만 사용하면 URL의 `studyId`와 실제 Todo 소속이 일치하는지 추가로 검사해야 합니다. `findByIdAndStudyId`는 두 조건을 Query에 함께 표현합니다."
      },
      {
        "id": "spring-chapter-03-block-058",
        "kind": "heading",
        "content": "03-12. Request와 Response DTO"
      },
      {
        "id": "spring-chapter-03-block-059",
        "kind": "paragraph",
        "content": "생성 요청 예시입니다."
      },
      {
        "id": "spring-chapter-03-block-060",
        "kind": "code",
        "content": "[java]\npublic record CreateTodoRequest(\n        @NotBlank(message = \"할 일 내용은 필수입니다.\")\n        @Size(max = 1000, message = \"할 일은 1000자 이하여야 합니다.\")\n        String content\n) {\n}"
      },
      {
        "id": "spring-chapter-03-block-061",
        "kind": "paragraph",
        "content": "상태 변경 요청입니다."
      },
      {
        "id": "spring-chapter-03-block-062",
        "kind": "code",
        "content": "[java]\npublic record ChangeTodoStatusRequest(\n        @NotNull(message = \"상태는 필수입니다.\")\n        TodoStatus status\n) {\n}"
      },
      {
        "id": "spring-chapter-03-block-063",
        "kind": "paragraph",
        "content": "응답은 Study 전체 Entity를 포함하지 않고 필요한 식별자만 노출합니다."
      },
      {
        "id": "spring-chapter-03-block-064",
        "kind": "code",
        "content": "[java]\npublic record TodoResponse(\n        Long id,\n        Long studyId,\n        String content,\n        TodoStatus status\n) {\n    public static TodoResponse from(TodoEntity todo) {\n        return new TodoResponse(\n                todo.getId(),\n                todo.getStudy().getId(),\n                todo.getContent(),\n                todo.getStatus()\n        );\n    }\n}"
      },
      {
        "id": "spring-chapter-03-block-065",
        "kind": "heading",
        "content": "03-13. Todo 생성 Service"
      },
      {
        "id": "spring-chapter-03-block-066",
        "kind": "paragraph",
        "content": "Todo를 만들기 전에 부모 Study가 존재하는지 확인합니다."
      },
      {
        "id": "spring-chapter-03-block-067",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic Long create(\n        Long studyId,\n        CreateTodoRequest request\n) {\n    StudyEntity study = studyRepository.findById(studyId)\n            .orElseThrow(() -> new IllegalArgumentException(\n                    \"스터디가 존재하지 않습니다.\"\n            ));\n\n    TodoEntity todo = TodoEntity.create(\n            study,\n            request.content()\n    );\n\n    return todoRepository.save(todo).getId();\n}"
      },
      {
        "id": "spring-chapter-03-block-068",
        "kind": "paragraph",
        "content": "`studyId` 숫자만 Todo에 저장하는 대신 관리되는 `StudyEntity`를 참조로 전달합니다. JPA는 이 관계를 `study_id` Foreign Key로 저장합니다."
      },
      {
        "id": "spring-chapter-03-block-069",
        "kind": "heading",
        "content": "03-14. 목록과 상세 조회"
      },
      {
        "id": "spring-chapter-03-block-070",
        "kind": "code",
        "content": "[java]\n@Transactional(readOnly = true)\npublic List<TodoResponse> findAll(Long studyId) {\n    if (!studyRepository.existsById(studyId)) {\n        throw new IllegalArgumentException(\n                \"스터디가 존재하지 않습니다.\"\n        );\n    }\n\n    return todoRepository.findAllByStudyIdOrderByIdAsc(studyId)\n            .stream()\n            .map(TodoResponse::from)\n            .toList();\n}"
      },
      {
        "id": "spring-chapter-03-block-071",
        "kind": "paragraph",
        "content": "상세 조회는 반복되는 조건 조회를 helper로 분리할 수 있습니다."
      },
      {
        "id": "spring-chapter-03-block-072",
        "kind": "code",
        "content": "[java]\nprivate TodoEntity getTodo(Long studyId, Long todoId) {\n    return todoRepository.findByIdAndStudyId(todoId, studyId)\n            .orElseThrow(() -> new IllegalArgumentException(\n                    \"할 일을 찾을 수 없습니다.\"\n            ));\n}"
      },
      {
        "id": "spring-chapter-03-block-073",
        "kind": "paragraph",
        "content": "이 helper를 상세 조회, 수정, 상태 변경과 삭제에서 재사용합니다."
      },
      {
        "id": "spring-chapter-03-block-074",
        "kind": "heading",
        "content": "03-15. 상태 변경과 내용 수정"
      },
      {
        "id": "spring-chapter-03-block-075",
        "kind": "paragraph",
        "content": "내용 전체를 교체하는 요청은 `PUT`으로 구현합니다."
      },
      {
        "id": "spring-chapter-03-block-076",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic void updateContent(\n        Long studyId,\n        Long todoId,\n        UpdateTodoRequest request\n) {\n    TodoEntity todo = getTodo(studyId, todoId);\n    todo.updateContent(request.content());\n}"
      },
      {
        "id": "spring-chapter-03-block-077",
        "kind": "paragraph",
        "content": "상태만 바꾸는 요청은 `PATCH`로 분리합니다."
      },
      {
        "id": "spring-chapter-03-block-078",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic void changeStatus(\n        Long studyId,\n        Long todoId,\n        ChangeTodoStatusRequest request\n) {\n    TodoEntity todo = getTodo(studyId, todoId);\n    todo.changeStatus(request.status());\n}"
      },
      {
        "id": "spring-chapter-03-block-079",
        "kind": "paragraph",
        "content": "두 메서드 모두 영속 Entity의 상태를 바꾸므로 트랜잭션 종료 시 Dirty Checking으로 UPDATE가 실행됩니다."
      },
      {
        "id": "spring-chapter-03-block-080",
        "kind": "heading",
        "content": "03-16. Controller 경로 구성"
      },
      {
        "id": "spring-chapter-03-block-081",
        "kind": "code",
        "content": "[java]\n@RestController\n@RequestMapping(\"/api/v1/studies/{studyId}/todos\")\n@RequiredArgsConstructor\npublic class TodoController {\n\n    private final TodoService todoService;\n\n    @GetMapping\n    public ResponseEntity<List<TodoResponse>> findAll(\n            @PathVariable Long studyId\n    ) {\n        return ResponseEntity.ok(todoService.findAll(studyId));\n    }\n\n    @PostMapping\n    public ResponseEntity<Void> create(\n            @PathVariable Long studyId,\n            @Valid @RequestBody CreateTodoRequest request\n    ) {\n        todoService.create(studyId, request);\n        return ResponseEntity.status(HttpStatus.CREATED).build();\n    }\n}"
      },
      {
        "id": "spring-chapter-03-block-082",
        "kind": "paragraph",
        "content": "나머지 상세·수정·상태 변경·삭제도 같은 공통 경로 아래에 연결합니다."
      },
      {
        "id": "spring-chapter-03-block-083",
        "kind": "heading",
        "content": "직접 확인하기"
      },
      {
        "id": "spring-chapter-03-block-084",
        "kind": "paragraph",
        "content": "다음 관계 시나리오를 테스트합니다."
      },
      {
        "id": "spring-chapter-03-block-085",
        "kind": "paragraph",
        "content": "1. 존재하는 Study에 Todo를 생성합니다.\n2. 생성된 Todo의 `study_id`가 부모 Study를 참조하는지 확인합니다.\n3. Study별 목록에는 해당 Study의 Todo만 포함되는지 확인합니다.\n4. 다른 Study ID를 경로에 넣어 같은 Todo를 조회하거나 수정할 수 없는지 확인합니다.\n5. 상태를 `PENDING`에서 `DONE`으로 변경합니다.\n6. Todo를 삭제한 뒤 상세 조회가 실패하는지 확인합니다."
      },
      {
        "id": "spring-chapter-03-block-086",
        "kind": "code",
        "content": "[bash]\n./gradlew test --tests '*TodoControllerTest'"
      },
      {
        "id": "spring-chapter-03-block-087",
        "kind": "heading",
        "content": "학습 확인"
      },
      {
        "id": "spring-chapter-03-block-088",
        "kind": "paragraph",
        "content": "- `1:N`과 `N:1`이 같은 관계를 어느 기준에서 읽은 표현인지 설명할 수 있나요?\n- `@JoinColumn(name = \"study_id\")`가 Java 필드와 DB 컬럼을 어떻게 연결하는지 설명할 수 있나요?\n- `mappedBy`에 Java 필드명을 작성하는 이유를 설명할 수 있나요?\n- 경로의 `studyId`와 Todo의 실제 소속을 함께 검증해야 하는 이유를 설명할 수 있나요?"
      },
      {
        "id": "spring-chapter-03-block-089",
        "kind": "heading",
        "content": "다음 Chapter"
      },
      {
        "id": "spring-chapter-03-block-090",
        "kind": "paragraph",
        "content": "다음 Chapter에서는 Study와 Todo에서 발생하는 오류를 사용자 정의 예외로 바꾸고, 성공·실패 응답을 공통 구조로 정리합니다."
      },
      {
        "id": "spring-chapter-03-block-091",
        "kind": "heading",
        "content": "공식 참고 문서"
      },
      {
        "id": "spring-chapter-03-block-092",
        "kind": "paragraph",
        "content": "- [Jakarta Persistence ManyToOne](https://jakarta.ee/specifications/persistence/)\n- [Spring Data JPA Query Methods](https://docs.spring.io/spring-data/jpa/reference/repositories/query-methods-details.html)\n- [Spring Data JPA Entity Persistence](https://docs.spring.io/spring-data/jpa/reference/jpa/entity-persistence.html)"
      }
    ]
  },
  {
    "id": "spring-chapter-04",
    "bookId": "spring",
    "title": "Chapter 04. 공통 응답과 전역 예외 처리",
    "blocks": [
      {
        "id": "spring-chapter-04-block-001",
        "kind": "paragraph",
        "content": "Chapter 03까지 진행하면 Study와 Todo 기능은 동작하지만 API마다 성공 응답의 모양이 다르고, 존재하지 않는 데이터를 조회했을 때 정리되지 않은 예외가 반환됩니다. 이번 Chapter에서는 오류를 Java 타입으로 표현하고 Spring MVC의 전역 예외 처리 기능을 이용해 일관된 HTTP 응답으로 변환합니다."
      },
      {
        "id": "spring-chapter-04-block-002",
        "kind": "heading",
        "content": "학습 목표"
      },
      {
        "id": "spring-chapter-04-block-003",
        "kind": "paragraph",
        "content": "- 도메인별 오류를 사용자 정의 예외로 표현합니다.\n- 상태 코드 정보를 공통 Interface와 enum으로 관리합니다.\n- `ApiResponse<T>`와 `ErrorResponse`를 작성합니다.\n- `@RestControllerAdvice`에서 도메인 예외와 Validation 오류를 처리합니다."
      },
      {
        "id": "spring-chapter-04-block-004",
        "kind": "heading",
        "content": "04-1. 현재 코드의 문제"
      },
      {
        "id": "spring-chapter-04-block-005",
        "kind": "heading",
        "content": "성공 응답 모양이 다릅니다"
      },
      {
        "id": "spring-chapter-04-block-006",
        "kind": "paragraph",
        "content": "| API | 현재 형태 |\n| --- | --- |\n| 목록 조회 | DTO 배열 |\n| 상세 조회 | DTO 객체 |\n| 생성 | Body 없는 `201 Created` |\n| 수정·삭제 | Body 없는 `204 No Content` |"
      },
      {
        "id": "spring-chapter-04-block-007",
        "kind": "paragraph",
        "content": "HTTP 관점에서 모두 가능한 응답입니다. 다만 StudyMate에서는 클라이언트가 상태, 메시지와 데이터를 같은 구조로 읽도록 공통 응답을 적용합니다."
      },
      {
        "id": "spring-chapter-04-block-008",
        "kind": "heading",
        "content": "예외 타입이 의미를 충분히 표현하지 못합니다"
      },
      {
        "id": "spring-chapter-04-block-009",
        "kind": "code",
        "content": "[java]\nthrow new IllegalArgumentException(\n        \"스터디가 존재하지 않습니다.\"\n);"
      },
      {
        "id": "spring-chapter-04-block-010",
        "kind": "paragraph",
        "content": "문자열을 읽기 전에는 어떤 도메인의 어떤 문제인지 드러나지 않습니다."
      },
      {
        "id": "spring-chapter-04-block-011",
        "kind": "code",
        "content": "[java]\nthrow new StudyNotFoundException();"
      },
      {
        "id": "spring-chapter-04-block-012",
        "kind": "paragraph",
        "content": "사용자 정의 타입은 이름 자체로 실패 상황을 표현합니다."
      },
      {
        "id": "spring-chapter-04-block-013",
        "kind": "heading",
        "content": "Java 예외와 HTTP 상태가 연결되지 않습니다"
      },
      {
        "id": "spring-chapter-04-block-014",
        "kind": "paragraph",
        "content": "`IllegalArgumentException`을 던졌다고 자동으로 `404 Not Found`가 되지는 않습니다. 예외를 어떤 HTTP 상태와 JSON으로 변환할지 별도 규칙이 필요합니다."
      },
      {
        "id": "spring-chapter-04-block-015",
        "kind": "heading",
        "content": "Controller마다 try-catch가 반복될 수 있습니다"
      },
      {
        "id": "spring-chapter-04-block-016",
        "kind": "code",
        "content": "[java]\ntry {\n    return ResponseEntity.ok(studyService.findById(id));\n} catch (StudyNotFoundException exception) {\n    return ResponseEntity.notFound().build();\n}"
      },
      {
        "id": "spring-chapter-04-block-017",
        "kind": "paragraph",
        "content": "이 코드를 모든 Controller에 반복하면 정상 요청 처리와 오류 변환 코드가 섞입니다. Spring MVC의 공통 예외 처리 기능으로 분리합니다."
      },
      {
        "id": "spring-chapter-04-block-018",
        "kind": "heading",
        "content": "04-2. 패키지 구조"
      },
      {
        "id": "spring-chapter-04-block-019",
        "kind": "paragraph",
        "content": "공통 코드는 `global` 아래에 둡니다."
      },
      {
        "id": "spring-chapter-04-block-020",
        "kind": "code",
        "content": "[text]\ncom.ducami.studymate.global\n├── exception\n│   ├── ApplicationException.java\n│   ├── GlobalExceptionHandler.java\n│   └── StatusCode.java\n└── response\n    ├── ApiResponse.java\n    └── ErrorResponse.java"
      },
      {
        "id": "spring-chapter-04-block-021",
        "kind": "paragraph",
        "content": "도메인 상태 코드와 예외는 해당 도메인 패키지에 둡니다."
      },
      {
        "id": "spring-chapter-04-block-022",
        "kind": "code",
        "content": "[text]\ncom.ducami.studymate.domain.study\n└── exception\n    ├── StudyNotFoundException.java\n    └── StudyStatusCode.java"
      },
      {
        "id": "spring-chapter-04-block-023",
        "kind": "heading",
        "content": "04-3. 상태 정보의 공통 계약"
      },
      {
        "id": "spring-chapter-04-block-024",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/global/exception/StatusCode.java"
      },
      {
        "id": "spring-chapter-04-block-025",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.global.exception;\n\nimport org.springframework.http.HttpStatus;\n\npublic interface StatusCode {\n\n    HttpStatus getHttpStatus();\n\n    String getCode();\n\n    String getMessage();\n}"
      },
      {
        "id": "spring-chapter-04-block-026",
        "kind": "paragraph",
        "content": "Study, Todo와 User 오류가 서로 다른 enum에 있어도 Handler는 `StatusCode` 타입으로 같은 메서드를 호출할 수 있습니다."
      },
      {
        "id": "spring-chapter-04-block-027",
        "kind": "paragraph",
        "content": "Interface는 구체적으로 값을 어떻게 보관할지 정하지 않습니다. 각 상태 코드 타입이 HTTP 상태, 애플리케이션 코드와 메시지를 제공해야 한다는 계약을 정의합니다."
      },
      {
        "id": "spring-chapter-04-block-028",
        "kind": "heading",
        "content": "04-4. StudyStatusCode 작성"
      },
      {
        "id": "spring-chapter-04-block-029",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.exception;\n\nimport com.ducami.studymate.global.exception.StatusCode;\nimport lombok.Getter;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.http.HttpStatus;\n\n@Getter\n@RequiredArgsConstructor\npublic enum StudyStatusCode implements StatusCode {\n\n    STUDY_NOT_FOUND(\n            HttpStatus.NOT_FOUND,\n            \"STUDY_404\",\n            \"스터디를 찾을 수 없습니다.\"\n    );\n\n    private final HttpStatus httpStatus;\n    private final String code;\n    private final String message;\n}"
      },
      {
        "id": "spring-chapter-04-block-030",
        "kind": "paragraph",
        "content": "하나의 오류에 필요한 정보를 한곳에 모읍니다."
      },
      {
        "id": "spring-chapter-04-block-031",
        "kind": "paragraph",
        "content": "| 정보 | 값 |\n| --- | --- |\n| HTTP 상태 | `404 Not Found` |\n| 애플리케이션 코드 | `STUDY_404` |\n| 사용자 메시지 | `스터디를 찾을 수 없습니다.` |"
      },
      {
        "id": "spring-chapter-04-block-032",
        "kind": "paragraph",
        "content": "`STUDY_404`는 HTTP 표준 상태 코드가 아닙니다. StudyMate가 오류 종류를 안정적으로 구분하기 위해 정의한 식별자입니다. 클라이언트는 변경될 수 있는 메시지 문자열보다 오류 코드를 기준으로 처리할 수 있습니다."
      },
      {
        "id": "spring-chapter-04-block-033",
        "kind": "paragraph",
        "content": "Todo도 같은 구조로 작성합니다."
      },
      {
        "id": "spring-chapter-04-block-034",
        "kind": "code",
        "content": "[java]\n@Getter\n@RequiredArgsConstructor\npublic enum TodoStatusCode implements StatusCode {\n\n    TODO_NOT_FOUND(\n            HttpStatus.NOT_FOUND,\n            \"TODO_404\",\n            \"할 일을 찾을 수 없습니다.\"\n    );\n\n    private final HttpStatus httpStatus;\n    private final String code;\n    private final String message;\n}"
      },
      {
        "id": "spring-chapter-04-block-035",
        "kind": "heading",
        "content": "04-5. ApplicationException 작성"
      },
      {
        "id": "spring-chapter-04-block-036",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/global/exception/ApplicationException.java"
      },
      {
        "id": "spring-chapter-04-block-037",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.global.exception;\n\nimport lombok.Getter;\n\n@Getter\npublic class ApplicationException extends RuntimeException {\n\n    private final StatusCode statusCode;\n\n    public ApplicationException(StatusCode statusCode) {\n        super(statusCode.getMessage());\n        this.statusCode = statusCode;\n    }\n}"
      },
      {
        "id": "spring-chapter-04-block-038",
        "kind": "paragraph",
        "content": "모든 도메인 예외가 공통 상태 정보를 갖도록 합니다."
      },
      {
        "id": "spring-chapter-04-block-039",
        "kind": "code",
        "content": "[text]\nRuntimeException\n└── ApplicationException\n    ├── StudyNotFoundException\n    ├── TodoNotFoundException\n    └── EmailAlreadyExistsException"
      },
      {
        "id": "spring-chapter-04-block-040",
        "kind": "paragraph",
        "content": "Spring의 일반적인 트랜잭션 기본 규칙에서는 `RuntimeException` 계열이 메서드 밖으로 전파되면 Rollback 대상이 됩니다. 예외를 HTTP로 변환하는 것과 트랜잭션 Rollback은 서로 다른 기능이지만, 같은 예외가 두 흐름에 영향을 줄 수 있습니다."
      },
      {
        "id": "spring-chapter-04-block-041",
        "kind": "heading",
        "content": "04-6. 도메인 예외 작성"
      },
      {
        "id": "spring-chapter-04-block-042",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.exception;\n\nimport com.ducami.studymate.global.exception.ApplicationException;\n\npublic class StudyNotFoundException\n        extends ApplicationException {\n\n    public StudyNotFoundException() {\n        super(StudyStatusCode.STUDY_NOT_FOUND);\n    }\n}"
      },
      {
        "id": "spring-chapter-04-block-043",
        "kind": "paragraph",
        "content": "Todo 예외도 작성합니다."
      },
      {
        "id": "spring-chapter-04-block-044",
        "kind": "code",
        "content": "[java]\npublic class TodoNotFoundException\n        extends ApplicationException {\n\n    public TodoNotFoundException() {\n        super(TodoStatusCode.TODO_NOT_FOUND);\n    }\n}"
      },
      {
        "id": "spring-chapter-04-block-045",
        "kind": "paragraph",
        "content": "Service의 기존 예외를 교체합니다."
      },
      {
        "id": "spring-chapter-04-block-046",
        "kind": "code",
        "content": "[java]\nprivate StudyEntity getStudy(Long id) {\n    return studyRepository.findById(id)\n            .orElseThrow(StudyNotFoundException::new);\n}"
      },
      {
        "id": "spring-chapter-04-block-047",
        "kind": "code",
        "content": "[java]\nprivate TodoEntity getTodo(Long studyId, Long todoId) {\n    return todoRepository.findByIdAndStudyId(todoId, studyId)\n            .orElseThrow(TodoNotFoundException::new);\n}"
      },
      {
        "id": "spring-chapter-04-block-048",
        "kind": "paragraph",
        "content": "예외 타입이 도메인 언어가 됩니다."
      },
      {
        "id": "spring-chapter-04-block-049",
        "kind": "heading",
        "content": "04-7. ErrorResponse 작성"
      },
      {
        "id": "spring-chapter-04-block-050",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/global/response/ErrorResponse.java"
      },
      {
        "id": "spring-chapter-04-block-051",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.global.response;\n\nimport com.ducami.studymate.global.exception.StatusCode;\nimport java.time.LocalDateTime;\nimport java.util.Map;\n\npublic record ErrorResponse(\n        String code,\n        String message,\n        Map<String, String> details,\n        LocalDateTime timestamp\n) {\n    public static ErrorResponse from(StatusCode statusCode) {\n        return new ErrorResponse(\n                statusCode.getCode(),\n                statusCode.getMessage(),\n                null,\n                LocalDateTime.now()\n        );\n    }\n\n    public static ErrorResponse validation(\n            String code,\n            String message,\n            Map<String, String> details\n    ) {\n        return new ErrorResponse(\n                code,\n                message,\n                details,\n                LocalDateTime.now()\n        );\n    }\n}"
      },
      {
        "id": "spring-chapter-04-block-052",
        "kind": "paragraph",
        "content": "오류 응답 예시는 다음과 같습니다."
      },
      {
        "id": "spring-chapter-04-block-053",
        "kind": "code",
        "content": "[json]\n{\n  \"code\": \"STUDY_404\",\n  \"message\": \"스터디를 찾을 수 없습니다.\",\n  \"details\": null,\n  \"timestamp\": \"2026-07-31T09:30:00\"\n}"
      },
      {
        "id": "spring-chapter-04-block-054",
        "kind": "paragraph",
        "content": "| 필드 | 역할 |\n| --- | --- |\n| `code` | 프로그램이 오류 종류를 구분하는 값 |\n| `message` | 사용자가 읽을 설명 |\n| `details` | 필드별 Validation 오류 같은 추가 정보 |\n| `timestamp` | 응답이 만들어진 시각 |"
      },
      {
        "id": "spring-chapter-04-block-055",
        "kind": "heading",
        "content": "04-8. 공통 성공 응답"
      },
      {
        "id": "spring-chapter-04-block-056",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/global/response/ApiResponse.java"
      },
      {
        "id": "spring-chapter-04-block-057",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.global.response;\n\npublic record ApiResponse<T>(\n        int status,\n        String message,\n        T data\n) {\n    public static <T> ApiResponse<T> success(\n            int status,\n            String message,\n            T data\n    ) {\n        return new ApiResponse<>(status, message, data);\n    }\n}"
      },
      {
        "id": "spring-chapter-04-block-058",
        "kind": "paragraph",
        "content": "`T`는 API마다 달라지는 데이터 타입을 대신합니다."
      },
      {
        "id": "spring-chapter-04-block-059",
        "kind": "paragraph",
        "content": "| 타입 | `data`에 들어가는 값 |\n| --- | --- |\n| `ApiResponse<StudyResponse>` | Study 상세 DTO |\n| `ApiResponse<List<StudySummaryResponse>>` | Study 목록 |\n| `ApiResponse<Long>` | 생성된 ID |\n| `ApiResponse<Void>` | 데이터 없는 성공 응답 |"
      },
      {
        "id": "spring-chapter-04-block-060",
        "kind": "paragraph",
        "content": "중첩 제네릭은 안쪽부터 읽습니다."
      },
      {
        "id": "spring-chapter-04-block-061",
        "kind": "code",
        "content": "[java]\nResponseEntity<ApiResponse<List<StudySummaryResponse>>>"
      },
      {
        "id": "spring-chapter-04-block-062",
        "kind": "paragraph",
        "content": "1. `List<StudySummaryResponse>`는 Study 요약 DTO 목록입니다.\n2. `ApiResponse<...>`는 그 목록을 `data`로 갖습니다.\n3. `ResponseEntity<...>`는 공통 응답을 HTTP Body에 담습니다."
      },
      {
        "id": "spring-chapter-04-block-063",
        "kind": "heading",
        "content": "04-9. 전역 예외 처리 흐름"
      },
      {
        "id": "spring-chapter-04-block-064",
        "kind": "paragraph",
        "content": "Controller나 Service에서 예외가 밖으로 전달되면 Spring MVC의 예외 해결 과정이 시작됩니다."
      },
      {
        "id": "spring-chapter-04-block-065",
        "kind": "code",
        "content": "[text]\nService에서 StudyNotFoundException 발생\n→ Controller 호출 흐름 밖으로 전파\n→ DispatcherServlet이 예외 처리기 탐색\n→ @ExceptionHandler(ApplicationException.class) 선택\n→ ErrorResponse 생성\n→ 404 JSON 응답"
      },
      {
        "id": "spring-chapter-04-block-066",
        "kind": "paragraph",
        "content": "`@RestControllerAdvice`는 여러 Controller에 공통 적용되는 Advice와 반환값을 HTTP Body로 직렬화하는 기능을 함께 제공합니다."
      },
      {
        "id": "spring-chapter-04-block-067",
        "kind": "heading",
        "content": "04-10. GlobalExceptionHandler 작성"
      },
      {
        "id": "spring-chapter-04-block-068",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/global/exception/GlobalExceptionHandler.java"
      },
      {
        "id": "spring-chapter-04-block-069",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.global.exception;\n\nimport com.ducami.studymate.global.response.ErrorResponse;\nimport java.util.LinkedHashMap;\nimport java.util.Map;\nimport org.springframework.context.support.DefaultMessageSourceResolvable;\nimport org.springframework.http.HttpStatus;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.web.bind.MethodArgumentNotValidException;\nimport org.springframework.web.bind.annotation.ExceptionHandler;\nimport org.springframework.web.bind.annotation.RestControllerAdvice;\n\n@RestControllerAdvice\npublic class GlobalExceptionHandler {\n\n    @ExceptionHandler(ApplicationException.class)\n    public ResponseEntity<ErrorResponse> handleApplicationException(\n            ApplicationException exception\n    ) {\n        StatusCode statusCode = exception.getStatusCode();\n\n        return ResponseEntity\n                .status(statusCode.getHttpStatus())\n                .body(ErrorResponse.from(statusCode));\n    }\n\n    @ExceptionHandler(MethodArgumentNotValidException.class)\n    public ResponseEntity<ErrorResponse> handleValidation(\n            MethodArgumentNotValidException exception\n    ) {\n        Map<String, String> details = new LinkedHashMap<>();\n\n        exception.getBindingResult()\n                .getFieldErrors()\n                .forEach(error -> details.putIfAbsent(\n                        error.getField(),\n                        error.getDefaultMessage()\n                ));\n\n        ErrorResponse response = ErrorResponse.validation(\n                \"GLOBAL_400\",\n                \"요청값이 올바르지 않습니다.\",\n                details\n        );\n\n        return ResponseEntity\n                .status(HttpStatus.BAD_REQUEST)\n                .body(response);\n    }\n}"
      },
      {
        "id": "spring-chapter-04-block-070",
        "kind": "paragraph",
        "content": "`LinkedHashMap`은 입력 순서를 유지합니다. 같은 필드에 여러 제약이 실패할 수 있으므로 `putIfAbsent()`로 첫 번째 메시지만 남기는 정책을 사용했습니다. 어떤 메시지를 우선할지는 프로젝트 정책으로 정합니다."
      },
      {
        "id": "spring-chapter-04-block-071",
        "kind": "heading",
        "content": "04-11. 성공 응답 적용"
      },
      {
        "id": "spring-chapter-04-block-072",
        "kind": "paragraph",
        "content": "목록 조회 예시입니다."
      },
      {
        "id": "spring-chapter-04-block-073",
        "kind": "code",
        "content": "[java]\n@GetMapping\npublic ResponseEntity<ApiResponse<List<StudySummaryResponse>>> findAll() {\n    List<StudySummaryResponse> studies = studyService.findAll();\n\n    ApiResponse<List<StudySummaryResponse>> response =\n            ApiResponse.success(\n                    HttpStatus.OK.value(),\n                    \"스터디 목록을 조회했습니다.\",\n                    studies\n            );\n\n    return ResponseEntity.ok(response);\n}"
      },
      {
        "id": "spring-chapter-04-block-074",
        "kind": "paragraph",
        "content": "생성 응답은 ID를 포함할 수 있습니다."
      },
      {
        "id": "spring-chapter-04-block-075",
        "kind": "code",
        "content": "[java]\n@PostMapping\npublic ResponseEntity<ApiResponse<Long>> create(\n        @Valid @RequestBody CreateStudyRequest request\n) {\n    Long studyId = studyService.create(request);\n\n    ApiResponse<Long> response = ApiResponse.success(\n            HttpStatus.CREATED.value(),\n            \"스터디를 생성했습니다.\",\n            studyId\n    );\n\n    return ResponseEntity\n            .status(HttpStatus.CREATED)\n            .body(response);\n}"
      },
      {
        "id": "spring-chapter-04-block-076",
        "kind": "paragraph",
        "content": "수정과 삭제에 공통 Body를 반드시 붙여야 하는 것은 아닙니다. `204 No Content`는 Body를 보내지 않는 상태 코드이므로, 공통 성공 Body 정책을 사용한다면 `200 OK`로 바꾸거나 `204`를 유지하고 Body를 비우는 식으로 규칙을 일관되게 정합니다."
      },
      {
        "id": "spring-chapter-04-block-077",
        "kind": "paragraph",
        "content": "이 과정에서는 조회와 생성에 공통 응답을 적용하고, 수정·삭제는 `204`를 유지하는 방식도 가능합니다. 중요한 것은 문서와 실제 응답이 일치하는 것입니다."
      },
      {
        "id": "spring-chapter-04-block-078",
        "kind": "heading",
        "content": "04-12. 정상·실패 응답 비교"
      },
      {
        "id": "spring-chapter-04-block-079",
        "kind": "paragraph",
        "content": "정상 상세 조회 예시입니다."
      },
      {
        "id": "spring-chapter-04-block-080",
        "kind": "code",
        "content": "[json]\n{\n  \"status\": 200,\n  \"message\": \"스터디를 조회했습니다.\",\n  \"data\": {\n    \"id\": 1,\n    \"title\": \"Spring Boot 스터디\",\n    \"content\": \"매주 월요일 진행\"\n  }\n}"
      },
      {
        "id": "spring-chapter-04-block-081",
        "kind": "paragraph",
        "content": "없는 Study 조회 예시입니다."
      },
      {
        "id": "spring-chapter-04-block-082",
        "kind": "code",
        "content": "[json]\n{\n  \"code\": \"STUDY_404\",\n  \"message\": \"스터디를 찾을 수 없습니다.\",\n  \"details\": null,\n  \"timestamp\": \"2026-07-31T09:30:00\"\n}"
      },
      {
        "id": "spring-chapter-04-block-083",
        "kind": "paragraph",
        "content": "Validation 실패 예시입니다."
      },
      {
        "id": "spring-chapter-04-block-084",
        "kind": "code",
        "content": "[json]\n{\n  \"code\": \"GLOBAL_400\",\n  \"message\": \"요청값이 올바르지 않습니다.\",\n  \"details\": {\n    \"title\": \"제목은 필수입니다.\"\n  },\n  \"timestamp\": \"2026-07-31T09:31:00\"\n}"
      },
      {
        "id": "spring-chapter-04-block-085",
        "kind": "heading",
        "content": "직접 확인하기"
      },
      {
        "id": "spring-chapter-04-block-086",
        "kind": "paragraph",
        "content": "다음 테스트를 작성합니다."
      },
      {
        "id": "spring-chapter-04-block-087",
        "kind": "paragraph",
        "content": "1. 없는 Study를 조회하면 `404`와 `STUDY_404`가 반환됩니다.\n2. 없는 Todo를 조회하면 `404`와 `TODO_404`가 반환됩니다.\n3. 공백 제목을 보내면 `400`과 `details.title`이 반환됩니다.\n4. 목록 조회의 성공 응답에 `status`, `message`, `data`가 존재합니다.\n5. Controller 코드에 도메인별 try-catch가 반복되지 않습니다."
      },
      {
        "id": "spring-chapter-04-block-088",
        "kind": "code",
        "content": "[bash]\n./gradlew test --tests '*GlobalExceptionHandlerTest'"
      },
      {
        "id": "spring-chapter-04-block-089",
        "kind": "heading",
        "content": "학습 확인"
      },
      {
        "id": "spring-chapter-04-block-090",
        "kind": "paragraph",
        "content": "- 사용자 정의 예외가 문자열 메시지만 있는 예외보다 의미를 잘 표현하는 이유는 무엇인가요?\n- `StatusCode` Interface가 여러 도메인 enum을 같은 방식으로 읽게 하는 원리를 설명할 수 있나요?\n- `ApiResponse<T>`에서 `T`가 어떤 역할을 하나요?\n- `@RestControllerAdvice`가 Controller 밖의 예외를 HTTP 응답으로 바꾸는 흐름을 설명할 수 있나요?"
      },
      {
        "id": "spring-chapter-04-block-091",
        "kind": "heading",
        "content": "다음 Chapter"
      },
      {
        "id": "spring-chapter-04-block-092",
        "kind": "paragraph",
        "content": "다음 Chapter에서는 User를 저장하고, 비밀번호를 원문이 아닌 해시로 보관한 뒤 이메일과 비밀번호를 검증하는 회원가입·로그인 기능을 구현합니다."
      },
      {
        "id": "spring-chapter-04-block-093",
        "kind": "heading",
        "content": "공식 참고 문서"
      },
      {
        "id": "spring-chapter-04-block-094",
        "kind": "paragraph",
        "content": "- [Spring MVC Controller Advice](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-advice.html)\n- [Spring MVC Exception Handler](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html)\n- [Spring MVC Validation](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-validation.html)\n- [Oracle Generic Types](https://docs.oracle.com/javase/tutorial/java/generics/types.html)"
      }
    ]
  },
  {
    "id": "spring-chapter-05",
    "bookId": "spring",
    "title": "Chapter 05. 회원가입과 로그인",
    "blocks": [
      {
        "id": "spring-chapter-05-block-001",
        "kind": "paragraph",
        "content": "지금까지 만든 API는 요청한 사용자를 구분하지 않습니다. 누구든 Study와 Todo를 만들고 수정할 수 있으므로 실제 서비스로 사용하기 어렵습니다. 먼저 User를 저장하고 입력한 이메일과 비밀번호가 올바른지 확인하는 기능을 구현합니다."
      },
      {
        "id": "spring-chapter-05-block-002",
        "kind": "paragraph",
        "content": "이번 Chapter에서는 JWT를 발급하지 않습니다. 비밀번호 저장 방식, 이메일 중복 검사와 로그인 검증을 먼저 이해한 뒤 Chapter 06에서 인증 정보를 다음 요청으로 전달합니다."
      },
      {
        "id": "spring-chapter-05-block-003",
        "kind": "heading",
        "content": "학습 목표"
      },
      {
        "id": "spring-chapter-05-block-004",
        "kind": "paragraph",
        "content": "- User Entity와 Repository를 설계합니다.\n- 비밀번호를 원문이 아닌 BCrypt 해시로 저장합니다.\n- 회원가입과 로그인 검증을 서로 다른 Service 책임으로 분리합니다.\n- Service의 사전 검증과 DB 제약을 함께 사용합니다."
      },
      {
        "id": "spring-chapter-05-block-005",
        "kind": "heading",
        "content": "05-1. 이번 Chapter의 API"
      },
      {
        "id": "spring-chapter-05-block-006",
        "kind": "paragraph",
        "content": "| 기능 | 메서드 | 경로 | 정상 상태 |\n| --- | --- | --- | --- |\n| 회원가입 | `POST` | `/api/v1/users/signup` | `201 Created` |\n| 로그인 | `POST` | `/api/v1/auth/login` | `200 OK` |"
      },
      {
        "id": "spring-chapter-05-block-007",
        "kind": "paragraph",
        "content": "회원가입은 새로운 User를 DB에 저장합니다. 로그인은 저장된 User를 조회해 이메일과 비밀번호를 검증합니다."
      },
      {
        "id": "spring-chapter-05-block-008",
        "kind": "paragraph",
        "content": "이번 Chapter에서 로그인에 성공하더라도 서버는 다음 요청까지 로그인 상태를 기억하지 않습니다. Chapter 06에서 Access Token을 발급해 해결합니다."
      },
      {
        "id": "spring-chapter-05-block-009",
        "kind": "heading",
        "content": "05-2. 비밀번호 처리 의존성 추가"
      },
      {
        "id": "spring-chapter-05-block-010",
        "kind": "paragraph",
        "content": "전체 Spring Security 필터를 아직 활성화하지 않고 비밀번호 처리 기능만 사용합니다."
      },
      {
        "id": "spring-chapter-05-block-011",
        "kind": "code",
        "content": "[groovy]\ndependencies {\n    implementation 'org.springframework.security:spring-security-crypto'\n}"
      },
      {
        "id": "spring-chapter-05-block-012",
        "kind": "paragraph",
        "content": "`spring-security-crypto`는 `PasswordEncoder`와 BCrypt 구현을 제공합니다. 웹 보안 자동 구성을 함께 켜지 않으므로 기존 API가 갑자기 로그인 화면이나 `401` 응답으로 막히지 않습니다."
      },
      {
        "id": "spring-chapter-05-block-013",
        "kind": "paragraph",
        "content": "Chapter 06에서 `spring-boot-starter-security`를 추가해 Security Filter Chain을 구성합니다."
      },
      {
        "id": "spring-chapter-05-block-014",
        "kind": "heading",
        "content": "05-3. User 테이블 설계"
      },
      {
        "id": "spring-chapter-05-block-015",
        "kind": "paragraph",
        "content": "| id | name | email | password | role |\n| ---: | --- | --- | --- | --- |\n| 1 | 홍길동 | `study@example.com` | `$2a$10$...` | `USER` |"
      },
      {
        "id": "spring-chapter-05-block-016",
        "kind": "paragraph",
        "content": "| 컬럼 | 의미 |\n| --- | --- |\n| `id` | User 식별자 |\n| `name` | 사용자 이름 |\n| `email` | 로그인에 사용할 고유 이메일 |\n| `password` | 원문이 아닌 비밀번호 해시 |\n| `role` | 사용자 권한 |"
      },
      {
        "id": "spring-chapter-05-block-017",
        "kind": "paragraph",
        "content": "필드 이름이 `password`여도 저장되는 값은 원문이 아니라 해시여야 합니다. 더 명시적으로 `passwordHash`라는 이름을 사용할 수도 있습니다. 어떤 이름을 사용하든 Request의 원문과 Entity의 저장값을 구분합니다."
      },
      {
        "id": "spring-chapter-05-block-018",
        "kind": "heading",
        "content": "05-4. UserRole enum"
      },
      {
        "id": "spring-chapter-05-block-019",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/user/enums/UserRole.java"
      },
      {
        "id": "spring-chapter-05-block-020",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.user.enums;\n\npublic enum UserRole {\n    USER\n}"
      },
      {
        "id": "spring-chapter-05-block-021",
        "kind": "paragraph",
        "content": "현재는 일반 사용자만 있지만 문자열 대신 enum을 사용해 가능한 권한 값을 제한합니다. Chapter 06에서는 이 값이 단순 표시용이 아니라 인가 판단에 사용됩니다."
      },
      {
        "id": "spring-chapter-05-block-022",
        "kind": "heading",
        "content": "05-5. UserEntity 작성"
      },
      {
        "id": "spring-chapter-05-block-023",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/user/entity/UserEntity.java"
      },
      {
        "id": "spring-chapter-05-block-024",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.user.entity;\n\nimport com.ducami.studymate.domain.user.enums.UserRole;\nimport jakarta.persistence.Column;\nimport jakarta.persistence.Entity;\nimport jakarta.persistence.EnumType;\nimport jakarta.persistence.Enumerated;\nimport jakarta.persistence.GeneratedValue;\nimport jakarta.persistence.GenerationType;\nimport jakarta.persistence.Id;\nimport jakarta.persistence.Table;\nimport lombok.AccessLevel;\nimport lombok.Getter;\nimport lombok.NoArgsConstructor;\n\n@Getter\n@Entity\n@Table(name = \"tb_users\")\n@NoArgsConstructor(access = AccessLevel.PROTECTED)\npublic class UserEntity {\n\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n\n    @Column(nullable = false, length = 50)\n    private String name;\n\n    @Column(\n            nullable = false,\n            unique = true,\n            length = 100\n    )\n    private String email;\n\n    @Column(nullable = false)\n    private String password;\n\n    @Enumerated(EnumType.STRING)\n    @Column(nullable = false, length = 20)\n    private UserRole role;\n\n    private UserEntity(\n            String name,\n            String email,\n            String password,\n            UserRole role\n    ) {\n        this.name = name;\n        this.email = email;\n        this.password = password;\n        this.role = role;\n    }\n\n    public static UserEntity create(\n            String name,\n            String email,\n            String encodedPassword\n    ) {\n        return new UserEntity(\n                name,\n                email,\n                encodedPassword,\n                UserRole.USER\n        );\n    }\n}"
      },
      {
        "id": "spring-chapter-05-block-025",
        "kind": "paragraph",
        "content": "응답이나 로그에서 `password` 필드를 출력하지 않습니다. Entity를 그대로 API 응답으로 반환하지 않는 가장 중요한 사례 중 하나입니다."
      },
      {
        "id": "spring-chapter-05-block-026",
        "kind": "heading",
        "content": "05-6. 이메일 Unique 제약"
      },
      {
        "id": "spring-chapter-05-block-027",
        "kind": "code",
        "content": "[java]\n@Column(nullable = false, unique = true)\nprivate String email;"
      },
      {
        "id": "spring-chapter-05-block-028",
        "kind": "paragraph",
        "content": "DB의 Unique 제약은 같은 이메일이 중복 저장되는 것을 최종적으로 막습니다. Service에서도 저장 전에 중복을 검사해 사용자에게 이해하기 쉬운 오류를 반환합니다."
      },
      {
        "id": "spring-chapter-05-block-029",
        "kind": "paragraph",
        "content": "| 검증 | 역할 |\n| --- | --- |\n| Service의 `existsByEmail()` | 저장 전에 중복을 확인하고 도메인 오류 제공 |\n| DB Unique 제약 | 동시에 들어온 요청에서도 최종 무결성 보호 |"
      },
      {
        "id": "spring-chapter-05-block-030",
        "kind": "paragraph",
        "content": "Service 검사만으로는 완전하지 않습니다. 두 요청이 동시에 중복이 없다고 확인한 뒤 저장을 시도할 수 있기 때문입니다. DB 제약이 마지막 보호 장치가 됩니다."
      },
      {
        "id": "spring-chapter-05-block-031",
        "kind": "heading",
        "content": "05-7. UserRepository 작성"
      },
      {
        "id": "spring-chapter-05-block-032",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/user/repository/UserRepository.java"
      },
      {
        "id": "spring-chapter-05-block-033",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.user.repository;\n\nimport com.ducami.studymate.domain.user.entity.UserEntity;\nimport java.util.Optional;\nimport org.springframework.data.jpa.repository.JpaRepository;\n\npublic interface UserRepository\n        extends JpaRepository<UserEntity, Long> {\n\n    boolean existsByEmail(String email);\n\n    Optional<UserEntity> findByEmail(String email);\n}"
      },
      {
        "id": "spring-chapter-05-block-034",
        "kind": "paragraph",
        "content": "존재 여부만 필요할 때는 `boolean`, 실제 User 데이터가 필요할 때는 `Optional<UserEntity>`를 반환합니다. Spring Data JPA가 메서드 이름을 분석해 이메일 조건 Query를 만듭니다."
      },
      {
        "id": "spring-chapter-05-block-035",
        "kind": "heading",
        "content": "05-8. 회원가입 DTO"
      },
      {
        "id": "spring-chapter-05-block-036",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/user/dto/request/SignupRequest.java"
      },
      {
        "id": "spring-chapter-05-block-037",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.user.dto.request;\n\nimport jakarta.validation.constraints.Email;\nimport jakarta.validation.constraints.NotBlank;\nimport jakarta.validation.constraints.Size;\n\npublic record SignupRequest(\n        @NotBlank(message = \"이름은 필수입니다.\")\n        @Size(max = 50, message = \"이름은 50자 이하여야 합니다.\")\n        String name,\n\n        @NotBlank(message = \"이메일은 필수입니다.\")\n        @Email(message = \"올바른 이메일 형식이 아닙니다.\")\n        String email,\n\n        @NotBlank(message = \"비밀번호는 필수입니다.\")\n        @Size(min = 8, max = 100,\n                message = \"비밀번호는 8자 이상 100자 이하여야 합니다.\")\n        String password\n) {\n}"
      },
      {
        "id": "spring-chapter-05-block-038",
        "kind": "paragraph",
        "content": "이 검증은 교육용 최소 기준입니다. 실제 서비스의 비밀번호 정책은 조직의 보안 요구와 사용자 경험을 함께 고려해 정해야 합니다."
      },
      {
        "id": "spring-chapter-05-block-039",
        "kind": "paragraph",
        "content": "응답 DTO에는 비밀번호를 넣지 않습니다."
      },
      {
        "id": "spring-chapter-05-block-040",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.user.dto.response;\n\nimport com.ducami.studymate.domain.user.entity.UserEntity;\nimport com.ducami.studymate.domain.user.enums.UserRole;\n\npublic record SignupResponse(\n        Long id,\n        String name,\n        String email,\n        UserRole role\n) {\n    public static SignupResponse from(UserEntity user) {\n        return new SignupResponse(\n                user.getId(),\n                user.getName(),\n                user.getEmail(),\n                user.getRole()\n        );\n    }\n}"
      },
      {
        "id": "spring-chapter-05-block-041",
        "kind": "heading",
        "content": "05-9. 비밀번호를 원문으로 저장하면 안 되는 이유"
      },
      {
        "id": "spring-chapter-05-block-042",
        "kind": "paragraph",
        "content": "DB에 원문 비밀번호가 저장되면 DB가 노출되는 순간 사용자의 비밀번호를 그대로 읽을 수 있습니다. 같은 비밀번호를 다른 서비스에서도 사용했다면 피해가 확장될 수 있습니다."
      },
      {
        "id": "spring-chapter-05-block-043",
        "kind": "paragraph",
        "content": "비밀번호 저장에서는 복호화가 목적이 아닙니다. 로그인 때 입력한 값이 저장된 값과 일치하는지 확인할 수 있으면 됩니다."
      },
      {
        "id": "spring-chapter-05-block-044",
        "kind": "paragraph",
        "content": "| 방식 | 특징 |\n| --- | --- |\n| 양방향 암호화 | 키가 있으면 원문으로 복호화 가능 |\n| 비밀번호 해시 | 원문 복원보다 입력값 검증이 목적 |"
      },
      {
        "id": "spring-chapter-05-block-045",
        "kind": "paragraph",
        "content": "`PasswordEncoder`는 비밀번호 저장을 위한 단방향 처리 Interface입니다."
      },
      {
        "id": "spring-chapter-05-block-046",
        "kind": "code",
        "content": "[java]\npasswordEncoder.encode(rawPassword);\npasswordEncoder.matches(rawPassword, encodedPassword);"
      },
      {
        "id": "spring-chapter-05-block-047",
        "kind": "paragraph",
        "content": "로그인에서 저장된 해시를 복호화하지 않습니다."
      },
      {
        "id": "spring-chapter-05-block-048",
        "kind": "heading",
        "content": "05-10. BCrypt의 특징"
      },
      {
        "id": "spring-chapter-05-block-049",
        "kind": "paragraph",
        "content": "`BCryptPasswordEncoder`는 무작위 Salt와 계산 비용을 적용해 저장용 해시를 만듭니다. 같은 원문을 두 번 `encode()`해도 결과 문자열이 달라질 수 있습니다."
      },
      {
        "id": "spring-chapter-05-block-050",
        "kind": "code",
        "content": "[text]\npractice-password-123\n→ $2a$10$ABC...\n\npractice-password-123\n→ $2a$10$XYZ..."
      },
      {
        "id": "spring-chapter-05-block-051",
        "kind": "paragraph",
        "content": "따라서 두 해시 문자열을 직접 비교하지 않습니다. `matches()`가 입력값과 저장된 해시 정보를 사용해 검증합니다."
      },
      {
        "id": "spring-chapter-05-block-052",
        "kind": "paragraph",
        "content": "실습에는 실제 개인 비밀번호를 사용하지 않습니다. `practice-password-123`처럼 교육용 가상 값을 사용합니다."
      },
      {
        "id": "spring-chapter-05-block-053",
        "kind": "heading",
        "content": "05-11. PasswordEncoder Bean 등록"
      },
      {
        "id": "spring-chapter-05-block-054",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/global/config/PasswordConfig.java"
      },
      {
        "id": "spring-chapter-05-block-055",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.global.config;\n\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\nimport org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;\nimport org.springframework.security.crypto.password.PasswordEncoder;\n\n@Configuration\npublic class PasswordConfig {\n\n    @Bean\n    public PasswordEncoder passwordEncoder() {\n        return new BCryptPasswordEncoder();\n    }\n}"
      },
      {
        "id": "spring-chapter-05-block-056",
        "kind": "paragraph",
        "content": "Service가 `new BCryptPasswordEncoder()`로 구현체를 직접 만들지 않고 `PasswordEncoder` Interface를 주입받습니다."
      },
      {
        "id": "spring-chapter-05-block-057",
        "kind": "code",
        "content": "[java]\nprivate final PasswordEncoder passwordEncoder;"
      },
      {
        "id": "spring-chapter-05-block-058",
        "kind": "paragraph",
        "content": "어떤 구현체를 사용할지는 설정이 결정하고, Service는 `encode()`와 `matches()`라는 계약에 의존합니다."
      },
      {
        "id": "spring-chapter-05-block-059",
        "kind": "heading",
        "content": "05-12. User 상태 코드와 예외"
      },
      {
        "id": "spring-chapter-05-block-060",
        "kind": "paragraph",
        "content": "Chapter 04의 구조를 이어 사용합니다."
      },
      {
        "id": "spring-chapter-05-block-061",
        "kind": "code",
        "content": "[java]\n@Getter\n@RequiredArgsConstructor\npublic enum UserStatusCode implements StatusCode {\n\n    EMAIL_ALREADY_EXISTS(\n            HttpStatus.CONFLICT,\n            \"USER_409\",\n            \"이미 사용 중인 이메일입니다.\"\n    ),\n    USER_NOT_FOUND(\n            HttpStatus.NOT_FOUND,\n            \"USER_404\",\n            \"사용자를 찾을 수 없습니다.\"\n    ),\n    INVALID_CREDENTIALS(\n            HttpStatus.UNAUTHORIZED,\n            \"AUTH_401\",\n            \"이메일 또는 비밀번호가 올바르지 않습니다.\"\n    );\n\n    private final HttpStatus httpStatus;\n    private final String code;\n    private final String message;\n}"
      },
      {
        "id": "spring-chapter-05-block-062",
        "kind": "paragraph",
        "content": "로그인 실패에서 이메일 존재 여부와 비밀번호 오류를 서로 다른 메시지로 공개하면 계정 존재 여부를 추측하는 데 이용될 수 있습니다. 외부 응답은 같은 `INVALID_CREDENTIALS`로 처리하고, 내부 로그는 민감 정보가 노출되지 않는 범위에서 원인을 구분할 수 있습니다."
      },
      {
        "id": "spring-chapter-05-block-063",
        "kind": "heading",
        "content": "05-13. 회원가입 Service"
      },
      {
        "id": "spring-chapter-05-block-064",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/user/service/UserService.java"
      },
      {
        "id": "spring-chapter-05-block-065",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.user.service;\n\nimport com.ducami.studymate.domain.user.dto.request.SignupRequest;\nimport com.ducami.studymate.domain.user.dto.response.SignupResponse;\nimport com.ducami.studymate.domain.user.entity.UserEntity;\nimport com.ducami.studymate.domain.user.exception.EmailAlreadyExistsException;\nimport com.ducami.studymate.domain.user.repository.UserRepository;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.security.crypto.password.PasswordEncoder;\nimport org.springframework.stereotype.Service;\nimport org.springframework.transaction.annotation.Transactional;\n\n@Service\n@RequiredArgsConstructor\npublic class UserService {\n\n    private final UserRepository userRepository;\n    private final PasswordEncoder passwordEncoder;\n\n    @Transactional\n    public SignupResponse signup(SignupRequest request) {\n        if (userRepository.existsByEmail(request.email())) {\n            throw new EmailAlreadyExistsException();\n        }\n\n        String encodedPassword = passwordEncoder.encode(\n                request.password()\n        );\n\n        UserEntity user = UserEntity.create(\n                request.name(),\n                request.email(),\n                encodedPassword\n        );\n\n        return SignupResponse.from(userRepository.save(user));\n    }\n}"
      },
      {
        "id": "spring-chapter-05-block-066",
        "kind": "paragraph",
        "content": "원문 비밀번호는 Request를 처리하는 동안만 사용하고, Entity에는 `encodedPassword`를 전달합니다."
      },
      {
        "id": "spring-chapter-05-block-067",
        "kind": "heading",
        "content": "05-14. 회원가입 Controller"
      },
      {
        "id": "spring-chapter-05-block-068",
        "kind": "code",
        "content": "[java]\n@RestController\n@RequestMapping(\"/api/v1/users\")\n@RequiredArgsConstructor\npublic class UserController {\n\n    private final UserService userService;\n\n    @PostMapping(\"/signup\")\n    public ResponseEntity<ApiResponse<SignupResponse>> signup(\n            @Valid @RequestBody SignupRequest request\n    ) {\n        SignupResponse data = userService.signup(request);\n\n        return ResponseEntity\n                .status(HttpStatus.CREATED)\n                .body(ApiResponse.success(\n                        HttpStatus.CREATED.value(),\n                        \"회원가입에 성공했습니다.\",\n                        data\n                ));\n    }\n}"
      },
      {
        "id": "spring-chapter-05-block-069",
        "kind": "paragraph",
        "content": "DB를 직접 확인했을 때 `password` 컬럼에 원문이 아니라 BCrypt 해시가 저장되어야 합니다."
      },
      {
        "id": "spring-chapter-05-block-070",
        "kind": "heading",
        "content": "05-15. 로그인 요청 DTO"
      },
      {
        "id": "spring-chapter-05-block-071",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/auth/dto/request/LoginRequest.java"
      },
      {
        "id": "spring-chapter-05-block-072",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.auth.dto.request;\n\nimport jakarta.validation.constraints.Email;\nimport jakarta.validation.constraints.NotBlank;\n\npublic record LoginRequest(\n        @NotBlank(message = \"이메일은 필수입니다.\")\n        @Email(message = \"올바른 이메일 형식이 아닙니다.\")\n        String email,\n\n        @NotBlank(message = \"비밀번호는 필수입니다.\")\n        String password\n) {\n}"
      },
      {
        "id": "spring-chapter-05-block-073",
        "kind": "paragraph",
        "content": "이번 Chapter의 로그인 응답은 검증 성공 여부를 확인할 최소 정보만 반환합니다. Chapter 06에서 Access Token 응답으로 교체합니다."
      },
      {
        "id": "spring-chapter-05-block-074",
        "kind": "code",
        "content": "[java]\npublic record LoginResponse(\n        Long userId,\n        String name,\n        String email,\n        UserRole role\n) {\n    public static LoginResponse from(UserEntity user) {\n        return new LoginResponse(\n                user.getId(),\n                user.getName(),\n                user.getEmail(),\n                user.getRole()\n        );\n    }\n}"
      },
      {
        "id": "spring-chapter-05-block-075",
        "kind": "heading",
        "content": "05-16. AuthService 로그인 검증"
      },
      {
        "id": "spring-chapter-05-block-076",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/domain/auth/service/AuthService.java"
      },
      {
        "id": "spring-chapter-05-block-077",
        "kind": "code",
        "content": "[java]\n@Service\n@RequiredArgsConstructor\n@Transactional(readOnly = true)\npublic class AuthService {\n\n    private final UserRepository userRepository;\n    private final PasswordEncoder passwordEncoder;\n\n    public LoginResponse login(LoginRequest request) {\n        UserEntity user = userRepository.findByEmail(request.email())\n                .orElseThrow(InvalidCredentialsException::new);\n\n        if (!passwordEncoder.matches(\n                request.password(),\n                user.getPassword()\n        )) {\n            throw new InvalidCredentialsException();\n        }\n\n        return LoginResponse.from(user);\n    }\n}"
      },
      {
        "id": "spring-chapter-05-block-078",
        "kind": "paragraph",
        "content": "로그인 순서는 다음과 같습니다."
      },
      {
        "id": "spring-chapter-05-block-079",
        "kind": "code",
        "content": "[text]\n이메일로 User 조회\n→ User가 없으면 인증 실패\n→ matches(입력 원문, 저장 해시)\n→ 일치하지 않으면 인증 실패\n→ 일치하면 로그인 성공 응답"
      },
      {
        "id": "spring-chapter-05-block-080",
        "kind": "heading",
        "content": "05-17. AuthController 연결"
      },
      {
        "id": "spring-chapter-05-block-081",
        "kind": "code",
        "content": "[java]\n@RestController\n@RequestMapping(\"/api/v1/auth\")\n@RequiredArgsConstructor\npublic class AuthController {\n\n    private final AuthService authService;\n\n    @PostMapping(\"/login\")\n    public ResponseEntity<ApiResponse<LoginResponse>> login(\n            @Valid @RequestBody LoginRequest request\n    ) {\n        LoginResponse data = authService.login(request);\n\n        return ResponseEntity.ok(ApiResponse.success(\n                HttpStatus.OK.value(),\n                \"로그인 정보가 확인되었습니다.\",\n                data\n        ));\n    }\n}"
      },
      {
        "id": "spring-chapter-05-block-082",
        "kind": "paragraph",
        "content": "로그인 성공 후 다음 요청에서 사용자를 식별할 방법은 아직 없습니다. 이 한계를 직접 확인한 뒤 Token을 추가합니다."
      },
      {
        "id": "spring-chapter-05-block-083",
        "kind": "heading",
        "content": "직접 확인하기"
      },
      {
        "id": "spring-chapter-05-block-084",
        "kind": "paragraph",
        "content": "1. 교육용 이메일과 비밀번호로 회원가입합니다.\n2. DB의 비밀번호가 원문과 다른 해시인지 확인합니다.\n3. 같은 비밀번호로 사용자를 두 명 만들고 해시 문자열이 다른지 확인합니다.\n4. `matches()`로 두 사용자의 로그인이 정상 처리되는지 확인합니다.\n5. 같은 이메일로 다시 가입하면 `409 USER_409`가 반환되는지 확인합니다.\n6. 없는 이메일과 잘못된 비밀번호 모두 `401 AUTH_401`로 처리되는지 확인합니다.\n7. 로그인 성공 후 별도 인증 정보 없이 Study 생성 요청을 보냈을 때 서버가 요청자를 알 수 없는 문제를 정리합니다."
      },
      {
        "id": "spring-chapter-05-block-085",
        "kind": "code",
        "content": "[bash]\n./gradlew test --tests '*AuthControllerTest'"
      },
      {
        "id": "spring-chapter-05-block-086",
        "kind": "heading",
        "content": "학습 확인"
      },
      {
        "id": "spring-chapter-05-block-087",
        "kind": "paragraph",
        "content": "- 비밀번호를 DB에 원문으로 저장하면 어떤 문제가 생기나요?\n- BCrypt 해시 문자열끼리 직접 비교하지 않고 `matches()`를 사용하는 이유는 무엇인가요?\n- Service 중복 검사와 DB Unique 제약이 각각 필요한 이유를 설명할 수 있나요?\n- 로그인 요청이 성공해도 다음 HTTP 요청의 사용자를 자동으로 알 수 없는 이유는 무엇인가요?"
      },
      {
        "id": "spring-chapter-05-block-088",
        "kind": "heading",
        "content": "다음 Chapter"
      },
      {
        "id": "spring-chapter-05-block-089",
        "kind": "paragraph",
        "content": "다음 Chapter에서는 로그인 성공 시 JWT Access Token을 발급하고, 클라이언트가 이후 요청마다 `Authorization` Header로 전달하도록 구성합니다."
      },
      {
        "id": "spring-chapter-05-block-090",
        "kind": "heading",
        "content": "공식 참고 문서"
      },
      {
        "id": "spring-chapter-05-block-091",
        "kind": "paragraph",
        "content": "- [Spring Security Password Storage](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html)\n- [Spring Security PasswordEncoder](https://docs.spring.io/spring-security/reference/servlet/authentication/passwords/index.html)\n- [Spring Data JPA Query Methods](https://docs.spring.io/spring-data/jpa/reference/repositories/query-methods-details.html)"
      }
    ]
  },
  {
    "id": "spring-chapter-06",
    "bookId": "spring",
    "title": "Chapter 06. JWT와 Spring Security",
    "blocks": [
      {
        "id": "spring-chapter-06-block-001",
        "kind": "paragraph",
        "content": "Chapter 05에서는 한 번의 로그인 요청 안에서 이메일과 비밀번호를 검증했습니다. 그러나 다음 요청이 들어오면 서버는 그 요청을 보낸 사람이 방금 로그인한 사용자와 같은 사람인지 알 수 없습니다."
      },
      {
        "id": "spring-chapter-06-block-002",
        "kind": "paragraph",
        "content": "HTTP 요청은 각각 독립적입니다. 이번 Chapter에서는 로그인 성공 시 JWT Access Token을 발급하고, 이후 요청마다 Token을 검증해 현재 사용자의 인증 정보를 만듭니다. 그다음 Study 작성자와 Todo 작성자를 기준으로 수정·삭제 권한을 확인합니다."
      },
      {
        "id": "spring-chapter-06-block-003",
        "kind": "heading",
        "content": "학습 목표"
      },
      {
        "id": "spring-chapter-06-block-004",
        "kind": "paragraph",
        "content": "- 인증과 인가를 구분합니다.\n- JWT Access Token을 생성하고 검증합니다.\n- Security Filter Chain에서 매 요청의 사용자를 인증합니다.\n- `SecurityContext`와 `@AuthenticationPrincipal`을 연결합니다.\n- 작성자가 아닌 사용자의 변경 요청을 `403 Forbidden`으로 차단합니다."
      },
      {
        "id": "spring-chapter-06-block-005",
        "kind": "heading",
        "content": "06-1. 인증과 인가"
      },
      {
        "id": "spring-chapter-06-block-006",
        "kind": "heading",
        "content": "인증, Authentication"
      },
      {
        "id": "spring-chapter-06-block-007",
        "kind": "paragraph",
        "content": "요청한 사용자가 누구인지 확인합니다. 이메일·비밀번호 검증, JWT 서명과 만료 검증, Token의 사용자 ID로 User를 조회하는 과정이 포함됩니다."
      },
      {
        "id": "spring-chapter-06-block-008",
        "kind": "heading",
        "content": "인가, Authorization"
      },
      {
        "id": "spring-chapter-06-block-009",
        "kind": "paragraph",
        "content": "인증된 사용자가 요청한 작업을 수행할 권한이 있는지 판단합니다. 로그인한 사용자인지, 해당 Study의 작성자인지, 관리자 권한이 있는지 확인합니다."
      },
      {
        "id": "spring-chapter-06-block-010",
        "kind": "code",
        "content": "[text]\nJWT로 사용자 1임을 확인\n→ 인증\n\nStudy 10의 owner도 사용자 1인지 확인\n→ 인가"
      },
      {
        "id": "spring-chapter-06-block-011",
        "kind": "paragraph",
        "content": "인증에 성공했다고 모든 리소스를 수정할 수 있는 것은 아닙니다."
      },
      {
        "id": "spring-chapter-06-block-012",
        "kind": "heading",
        "content": "06-2. 의존성 추가"
      },
      {
        "id": "spring-chapter-06-block-013",
        "kind": "paragraph",
        "content": "Chapter 05의 `spring-security-crypto` 대신 전체 Security Starter를 사용합니다."
      },
      {
        "id": "spring-chapter-06-block-014",
        "kind": "code",
        "content": "[groovy]\ndependencies {\n    implementation 'org.springframework.boot:spring-boot-starter-security'\n    testImplementation 'org.springframework.security:spring-security-test'\n\n    implementation 'io.jsonwebtoken:jjwt-api:0.12.6'\n    runtimeOnly 'io.jsonwebtoken:jjwt-impl:0.12.6'\n    runtimeOnly 'io.jsonwebtoken:jjwt-jackson:0.12.6'\n}"
      },
      {
        "id": "spring-chapter-06-block-015",
        "kind": "paragraph",
        "content": "| 의존성 | 역할 |\n| --- | --- |\n| `spring-boot-starter-security` | Security Filter Chain과 인증·인가 기반 |\n| `spring-security-test` | 인증된 사용자 요청 테스트 지원 |\n| `jjwt-api` | 코드에서 사용하는 JWT 공개 API |\n| `jjwt-impl` | 실행 시 실제 구현 |\n| `jjwt-jackson` | JSON Claim 직렬화와 역직렬화 |"
      },
      {
        "id": "spring-chapter-06-block-016",
        "kind": "paragraph",
        "content": "전체 의존성은 다음 명령으로 확인할 수 있습니다."
      },
      {
        "id": "spring-chapter-06-block-017",
        "kind": "code",
        "content": "[bash]\n./gradlew dependencies --configuration runtimeClasspath"
      },
      {
        "id": "spring-chapter-06-block-018",
        "kind": "heading",
        "content": "06-3. JWT 설정"
      },
      {
        "id": "spring-chapter-06-block-019",
        "kind": "paragraph",
        "content": "`application.yaml`에 설정을 추가합니다."
      },
      {
        "id": "spring-chapter-06-block-020",
        "kind": "code",
        "content": "[yaml]\njwt:\n  issuer: studymate\n  secret: ${JWT_SECRET}\n  access-token-expiration: 1800000"
      },
      {
        "id": "spring-chapter-06-block-021",
        "kind": "paragraph",
        "content": "| 설정 | 의미 |\n| --- | --- |\n| `issuer` | Token 발급자 |\n| `secret` | 서명 생성과 검증에 사용할 키 재료 |\n| `access-token-expiration` | Access Token 유효 시간, 밀리초 |"
      },
      {
        "id": "spring-chapter-06-block-022",
        "kind": "paragraph",
        "content": "`1800000`밀리초는 30분입니다."
      },
      {
        "id": "spring-chapter-06-block-023",
        "kind": "paragraph",
        "content": "기본값은 로컬 실습용입니다. 실제 배포 Secret은 충분히 긴 무작위 값을 환경변수나 비밀 관리 시스템으로 주입하고 Git 저장소, 위키나 프론트엔드 코드에 기록하지 않습니다."
      },
      {
        "id": "spring-chapter-06-block-024",
        "kind": "heading",
        "content": "06-4. `@ConfigurationProperties`"
      },
      {
        "id": "spring-chapter-06-block-025",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/global/security/JwtProperties.java"
      },
      {
        "id": "spring-chapter-06-block-026",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.global.security;\n\nimport org.springframework.boot.context.properties.ConfigurationProperties;\n\n@ConfigurationProperties(prefix = \"jwt\")\npublic record JwtProperties(\n        String issuer,\n        String secret,\n        long accessTokenExpiration\n) {\n}"
      },
      {
        "id": "spring-chapter-06-block-027",
        "kind": "paragraph",
        "content": "설정 클래스를 활성화합니다."
      },
      {
        "id": "spring-chapter-06-block-028",
        "kind": "code",
        "content": "[java]\n@EnableConfigurationProperties(JwtProperties.class)\n@Configuration\npublic class SecurityConfig {\n}"
      },
      {
        "id": "spring-chapter-06-block-029",
        "kind": "paragraph",
        "content": "문자열 설정을 타입이 있는 객체로 묶으면 키와 타입을 한곳에서 관리할 수 있습니다."
      },
      {
        "id": "spring-chapter-06-block-030",
        "kind": "heading",
        "content": "06-5. JWT 구조"
      },
      {
        "id": "spring-chapter-06-block-031",
        "kind": "paragraph",
        "content": "JWT는 Claim 집합을 표현하는 표준입니다. 이 과정에서는 서명된 JWT, 즉 JWS 형태의 Access Token을 사용합니다."
      },
      {
        "id": "spring-chapter-06-block-032",
        "kind": "paragraph",
        "content": "Compact Token은 일반적으로 점으로 구분된 세 부분입니다."
      },
      {
        "id": "spring-chapter-06-block-033",
        "kind": "code",
        "content": "[text]\nheader.payload.signature"
      },
      {
        "id": "spring-chapter-06-block-034",
        "kind": "heading",
        "content": "Header"
      },
      {
        "id": "spring-chapter-06-block-035",
        "kind": "paragraph",
        "content": "Token 종류와 서명 알고리즘 정보를 담습니다."
      },
      {
        "id": "spring-chapter-06-block-036",
        "kind": "heading",
        "content": "Payload"
      },
      {
        "id": "spring-chapter-06-block-037",
        "kind": "paragraph",
        "content": "Claim을 담습니다."
      },
      {
        "id": "spring-chapter-06-block-038",
        "kind": "paragraph",
        "content": "| Claim | 저장할 정보 |\n| --- | --- |\n| `sub` | 사용자 ID |\n| `email` | 사용자 이메일 |\n| `authority` | 사용자 권한 |\n| `iss` | 발급자 |\n| `iat` | 발급 시각 |\n| `exp` | 만료 시각 |"
      },
      {
        "id": "spring-chapter-06-block-039",
        "kind": "heading",
        "content": "Signature"
      },
      {
        "id": "spring-chapter-06-block-040",
        "kind": "paragraph",
        "content": "Header와 Payload가 발급 후 변경되지 않았는지 서버 키로 검증할 수 있게 합니다."
      },
      {
        "id": "spring-chapter-06-block-041",
        "kind": "paragraph",
        "content": "서명은 암호화가 아닙니다. Payload는 Base64URL 디코딩으로 내용을 볼 수 있으므로 비밀번호, DB 비밀번호나 API Secret을 넣지 않습니다."
      },
      {
        "id": "spring-chapter-06-block-042",
        "kind": "heading",
        "content": "06-6. Token 타입 분리"
      },
      {
        "id": "spring-chapter-06-block-043",
        "kind": "paragraph",
        "content": "내부 Token 생성 결과입니다."
      },
      {
        "id": "spring-chapter-06-block-044",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.global.security;\n\npublic record JwtToken(String accessToken) {\n}"
      },
      {
        "id": "spring-chapter-06-block-045",
        "kind": "paragraph",
        "content": "외부 API 응답 DTO입니다."
      },
      {
        "id": "spring-chapter-06-block-046",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.auth.dto.response;\n\nimport com.ducami.studymate.global.security.JwtToken;\n\npublic record TokenResponse(String accessToken) {\n\n    public static TokenResponse from(JwtToken token) {\n        return new TokenResponse(token.accessToken());\n    }\n}"
      },
      {
        "id": "spring-chapter-06-block-047",
        "kind": "paragraph",
        "content": "현재 필드는 같지만 내부 생성 결과와 외부 API 계약의 책임을 분리합니다. 이후 Refresh Token이나 만료 시간이 추가될 때 변경 범위를 나누기 쉽습니다."
      },
      {
        "id": "spring-chapter-06-block-048",
        "kind": "heading",
        "content": "06-7. JwtProvider 작성"
      },
      {
        "id": "spring-chapter-06-block-049",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/global/security/JwtProvider.java"
      },
      {
        "id": "spring-chapter-06-block-050",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.global.security;\n\nimport com.ducami.studymate.domain.user.entity.UserEntity;\nimport io.jsonwebtoken.Claims;\nimport io.jsonwebtoken.Jwts;\nimport io.jsonwebtoken.security.Keys;\nimport java.nio.charset.StandardCharsets;\nimport java.util.Date;\nimport javax.crypto.SecretKey;\nimport org.springframework.stereotype.Component;\n\n@Component\npublic class JwtProvider {\n\n    private final JwtProperties properties;\n    private final SecretKey key;\n\n    public JwtProvider(JwtProperties properties) {\n        this.properties = properties;\n        this.key = Keys.hmacShaKeyFor(\n                properties.secret()\n                        .getBytes(StandardCharsets.UTF_8)\n        );\n    }\n\n    public JwtToken generateToken(UserEntity user) {\n        long now = System.currentTimeMillis();\n        Date issuedAt = new Date(now);\n        Date expiration = new Date(\n                now + properties.accessTokenExpiration()\n        );\n\n        String accessToken = Jwts.builder()\n                .issuer(properties.issuer())\n                .subject(String.valueOf(user.getId()))\n                .claim(\"email\", user.getEmail())\n                .claim(\"authority\", user.getRole().name())\n                .issuedAt(issuedAt)\n                .expiration(expiration)\n                .signWith(key)\n                .compact();\n\n        return new JwtToken(accessToken);\n    }\n\n    public Claims parse(String token) {\n        return Jwts.parser()\n                .verifyWith(key)\n                .requireIssuer(properties.issuer())\n                .build()\n                .parseSignedClaims(token)\n                .getPayload();\n    }\n\n    public Long getUserId(String token) {\n        return Long.valueOf(parse(token).getSubject());\n    }\n}"
      },
      {
        "id": "spring-chapter-06-block-051",
        "kind": "paragraph",
        "content": "`JwtProvider`는 Token 생성, 서명과 만료 검증, Claim 읽기와 사용자 ID 추출을 담당합니다. Controller가 JWT Library를 직접 다루지 않고 AuthService와 Filter가 Provider를 공유합니다."
      },
      {
        "id": "spring-chapter-06-block-052",
        "kind": "paragraph",
        "content": "Secret 길이가 알고리즘 요구보다 짧으면 JJWT가 Token 생성을 거부할 수 있습니다. 로컬 기본값도 최소 길이를 충족하도록 두고 운영 환경에서는 별도 Secret을 주입합니다."
      },
      {
        "id": "spring-chapter-06-block-053",
        "kind": "heading",
        "content": "06-8. 로그인 응답을 Token으로 변경"
      },
      {
        "id": "spring-chapter-06-block-054",
        "kind": "paragraph",
        "content": "Chapter 05의 `AuthService.login()` 마지막 부분을 바꿉니다."
      },
      {
        "id": "spring-chapter-06-block-055",
        "kind": "code",
        "content": "[java]\nprivate final JwtProvider jwtProvider;\n\npublic TokenResponse login(LoginRequest request) {\n    UserEntity user = userRepository.findByEmail(request.email())\n            .orElseThrow(InvalidCredentialsException::new);\n\n    if (!passwordEncoder.matches(\n            request.password(),\n            user.getPassword()\n    )) {\n        throw new InvalidCredentialsException();\n    }\n\n    return TokenResponse.from(jwtProvider.generateToken(user));\n}"
      },
      {
        "id": "spring-chapter-06-block-056",
        "kind": "paragraph",
        "content": "응답 예시입니다."
      },
      {
        "id": "spring-chapter-06-block-057",
        "kind": "code",
        "content": "[json]\n{\n  \"status\": 200,\n  \"message\": \"로그인에 성공했습니다.\",\n  \"data\": {\n    \"accessToken\": \"eyJ...\"\n  }\n}"
      },
      {
        "id": "spring-chapter-06-block-058",
        "kind": "paragraph",
        "content": "클라이언트는 이후 요청 Header에 Token을 전달합니다."
      },
      {
        "id": "spring-chapter-06-block-059",
        "kind": "code",
        "content": "[http]\nAuthorization: Bearer eyJ..."
      },
      {
        "id": "spring-chapter-06-block-060",
        "kind": "paragraph",
        "content": "`Bearer` 뒤에는 공백 한 칸이 필요합니다."
      },
      {
        "id": "spring-chapter-06-block-061",
        "kind": "heading",
        "content": "06-9. Filter가 필요한 이유"
      },
      {
        "id": "spring-chapter-06-block-062",
        "kind": "paragraph",
        "content": "모든 Controller에서 Header를 직접 읽고 Token을 검사하면 인증 코드가 반복됩니다. Servlet Filter는 Controller보다 먼저 모든 요청을 처리할 수 있습니다."
      },
      {
        "id": "spring-chapter-06-block-063",
        "kind": "code",
        "content": "[text]\n클라이언트 요청\n→ Spring Security Filter Chain\n→ JWT Filter\n→ DispatcherServlet\n→ Controller"
      },
      {
        "id": "spring-chapter-06-block-064",
        "kind": "paragraph",
        "content": "JWT Filter는 다음 순서로 동작합니다."
      },
      {
        "id": "spring-chapter-06-block-065",
        "kind": "paragraph",
        "content": "1. `Authorization` Header를 읽습니다.\n2. `Bearer `로 시작하는지 확인합니다.\n3. Token 문자열을 추출합니다.\n4. 서명, 발급자와 만료를 검증합니다.\n5. `sub`에서 사용자 ID를 읽습니다.\n6. DB에서 User를 조회합니다.\n7. 현재 사용자를 나타내는 Principal을 만듭니다.\n8. `Authentication`을 생성합니다.\n9. `SecurityContext`에 저장합니다.\n10. 다음 Filter로 요청을 전달합니다."
      },
      {
        "id": "spring-chapter-06-block-066",
        "kind": "heading",
        "content": "06-10. UserPrincipal 작성"
      },
      {
        "id": "spring-chapter-06-block-067",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/global/security/UserPrincipal.java"
      },
      {
        "id": "spring-chapter-06-block-068",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.global.security;\n\nimport com.ducami.studymate.domain.user.entity.UserEntity;\nimport java.util.List;\nimport org.springframework.security.core.GrantedAuthority;\nimport org.springframework.security.core.authority.SimpleGrantedAuthority;\n\npublic record UserPrincipal(\n        Long userId,\n        String email,\n        List<GrantedAuthority> authorities\n) {\n    public static UserPrincipal from(UserEntity user) {\n        return new UserPrincipal(\n                user.getId(),\n                user.getEmail(),\n                List.of(new SimpleGrantedAuthority(\n                        \"ROLE_\" + user.getRole().name()\n                ))\n        );\n    }\n}"
      },
      {
        "id": "spring-chapter-06-block-069",
        "kind": "paragraph",
        "content": "`principal`은 현재 사용자를 나타내는 객체이고 `authorities`는 사용자가 가진 권한입니다."
      },
      {
        "id": "spring-chapter-06-block-070",
        "kind": "heading",
        "content": "06-11. JwtAuthenticationFilter 작성"
      },
      {
        "id": "spring-chapter-06-block-071",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/global/security/JwtAuthenticationFilter.java"
      },
      {
        "id": "spring-chapter-06-block-072",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.global.security;\n\nimport com.ducami.studymate.domain.user.entity.UserEntity;\nimport com.ducami.studymate.domain.user.exception.UserNotFoundException;\nimport com.ducami.studymate.domain.user.repository.UserRepository;\nimport io.jsonwebtoken.JwtException;\nimport jakarta.servlet.FilterChain;\nimport jakarta.servlet.ServletException;\nimport jakarta.servlet.http.HttpServletRequest;\nimport jakarta.servlet.http.HttpServletResponse;\nimport java.io.IOException;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.security.authentication.UsernamePasswordAuthenticationToken;\nimport org.springframework.security.core.context.SecurityContextHolder;\nimport org.springframework.stereotype.Component;\nimport org.springframework.web.filter.OncePerRequestFilter;\n\n@Component\n@RequiredArgsConstructor\npublic class JwtAuthenticationFilter\n        extends OncePerRequestFilter {\n\n    private static final String PREFIX = \"Bearer \";\n\n    private final JwtProvider jwtProvider;\n    private final UserRepository userRepository;\n\n    @Override\n    protected void doFilterInternal(\n            HttpServletRequest request,\n            HttpServletResponse response,\n            FilterChain filterChain\n    ) throws ServletException, IOException {\n        String header = request.getHeader(\"Authorization\");\n\n        if (header != null && header.startsWith(PREFIX)) {\n            String token = header.substring(PREFIX.length());\n\n            try {\n                Long userId = jwtProvider.getUserId(token);\n                UserEntity user = userRepository.findById(userId)\n                        .orElseThrow(UserNotFoundException::new);\n                UserPrincipal principal = UserPrincipal.from(user);\n\n                UsernamePasswordAuthenticationToken authentication =\n                        new UsernamePasswordAuthenticationToken(\n                                principal,\n                                null,\n                                principal.authorities()\n                        );\n\n                SecurityContextHolder.getContext()\n                        .setAuthentication(authentication);\n            } catch (JwtException | IllegalArgumentException exception) {\n                SecurityContextHolder.clearContext();\n            }\n        }\n\n        filterChain.doFilter(request, response);\n    }\n}"
      },
      {
        "id": "spring-chapter-06-block-073",
        "kind": "paragraph",
        "content": "잘못된 Token을 인증 성공으로 처리해서는 안 됩니다. 위 예시는 인증 정보를 만들지 않고 다음 단계로 넘기며, 보호된 Endpoint에서는 Spring Security가 인증 실패로 처리합니다."
      },
      {
        "id": "spring-chapter-06-block-074",
        "kind": "paragraph",
        "content": "User 조회 실패 같은 도메인 예외를 Filter에서 어떻게 응답으로 변환할지는 별도 정책이 필요합니다. Filter 단계의 예외는 Controller Advice가 처리하지 못할 수 있으므로 인증 진입점과 접근 거부 Handler에서 JSON 응답을 작성하는 편이 명확합니다."
      },
      {
        "id": "spring-chapter-06-block-075",
        "kind": "heading",
        "content": "06-12. SecurityFilterChain 설정"
      },
      {
        "id": "spring-chapter-06-block-076",
        "kind": "code",
        "content": "[text]\nsrc/main/java/com/ducami/studymate/global/config/SecurityConfig.java"
      },
      {
        "id": "spring-chapter-06-block-077",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.global.config;\n\nimport com.ducami.studymate.global.security.JwtAuthenticationFilter;\nimport com.ducami.studymate.global.security.JwtProperties;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.boot.context.properties.EnableConfigurationProperties;\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\nimport org.springframework.security.config.annotation.web.builders.HttpSecurity;\nimport org.springframework.security.config.http.SessionCreationPolicy;\nimport org.springframework.security.web.SecurityFilterChain;\nimport org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;\n\n@Configuration\n@RequiredArgsConstructor\n@EnableConfigurationProperties(JwtProperties.class)\npublic class SecurityConfig {\n\n    private final JwtAuthenticationFilter jwtAuthenticationFilter;\n\n    @Bean\n    public SecurityFilterChain securityFilterChain(\n            HttpSecurity http\n    ) throws Exception {\n        return http\n                .csrf(csrf -> csrf.disable())\n                .sessionManagement(session -> session\n                        .sessionCreationPolicy(\n                                SessionCreationPolicy.STATELESS\n                        ))\n                .authorizeHttpRequests(authorize -> authorize\n                        .requestMatchers(\n                                \"/api/v1/users/signup\",\n                                \"/api/v1/auth/login\"\n                        ).permitAll()\n                        .anyRequest().authenticated()\n                )\n                .addFilterBefore(\n                        jwtAuthenticationFilter,\n                        UsernamePasswordAuthenticationFilter.class\n                )\n                .build();\n    }\n}"
      },
      {
        "id": "spring-chapter-06-block-078",
        "kind": "paragraph",
        "content": "회원가입과 로그인은 Token을 받기 전 사용하는 API이므로 공개합니다. 그 밖의 요청은 인증된 사용자만 접근할 수 있습니다."
      },
      {
        "id": "spring-chapter-06-block-079",
        "kind": "paragraph",
        "content": "`STATELESS`는 Spring Security가 로그인 상태를 HTTP Session에 저장해 다음 요청에서 복원하는 방식을 사용하지 않도록 합니다. 각 요청은 필요한 인증 정보를 Token으로 전달합니다."
      },
      {
        "id": "spring-chapter-06-block-080",
        "kind": "paragraph",
        "content": "CSRF를 비활성화하는 설정은 Header 기반 Stateless API를 전제로 한 것입니다. Cookie 기반 인증이나 브라우저 Session을 사용한다면 같은 설정을 그대로 적용하지 않고 위협 모델에 맞게 검토합니다."
      },
      {
        "id": "spring-chapter-06-block-081",
        "kind": "heading",
        "content": "06-13. `SecurityContext`와 현재 사용자"
      },
      {
        "id": "spring-chapter-06-block-082",
        "kind": "paragraph",
        "content": "Filter가 만든 `Authentication`은 `SecurityContextHolder` 안에 저장됩니다. Controller에서는 principal을 매개변수로 받을 수 있습니다."
      },
      {
        "id": "spring-chapter-06-block-083",
        "kind": "code",
        "content": "[java]\n@PostMapping\npublic ResponseEntity<ApiResponse<Long>> create(\n        @AuthenticationPrincipal UserPrincipal principal,\n        @Valid @RequestBody CreateStudyRequest request\n) {\n    Long studyId = studyService.create(\n            principal.userId(),\n            request\n    );\n\n    return ResponseEntity\n            .status(HttpStatus.CREATED)\n            .body(ApiResponse.success(\n                    HttpStatus.CREATED.value(),\n                    \"스터디를 생성했습니다.\",\n                    studyId\n            ));\n}"
      },
      {
        "id": "spring-chapter-06-block-084",
        "kind": "paragraph",
        "content": "Controller는 인증된 사용자 ID를 Service에 전달합니다. Service는 이를 이용해 작성자 관계를 저장하고 권한을 검증합니다."
      },
      {
        "id": "spring-chapter-06-block-085",
        "kind": "heading",
        "content": "06-14. Study owner 연결"
      },
      {
        "id": "spring-chapter-06-block-086",
        "kind": "paragraph",
        "content": "Study가 어떤 사용자에게 속하는지 관계를 추가합니다."
      },
      {
        "id": "spring-chapter-06-block-087",
        "kind": "code",
        "content": "[java]\n@ManyToOne(fetch = FetchType.LAZY)\n@JoinColumn(name = \"owner_id\", nullable = false)\nprivate UserEntity owner;"
      },
      {
        "id": "spring-chapter-06-block-088",
        "kind": "paragraph",
        "content": "생성할 때 인증된 User를 전달합니다."
      },
      {
        "id": "spring-chapter-06-block-089",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic Long create(\n        Long userId,\n        CreateStudyRequest request\n) {\n    UserEntity owner = userRepository.findById(userId)\n            .orElseThrow(UserNotFoundException::new);\n\n    StudyEntity study = StudyEntity.create(\n            owner,\n            request.title(),\n            request.content()\n    );\n\n    return studyRepository.save(study).getId();\n}"
      },
      {
        "id": "spring-chapter-06-block-090",
        "kind": "paragraph",
        "content": "수정과 삭제 전에 작성자를 검사합니다."
      },
      {
        "id": "spring-chapter-06-block-091",
        "kind": "code",
        "content": "[java]\npublic void validateOwner(Long userId) {\n    if (!owner.getId().equals(userId)) {\n        throw new StudyAccessDeniedException();\n    }\n}"
      },
      {
        "id": "spring-chapter-06-block-092",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic void update(\n        Long userId,\n        Long studyId,\n        UpdateStudyRequest request\n) {\n    StudyEntity study = getStudy(studyId);\n    study.validateOwner(userId);\n    study.update(request.title(), request.content());\n}"
      },
      {
        "id": "spring-chapter-06-block-093",
        "kind": "heading",
        "content": "06-15. Todo author와 부모 권한"
      },
      {
        "id": "spring-chapter-06-block-094",
        "kind": "paragraph",
        "content": "Todo에도 작성자를 직접 저장할 수 있습니다."
      },
      {
        "id": "spring-chapter-06-block-095",
        "kind": "code",
        "content": "[java]\n@ManyToOne(fetch = FetchType.LAZY)\n@JoinColumn(name = \"author_id\", nullable = false)\nprivate UserEntity author;"
      },
      {
        "id": "spring-chapter-06-block-096",
        "kind": "paragraph",
        "content": "또는 Study의 owner만 Todo를 관리할 수 있다는 규칙을 사용해 Todo 변경 시 부모 Study의 owner를 검증할 수도 있습니다. 어떤 관계를 저장할지는 서비스 요구에 따라 결정합니다."
      },
      {
        "id": "spring-chapter-06-block-097",
        "kind": "paragraph",
        "content": "중요한 점은 URL에 ID가 있다는 이유만으로 수정 권한이 생기지 않는다는 것입니다. 인증된 사용자와 리소스 소유 관계를 Service에서 비교해야 합니다."
      },
      {
        "id": "spring-chapter-06-block-098",
        "kind": "heading",
        "content": "06-16. 401과 403"
      },
      {
        "id": "spring-chapter-06-block-099",
        "kind": "heading",
        "content": "`401 Unauthorized`"
      },
      {
        "id": "spring-chapter-06-block-100",
        "kind": "paragraph",
        "content": "현재 사용자를 인증할 수 없습니다."
      },
      {
        "id": "spring-chapter-06-block-101",
        "kind": "paragraph",
        "content": "- Token이 없음\n- Token 형식이 잘못됨\n- 서명이 유효하지 않음\n- Token이 만료됨"
      },
      {
        "id": "spring-chapter-06-block-102",
        "kind": "heading",
        "content": "`403 Forbidden`"
      },
      {
        "id": "spring-chapter-06-block-103",
        "kind": "paragraph",
        "content": "사용자는 인증되었지만 해당 작업 권한이 없습니다."
      },
      {
        "id": "spring-chapter-06-block-104",
        "kind": "paragraph",
        "content": "- 다른 사용자의 Study 수정\n- 다른 사용자의 Todo 삭제\n- 필요한 권한이 없는 관리 기능 접근"
      },
      {
        "id": "spring-chapter-06-block-105",
        "kind": "paragraph",
        "content": "`401`의 이름에 Unauthorized가 들어가지만 일반적인 API에서는 인증 실패에 사용하고, 인증 후 권한 부족은 `403`으로 구분합니다."
      },
      {
        "id": "spring-chapter-06-block-106",
        "kind": "paragraph",
        "content": "Spring Security 단계의 오류를 기존 `ErrorResponse`와 같은 JSON으로 만들려면 `AuthenticationEntryPoint`와 `AccessDeniedHandler`를 작성해 Security 설정에 연결합니다."
      },
      {
        "id": "spring-chapter-06-block-107",
        "kind": "heading",
        "content": "06-17. 전체 인증 흐름"
      },
      {
        "id": "spring-chapter-06-block-108",
        "kind": "code",
        "content": "[text]\nPOST /api/v1/auth/login\n→ 이메일과 비밀번호 검증\n→ JWT Access Token 발급\n\nPOST /api/v1/studies\nAuthorization: Bearer <token>\n→ Security Filter Chain\n→ JwtAuthenticationFilter\n→ 서명·만료 검증\n→ User 조회\n→ Authentication 생성\n→ SecurityContext 저장\n→ Controller의 @AuthenticationPrincipal\n→ Service에서 owner 저장"
      },
      {
        "id": "spring-chapter-06-block-109",
        "kind": "paragraph",
        "content": "수정 요청은 인증 뒤 인가가 추가됩니다."
      },
      {
        "id": "spring-chapter-06-block-110",
        "kind": "code",
        "content": "[text]\nPUT /api/v1/studies/10\n→ Token으로 현재 사용자 1 인증\n→ Study 10 조회\n→ Study 10 owner가 사용자 1인지 확인\n→ 같으면 수정\n→ 다르면 403"
      },
      {
        "id": "spring-chapter-06-block-111",
        "kind": "heading",
        "content": "직접 확인하기"
      },
      {
        "id": "spring-chapter-06-block-112",
        "kind": "paragraph",
        "content": "다음 순서로 전체 흐름을 테스트합니다."
      },
      {
        "id": "spring-chapter-06-block-113",
        "kind": "paragraph",
        "content": "1. 사용자 A와 B를 회원가입합니다.\n2. 사용자 A로 로그인해 Access Token을 받습니다.\n3. Token 없이 보호된 Study API를 호출해 `401`을 확인합니다.\n4. A의 Token으로 Study를 생성합니다.\n5. 같은 Token으로 Study를 수정해 성공하는지 확인합니다.\n6. 사용자 B의 Token으로 A의 Study를 수정해 `403`을 확인합니다.\n7. 만료되거나 서명이 변경된 Token으로 요청해 `401`을 확인합니다.\n8. 회원가입과 로그인은 Token 없이 접근 가능한지 확인합니다."
      },
      {
        "id": "spring-chapter-06-block-114",
        "kind": "code",
        "content": "[bash]\n./gradlew test --tests '*SecurityFlowTest'"
      },
      {
        "id": "spring-chapter-06-block-115",
        "kind": "paragraph",
        "content": "테스트용 Secret과 운영 Secret을 섞지 않습니다. 테스트에서는 고정된 교육용 설정을 사용하고 실제 배포 Secret은 저장소에 포함하지 않습니다."
      },
      {
        "id": "spring-chapter-06-block-116",
        "kind": "heading",
        "content": "학습 확인"
      },
      {
        "id": "spring-chapter-06-block-117",
        "kind": "paragraph",
        "content": "- 인증과 인가의 차이를 Study 수정 예시로 설명할 수 있나요?\n- 서명된 JWT Payload에 민감한 비밀값을 넣으면 안 되는 이유를 설명할 수 있나요?\n- Filter에서 만든 `Authentication`이 Controller의 `@AuthenticationPrincipal`까지 전달되는 흐름을 설명할 수 있나요?\n- 같은 Token으로 인증에 성공해도 다른 사용자의 Study를 수정할 수 없는 이유를 설명할 수 있나요?\n- `401`과 `403`을 어떤 상황에서 구분하는지 설명할 수 있나요?"
      },
      {
        "id": "spring-chapter-06-block-118",
        "kind": "heading",
        "content": "과정 마무리"
      },
      {
        "id": "spring-chapter-06-block-119",
        "kind": "paragraph",
        "content": "이제 StudyMate에는 Study와 Todo CRUD, 관계형 데이터 모델, 공통 응답과 예외 처리, 사용자 저장, 로그인 검증과 JWT 인증·인가 흐름이 연결되었습니다."
      },
      {
        "id": "spring-chapter-06-block-120",
        "kind": "paragraph",
        "content": "과정을 마친 뒤에는 코드를 짧게 줄이는 것보다 다음 내용을 자신의 말로 설명할 수 있는지 확인합니다."
      },
      {
        "id": "spring-chapter-06-block-121",
        "kind": "paragraph",
        "content": "- 요청이 Filter, Controller, Service와 Repository를 거치는 순서\n- DTO와 Entity를 분리한 이유\n- 트랜잭션 안에서 JPA가 상태를 관리하는 방식\n- Foreign Key와 Entity 연관관계의 연결\n- 예외가 HTTP 오류 응답으로 바뀌는 위치\n- 인증된 사용자와 리소스 작성자를 비교하는 위치"
      },
      {
        "id": "spring-chapter-06-block-122",
        "kind": "heading",
        "content": "공식 참고 문서"
      },
      {
        "id": "spring-chapter-06-block-123",
        "kind": "paragraph",
        "content": "- [Spring Security Servlet Architecture](https://docs.spring.io/spring-security/reference/servlet/architecture.html)\n- [Spring Security Authorization](https://docs.spring.io/spring-security/reference/servlet/authorization/index.html)\n- [Spring Security Session Management](https://docs.spring.io/spring-security/reference/servlet/authentication/session-management.html)\n- [JJWT 프로젝트 문서](https://github.com/jwtk/jjwt)\n- [RFC 7519 JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519)"
      }
    ]
  }
] as const satisfies readonly WikiDocument[];
