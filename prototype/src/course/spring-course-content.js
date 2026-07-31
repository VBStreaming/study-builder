export const springCourseContent = [
  {
    "id": "spring-course-overview",
    "bookId": "spring",
    "title": "코스 안내",
    "blocks": [
      {
        "id": "spring-course-overview-block-001",
        "kind": "heading",
        "content": "## 프로젝트 소개",
        "type": "heading"
      },
      {
        "id": "spring-course-overview-block-002",
        "kind": "paragraph",
        "content": "> *프로젝트명: 스터디메이트\n주제: 스터디 모집 + 할 일 관리 서비스\n저장소: *[https://github.com/DUCAMI-10th/studymate-sample](https://github.com/DUCAMI-10th/studymate-sample)\n사용자가 스터디를 모집하고, 스터디별 할 일을 등록·관리할 수 있는 백엔드 서비스를 개발합니다.\n이 프로젝트를 통해 Spring Boot 기반의 REST API 개발 흐름을 단계적으로 학습합니다.\n실습은 Chapter 0(스프링 부트 기초 개념)부터 시작해 Chapter 6(JWT와 Spring Security)까지 진행됩니다.\n> 목표는 코드를 외우는 것이 아니라, 요청이 이동하는 순서와 각 객체가 맡는 책임을 설명할 수 있게 되는 것입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-course-overview-block-003",
        "kind": "heading",
        "content": "## 사용 기술",
        "type": "heading"
      },
      {
        "id": "spring-course-overview-block-004",
        "kind": "paragraph",
        "content": "- Java\n- Spring Boot\n- Spring Web\n- Spring Data JPA\n- Validation\n- MySQL, H2\n- Swagger(OpenAPI)\n- Docker",
        "type": "paragraph"
      },
      {
        "id": "spring-course-overview-block-005",
        "kind": "heading",
        "content": "## 실습 시 주의사항",
        "type": "heading"
      },
      {
        "id": "spring-course-overview-block-006",
        "kind": "paragraph",
        "content": "1. 현재 챕터의 브랜치 코드를 먼저 복사하지 않습니다.\n2. API의 요청과 응답을 먼저 정한 뒤 필요한 파일을 하나씩 만듭니다.\n3. Entity, Repository, DTO, Service, Controller를 정해진 순서로 직접 작성합니다.\n4. 기능을 완성한 뒤 Postman 또는 Swagger를 이용해 실제로 작동하는지 테스트해 봅니다.\n5. 한 챕터가 끝날 때만 Github 브랜치와 비교해 빠진 코드와 구조 차이를 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-course-overview-block-007",
        "kind": "heading",
        "content": "## 브랜치 사용 방법",
        "type": "heading"
      },
      {
        "id": "spring-course-overview-block-008",
        "kind": "paragraph",
        "content": "브랜치는 챕터별로 `chapter/*` 로 나뉘어져 있습니다. 각 챕터가 끝난 뒤 참고용 브랜치 입니다. 여러분들은 이 브랜치에서 작업하는 것이 아니라 기본 브랜치에서 작업하시면 됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-course-overview-block-009",
        "kind": "heading",
        "content": "## 학습 순서",
        "type": "heading"
      },
      {
        "id": "spring-course-overview-block-010",
        "kind": "paragraph",
        "content": "처음부터 모든 내용을 한 번에 이해하려고 하지 않아도 됩니다. 각 챕터에서 기능을 직접 만들고, 그 기능에 필요한 Spring 개념을 하나씩 연결해봅시다.\n1. Spring Boot 프로젝트를 생성하고 기초 개념을 학습합니다.\n2. 스터디 조회 API를 구현합니다.\n3. 생성·수정·삭제 기능을 추가합니다.\n4. Todo를 만들며 DB 연관관계를 연결합니다.\n5. 공통 응답과 예외 처리 구조를 적용합니다.\n6. 회원가입과 로그인 기능을 구현합니다.\n7. JWT와 Spring Security로 인증과 인가를 완성합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-course-overview-block-011",
        "kind": "paragraph",
        "content": "[Chapter 00. Spring Boot 프로젝트 생성](study-builder://page/spring-chapter-00)",
        "type": "paragraph"
      },
      {
        "id": "spring-course-overview-block-012",
        "kind": "paragraph",
        "content": "[Chapter 01. 스터디 조회 API와 요청 흐름](study-builder://page/spring-chapter-01)",
        "type": "paragraph"
      },
      {
        "id": "spring-course-overview-block-013",
        "kind": "paragraph",
        "content": "[Chapter 02. 스터디 생성·수정·삭제](study-builder://page/spring-chapter-02)",
        "type": "paragraph"
      },
      {
        "id": "spring-course-overview-block-014",
        "kind": "paragraph",
        "content": "[Chapter 03. 스터디별 Todo와 Entity 연관관계](study-builder://page/spring-chapter-03)",
        "type": "paragraph"
      },
      {
        "id": "spring-course-overview-block-015",
        "kind": "paragraph",
        "content": "[Chapter 04. 공통 응답과 전역 예외 처리](study-builder://page/spring-chapter-04)",
        "type": "paragraph"
      },
      {
        "id": "spring-course-overview-block-016",
        "kind": "paragraph",
        "content": "[Chapter 05. 회원가입과 로그인](study-builder://page/spring-chapter-05)",
        "type": "paragraph"
      },
      {
        "id": "spring-course-overview-block-017",
        "kind": "paragraph",
        "content": "[Chapter 06. JWT와 Spring Security](study-builder://page/spring-chapter-06)",
        "type": "paragraph"
      },
      {
        "id": "spring-course-overview-block-018",
        "kind": "paragraph",
        "content": "문의사항은 디스코드 crwwars(현민), 2416 현승민 카웍 or 플로우",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "3aa6e559a65080b8ace0f98e381cd264",
    "sourceFile": "notion/course-overview.md",
    "chapterLabel": "Spring Boot 실습 코스",
    "objective": "StudyMate를 완성하는 전체 학습 순서와 실습 원칙을 확인합니다.",
    "readingMinutes": 5,
    "order": 0,
    "parentId": null,
    "practiceUnitIds": [],
    "readOnly": true,
    "kind": "course",
    "searchText": "코스 안내\nstudymate를 완성하는 전체 학습 순서와 실습 원칙을 확인합니다.\n## 프로젝트 소개\n> *프로젝트명: 스터디메이트\n주제: 스터디 모집 + 할 일 관리 서비스\n저장소: *[https://github.com/ducami-10th/studymate-sample](https://github.com/ducami-10th/studymate-sample)\n사용자가 스터디를 모집하고, 스터디별 할 일을 등록·관리할 수 있는 백엔드 서비스를 개발합니다.\n이 프로젝트를 통해 spring boot 기반의 rest api 개발 흐름을 단계적으로 학습합니다.\n실습은 chapter 0(스프링 부트 기초 개념)부터 시작해 chapter 6(jwt와 spring security)까지 진행됩니다.\n> 목표는 코드를 외우는 것이 아니라, 요청이 이동하는 순서와 각 객체가 맡는 책임을 설명할 수 있게 되는 것입니다.\n## 사용 기술\n- java\n- spring boot\n- spring web\n- spring data jpa\n- validation\n- mysql, h2\n- swagger(openapi)\n- docker\n## 실습 시 주의사항\n1. 현재 챕터의 브랜치 코드를 먼저 복사하지 않습니다.\n2. api의 요청과 응답을 먼저 정한 뒤 필요한 파일을 하나씩 만듭니다.\n3. entity, repository, dto, service, controller를 정해진 순서로 직접 작성합니다.\n4. 기능을 완성한 뒤 postman 또는 swagger를 이용해 실제로 작동하는지 테스트해 봅니다.\n5. 한 챕터가 끝날 때만 github 브랜치와 비교해 빠진 코드와 구조 차이를 확인합니다.\n## 브랜치 사용 방법\n브랜치는 챕터별로 `chapter/*` 로 나뉘어져 있습니다. 각 챕터가 끝난 뒤 참고용 브랜치 입니다. 여러분들은 이 브랜치에서 작업하는 것이 아니라 기본 브랜치에서 작업하시면 됩니다.\n## 학습 순서\n처음부터 모든 내용을 한 번에 이해하려고 하지 않아도 됩니다. 각 챕터에서 기능을 직접 만들고, 그 기능에 필요한 spring 개념을 하나씩 연결해봅시다.\n1. spring boot 프로젝트를 생성하고 기초 개념을 학습합니다.\n2. 스터디 조회 api를 구현합니다.\n3. 생성·수정·삭제 기능을 추가합니다.\n4. todo를 만들며 db 연관관계를 연결합니다.\n5. 공통 응답과 예외 처리 구조를 적용합니다.\n6. 회원가입과 로그인 기능을 구현합니다.\n7. jwt와 spring security로 인증과 인가를 완성합니다.\n[chapter 00. spring boot 프로젝트 생성](study-builder://page/spring-chapter-00)\n[chapter 01. 스터디 조회 api와 요청 흐름](study-builder://page/spring-chapter-01)\n[chapter 02. 스터디 생성·수정·삭제](study-builder://page/spring-chapter-02)\n[chapter 03. 스터디별 todo와 entity 연관관계](study-builder://page/spring-chapter-03)\n[chapter 04. 공통 응답과 전역 예외 처리](study-builder://page/spring-chapter-04)\n[chapter 05. 회원가입과 로그인](study-builder://page/spring-chapter-05)\n[chapter 06. jwt와 spring security](study-builder://page/spring-chapter-06)\n문의사항은 디스코드 crwwars(현민), 2416 현승민 카웍 or 플로우"
  },
  {
    "id": "spring-chapter-00",
    "bookId": "spring",
    "title": "Chapter 00. Spring Boot 프로젝트 생성",
    "blocks": [
      {
        "id": "spring-chapter-00-block-001",
        "kind": "paragraph",
        "content": "이번 시간에는 Spring Boot와 백엔드에 관한 개념 학습을 진행하도록 하겠습니다.\n동아리 수업 시간에 배우셨던 내용들을 전부 기억하시나요? 아마 시간이 많이 지나가서 대부분 기억이 흐릿할 수 있습니다. 이번 시간에는 동아리 시간에 배웠던 부분들을 더 심화해서 개념을 이해해보도록 합시다.\n아래 내용을 이해한 뒤 시작하도록 합시다:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-block-002",
        "kind": "paragraph",
        "content": "[Spring Framework와 Spring Boot는 무엇인가?](study-builder://page/spring-chapter-00-framework)",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-block-003",
        "kind": "paragraph",
        "content": "[Java 기본 문법과 객체지향, Lombok](study-builder://page/spring-chapter-00-java)",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-block-004",
        "kind": "paragraph",
        "content": "[Gradle과 의존성 관리](study-builder://page/spring-chapter-00-gradle)",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-block-005",
        "kind": "paragraph",
        "content": "[HTTP·API·JSON 기초](study-builder://page/spring-chapter-00-http)",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-block-006",
        "kind": "paragraph",
        "content": "[관계형 DB와 JPA 첫걸음](study-builder://page/spring-chapter-00-jpa)",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-block-007",
        "kind": "heading",
        "content": "## 1 Spring Boot 프로젝트 생성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-block-008",
        "kind": "image",
        "content": "course-assets/spring-initializr.png",
        "type": "image"
      },
      {
        "id": "spring-chapter-00-block-009",
        "kind": "heading",
        "content": "## 2. 패키지 구조",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-block-010",
        "kind": "code",
        "content": "[plain text]\nsrc/main/java/com/ducami/studymate/\n├── StudymateApplication.java\n└── domain/\n    └── study/\n        ├── controller/\n        ├── dto/\n        ├── entity/\n        ├── repository/\n        └── service/",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-block-011",
        "kind": "paragraph",
        "content": "패키지 구조를 나누는 이유는 파일을 예쁘게 정리하기 위해서만이 아닙니다. 각 클래스가 맡는 **책임**을 분리하기 위해서입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-block-012",
        "kind": "table",
        "content": "패키지\t담당하는 책임\n`controller`\tHTTP 요청을 받고 응답을 반환합니다.\n`service`\t기능을 처리하는 순서와 규칙을 담당합니다.\n`repository`\t데이터베이스 조회와 저장을 담당합니다.\n`entity`\t데이터베이스 테이블과 연결되는 객체를 둡니다.\n`dto`\t계층 또는 클라이언트 사이에서 이동하는 데이터를 표현합니다.",
        "type": "table"
      }
    ],
    "sourcePageId": "f086e559a650837ea6d7015fb450964b",
    "sourceFile": "notion/chapter-00.md",
    "chapterLabel": "Chapter 00",
    "objective": "Spring Boot 프로젝트를 만들고 학습에 필요한 기본 구조를 확인합니다.",
    "readingMinutes": 12,
    "order": 10,
    "parentId": "spring-course-overview",
    "practiceUnitIds": [
      "spring-practice-01"
    ],
    "readOnly": true,
    "kind": "course",
    "searchText": "chapter 00. spring boot 프로젝트 생성\nspring boot 프로젝트를 만들고 학습에 필요한 기본 구조를 확인합니다.\n이번 시간에는 spring boot와 백엔드에 관한 개념 학습을 진행하도록 하겠습니다.\n동아리 수업 시간에 배우셨던 내용들을 전부 기억하시나요? 아마 시간이 많이 지나가서 대부분 기억이 흐릿할 수 있습니다. 이번 시간에는 동아리 시간에 배웠던 부분들을 더 심화해서 개념을 이해해보도록 합시다.\n아래 내용을 이해한 뒤 시작하도록 합시다:\n[spring framework와 spring boot는 무엇인가?](study-builder://page/spring-chapter-00-framework)\n[java 기본 문법과 객체지향, lombok](study-builder://page/spring-chapter-00-java)\n[gradle과 의존성 관리](study-builder://page/spring-chapter-00-gradle)\n[http·api·json 기초](study-builder://page/spring-chapter-00-http)\n[관계형 db와 jpa 첫걸음](study-builder://page/spring-chapter-00-jpa)\n## 1 spring boot 프로젝트 생성\ncourse-assets/spring-initializr.png\n## 2. 패키지 구조\n[plain text]\nsrc/main/java/com/ducami/studymate/\n├── studymateapplication.java\n└── domain/\n    └── study/\n        ├── controller/\n        ├── dto/\n        ├── entity/\n        ├── repository/\n        └── service/\n패키지 구조를 나누는 이유는 파일을 예쁘게 정리하기 위해서만이 아닙니다. 각 클래스가 맡는 **책임**을 분리하기 위해서입니다.\n패키지\t담당하는 책임\n`controller`\thttp 요청을 받고 응답을 반환합니다.\n`service`\t기능을 처리하는 순서와 규칙을 담당합니다.\n`repository`\t데이터베이스 조회와 저장을 담당합니다.\n`entity`\t데이터베이스 테이블과 연결되는 객체를 둡니다.\n`dto`\t계층 또는 클라이언트 사이에서 이동하는 데이터를 표현합니다."
  },
  {
    "id": "spring-chapter-00-framework",
    "bookId": "spring",
    "title": "Spring Framework와 Spring Boot는 무엇인가?",
    "blocks": [
      {
        "id": "spring-chapter-00-framework-block-001",
        "kind": "heading",
        "content": "## 1. Framework가 필요한 이유",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-framework-block-002",
        "kind": "paragraph",
        "content": "Java, Python 자체만으로도 웹 서버와 백엔드 애플리케이션을 만들 수 있습니다. 하지만 실제 서비스를 만들기 위해서는 다음과 같은 작업이 반복됩니다:\n- HTTP 요청을 읽고 적절한 메서드로 연결하기\n- 객체를 생성하고 서로 연결하기\n- 데이터베이스 연결과 트랜잭션 관리하기\n- 설정값을 읽고 실행 환경에 맞게 적용하기\n- 예외를 HTTP 응답으로 변환하기\n- 테스트 환경 만들기\nFramework가 없다면 이런 기능들을 처음부터 계속 만들어야 하며 저희가 실질적으로 구현해야하는 핵심 기능(예: 스터디 모집)을 만드는 것 보다 이 기능을 만들기 위한 기반을 만드는 데 많은 시간이 듭니다.\nSpring은 이런 반복적인 애플리케이션 기반을 제공하고 개발자가 서비스의 핵심 기능을 구현하는데 집중할 수 있도록 설게된 Java Framework입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-003",
        "kind": "heading",
        "content": "## 2. Library와 Framework의 차이",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-framework-block-004",
        "kind": "paragraph",
        "content": "Library는 주로 개발자가 개발하고 있는 코드에 Library의 메서드를 직접 호출합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-005",
        "kind": "code",
        "content": "[python]\nfrom bus_library import find_bus\n\nquery = input()\nbus = list(find_bus(query=query))\nprint(f\"{query}를 검색한 결과: {bus}\")",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-framework-block-006",
        "kind": "paragraph",
        "content": "위 코드에서 `bus_library` 를 불러와 `find_bus`메서드를 호출해 그 값을 사용하게 됩니다.\n하지만 Framework는 다릅니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-007",
        "kind": "code",
        "content": "[java]\nSpringApplication.java\n-> Bean 생성\n-> HTTP 요청 확인\n-> 알맞은 Controller 메서드 호출\n-> 개발자의 비즈니스 로직 실행",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-framework-block-008",
        "kind": "paragraph",
        "content": "이와 같이 Spring Framework가 제공하는 애플리케이션 위에서 개발자의 코드가 실행되게 됩니다.\n따라서 Framework는 Framework가 제공하는 규칙 위에서 개발하게 됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-009",
        "kind": "heading",
        "content": "## 3. Spring Framework의 역할",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-framework-block-010",
        "kind": "paragraph",
        "content": "Spring Framework는 다음과 같은 역할을 담당합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-011",
        "kind": "table",
        "content": "영역\t사용 예시\nCore Container\tBean 생성, IoC, DI\nSpring MVC\tController와 HTTP 요청 처리\nTransaction\t`@Transactional`을 이용한 작업 단위 관리\nData Access 연동\tJPA와 Repository 사용\nValidation 연동\t요청 DTO 검증\nTest 지원\tController와 Service 테스트",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-framework-block-012",
        "kind": "paragraph",
        "content": "현재는 이런 것들이 있다는 것만 알고 자세하게 알지 않아도 됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-013",
        "kind": "heading",
        "content": "## 4. Spring Container",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-framework-block-014",
        "kind": "paragraph",
        "content": "Spring 애플리케이션이 실행되면 Spring Container가 만들어집니다. 일반적인 Spring 애플리케이션에서는 `ApplicationContext`가 이 역할을 담당합니다.\n`ApplicationContext`는 애플리케이션을 시작하면서 다음 작업을 담당합니다.\n- 어떤 객체를 Bean으로 만들지 확인합니다.\n- Bean 객체를 생성합니다.\n- Bean 사이의 의존성을 연결합니다.\n- 설정값을 적용합니다.\n- Bean의 생명주기를 관리합니다.\nSpring에서 자체적으로 관리하는 객체를 Bean이라고 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-015",
        "kind": "table",
        "content": "구분\t생성과 관리 주체\n일반 객체\t개발자가 `new`로 생성하고 직접 관리합니다.\nSpring Bean\tSpring Container가 생성하고 필요한 객체와 연결하며 관리합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-framework-block-016",
        "kind": "paragraph",
        "content": "모든 객체가 Bean이 아닙니다. Spring Container과 관리하는 객체만 Bean입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-017",
        "kind": "heading",
        "content": "## 5. IoC와 DI",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-framework-block-018",
        "kind": "paragraph",
        "content": "다음 Controller는 Service를 직접 생성합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-019",
        "kind": "code",
        "content": "[java]\npublic class StudyController {\n    private final StudyService studyService = new StudyService();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-framework-block-020",
        "kind": "paragraph",
        "content": "이 구조에서는 개발자가 모든 참조 필드의 객체를 직접 생성해야 합니다.\n만약 StudyService에도 필드를 초기화 해야한다면 Controller에서 StudyService를 초기화 하기 위한 객체도 생성해야합니다.\nSpring에서는 Bean을 통해 이 문제를 해결합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-021",
        "kind": "code",
        "content": "[java]\n@RestController\npublic class StudyController {\n    private final StudyService studyService;\n\n    public StudyController(StudyService studyService) {\n        this.studyService = studyService;\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-framework-block-022",
        "kind": "paragraph",
        "content": "StudyService와 StudyController가 Spring Container에서 관리하는 Bean 대상일 때, Spring은 StudyController를 초기화 하기 위해 자동으로 생성자를 이용해 필드에 Spring Container에서 관리하는 Bean을 자도으로 주입시켜 줍니다.\nSpring Container는 먼저 `StudyService` Bean을 생성합니다. 그다음 `StudyController`의 생성자에 해당 Bean을 전달해 Controller 객체를 완성합니다.\n이를 통해 두 가지 개념을 알 수 있습니다.\nIoC(Inversion of Control, 제어의 역전): 객체의 생성, 생명주기 관리(객체의 생성과 삭제), 의존성 설정을 개발자가 아닌 스프링 컨테이너가 대신 수행하는 설계 원칙\nDI(Dependency Injection, 의존성 주입): 객체 간의 결합도를 낮추고 유연성과 유지보수성을 높이기 위해, 객체가 필요로 하는 의존성(다른 객체)을 직접 생성하지 않고 **외부에서 주입**해주는 디자인 패턴\nDI는 IoC를 구현하는 대표적인 방법입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-023",
        "kind": "heading",
        "content": "## 6. Spring Boot",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-framework-block-024",
        "kind": "paragraph",
        "content": "Spring Framework만 사용해도 애플리케이션을 만들 수 있지만, 웹 서버·라이브러리 버전·Bean 설정 등을 직접 조합해야 하는 부분이 많습니다. Spring Boot는 Spring Framework 위에서 다음 작업을 단순화합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-025",
        "kind": "heading",
        "content": "### Starter",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-framework-block-026",
        "kind": "paragraph",
        "content": "기능을 시작하는 데 필요한 관련 라이브러리 묶음을 제공합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-027",
        "kind": "code",
        "content": "[javascript]\nimplementation 'org.springframework.boot:spring-boot-starter-web'",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-framework-block-028",
        "kind": "paragraph",
        "content": "이 한 의존성에는 Spring MVC, JSON 처리, 기본 웹 서버 등 웹 애플리케이션에 필요한 여러 의존성이 함께 연결됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-029",
        "kind": "heading",
        "content": "### Auto-configuration",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-framework-block-030",
        "kind": "paragraph",
        "content": "현재 프로젝트에 추가된 라이브러리와 개발자가 작성한 설정을 보고 필요한 기본 설정을 구성합니다.\n예를 들어 Spring Web 의존성이 존재하면 Spring Boot는 MVC 웹 애플리케이션에 필요한 기본 설정, 내장 웹 서버와 JSON 변환기를 준비합니다.\n자동 구성은 무조건 고정되는 설정이 아닙니다. 개발자가 직접 Bean이나 설정을 정의하면 필요한 부분을 교체할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-031",
        "kind": "heading",
        "content": "### Embedded Server",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-framework-block-032",
        "kind": "paragraph",
        "content": "별도의 Tomcat 서버에 애플리케이션 파일을 복사하지 않아도 됩니다. 애플리케이션 안에 포함된 웹 서버를 Java 프로그램과 함께 실행합니다.\nTomcat은 스프링 앞단에서 실제 클라이언트의 요청을 받는 서버라고 생각하면 편합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-033",
        "kind": "code",
        "content": "[bash]\n./gradlew bootRun",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-framework-block-034",
        "kind": "paragraph",
        "content": "Spring Boot 애플리케이션을 실행하면 내장 Tomcat이 시작되고, 기본적으로 8080 포트에서 HTTP 요청을 기다립니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-035",
        "kind": "heading",
        "content": "### Externalized Configuration",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-framework-block-036",
        "kind": "paragraph",
        "content": "`application.yaml`, 환경변수, 명령행 인자 등으로 실행 환경에 따라 설정을 변경할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-037",
        "kind": "code",
        "content": "[yaml]\nserver:\n  port: 8080",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-framework-block-038",
        "kind": "heading",
        "content": "## 7. Spring과 Spring Boot의 관계",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-framework-block-039",
        "kind": "table",
        "content": "구분\t담당하는 역할\nSpring Framework\tBean, DI, MVC, Transaction 같은 핵심 기능을 제공합니다.\nSpring Boot\tSpring 프로젝트를 빠르게 구성하고 실행할 수 있도록 Starter, 자동 구성과 내장 서버 등을 제공합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-framework-block-040",
        "kind": "paragraph",
        "content": "Spring Boot가 Spring을 대체하는 것은 아닙니다. Spring Boot 애플리케이션 내부에서도 Spring Framework의 Container, Bean, MVC와 Transaction이 동작합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-041",
        "kind": "heading",
        "content": "## 8. @SpringBootApplication",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-framework-block-042",
        "kind": "code",
        "content": "[java]\n@SpringBootApplication\npublic class StudymateApplication {\n    public static void main(String[] args) {\n        SpringApplication.run(StudymateApplication.class, args);\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-framework-block-043",
        "kind": "paragraph",
        "content": "`@SpringBootApplication`은 다음 세 역할을 묶은 편의 애너테이션입니다.\n`@SpringBootApplication`에는 세 가지 핵심 역할이 포함됩니다.\n- `@SpringBootConfiguration`: 이 클래스가 주요 설정 클래스임을 표시합니다.\n- `@EnableAutoConfiguration`: 의존성과 설정을 바탕으로 자동 구성을 활성화합니다.\n- `@ComponentScan`: 현재 패키지 아래에서 Component 계열 클래스를 탐색합니다.\n메인 클래스는 프로젝트의 최상위 루트 패키지에 두는 것이 좋습니다. 그래야 하위 패키지의 Controller, Service, Entity와 Repository를 탐색하기 쉽습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-044",
        "kind": "heading",
        "content": "## 9. 애플리케이션 시작 흐름",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-framework-block-045",
        "kind": "paragraph",
        "content": "애플리케이션은 다음 순서로 시작됩니다.\n1. JVM이 `main()`을 실행합니다.\n2. `SpringApplication.run()`이 호출됩니다.\n3. `ApplicationContext`가 생성됩니다.\n4. 자동 구성 후보를 확인합니다.\n5. Component Scan으로 Bean 후보를 탐색합니다.\n6. Bean을 생성하고 DI를 수행합니다.\n7. 내장 웹 서버를 시작합니다.\n8. HTTP 요청을 기다립니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-framework-block-046",
        "kind": "heading",
        "content": "## 공식 참고 문서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-framework-block-047",
        "kind": "paragraph",
        "content": "- [Spring IoC Container와 Bean](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)\n- [Spring Boot Auto-configuration](https://docs.spring.io/spring-boot/reference/using/auto-configuration.html)\n- [Spring Boot Build Systems와 Starters](https://docs.spring.io/spring-boot/reference/using/build-systems.html)\n- [`@SpringBootApplication`](https://docs.spring.io/spring-boot/api/java/org/springframework/boot/autoconfigure/SpringBootApplication.html)[ API](https://docs.spring.io/spring-boot/api/java/org/springframework/boot/autoconfigure/SpringBootApplication.html)\n- [Spring Boot 코드 구조](https://docs.spring.io/spring-boot/reference/using/structuring-your-code.html)",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "a646e559a650823a9b4401875d622332",
    "sourceFile": "notion/chapter-00-spring-framework.md",
    "chapterLabel": "Chapter 00 · 기본 개념",
    "objective": "Framework, Container, Bean, IoC와 DI가 Spring Boot 코드에서 맡는 역할을 연결합니다.",
    "readingMinutes": 18,
    "order": 11,
    "parentId": "spring-chapter-00",
    "practiceUnitIds": [],
    "readOnly": true,
    "kind": "course",
    "searchText": "spring framework와 spring boot는 무엇인가?\nframework, container, bean, ioc와 di가 spring boot 코드에서 맡는 역할을 연결합니다.\n## 1. framework가 필요한 이유\njava, python 자체만으로도 웹 서버와 백엔드 애플리케이션을 만들 수 있습니다. 하지만 실제 서비스를 만들기 위해서는 다음과 같은 작업이 반복됩니다:\n- http 요청을 읽고 적절한 메서드로 연결하기\n- 객체를 생성하고 서로 연결하기\n- 데이터베이스 연결과 트랜잭션 관리하기\n- 설정값을 읽고 실행 환경에 맞게 적용하기\n- 예외를 http 응답으로 변환하기\n- 테스트 환경 만들기\nframework가 없다면 이런 기능들을 처음부터 계속 만들어야 하며 저희가 실질적으로 구현해야하는 핵심 기능(예: 스터디 모집)을 만드는 것 보다 이 기능을 만들기 위한 기반을 만드는 데 많은 시간이 듭니다.\nspring은 이런 반복적인 애플리케이션 기반을 제공하고 개발자가 서비스의 핵심 기능을 구현하는데 집중할 수 있도록 설게된 java framework입니다.\n## 2. library와 framework의 차이\nlibrary는 주로 개발자가 개발하고 있는 코드에 library의 메서드를 직접 호출합니다.\n[python]\nfrom bus_library import find_bus\n\nquery = input()\nbus = list(find_bus(query=query))\nprint(f\"{query}를 검색한 결과: {bus}\")\n위 코드에서 `bus_library` 를 불러와 `find_bus`메서드를 호출해 그 값을 사용하게 됩니다.\n하지만 framework는 다릅니다.\n[java]\nspringapplication.java\n-> bean 생성\n-> http 요청 확인\n-> 알맞은 controller 메서드 호출\n-> 개발자의 비즈니스 로직 실행\n이와 같이 spring framework가 제공하는 애플리케이션 위에서 개발자의 코드가 실행되게 됩니다.\n따라서 framework는 framework가 제공하는 규칙 위에서 개발하게 됩니다.\n## 3. spring framework의 역할\nspring framework는 다음과 같은 역할을 담당합니다.\n영역\t사용 예시\ncore container\tbean 생성, ioc, di\nspring mvc\tcontroller와 http 요청 처리\ntransaction\t`@transactional`을 이용한 작업 단위 관리\ndata access 연동\tjpa와 repository 사용\nvalidation 연동\t요청 dto 검증\ntest 지원\tcontroller와 service 테스트\n현재는 이런 것들이 있다는 것만 알고 자세하게 알지 않아도 됩니다.\n## 4. spring container\nspring 애플리케이션이 실행되면 spring container가 만들어집니다. 일반적인 spring 애플리케이션에서는 `applicationcontext`가 이 역할을 담당합니다.\n`applicationcontext`는 애플리케이션을 시작하면서 다음 작업을 담당합니다.\n- 어떤 객체를 bean으로 만들지 확인합니다.\n- bean 객체를 생성합니다.\n- bean 사이의 의존성을 연결합니다.\n- 설정값을 적용합니다.\n- bean의 생명주기를 관리합니다.\nspring에서 자체적으로 관리하는 객체를 bean이라고 합니다.\n구분\t생성과 관리 주체\n일반 객체\t개발자가 `new`로 생성하고 직접 관리합니다.\nspring bean\tspring container가 생성하고 필요한 객체와 연결하며 관리합니다.\n모든 객체가 bean이 아닙니다. spring container과 관리하는 객체만 bean입니다.\n## 5. ioc와 di\n다음 controller는 service를 직접 생성합니다.\n[java]\npublic class studycontroller {\n    private final studyservice studyservice = new studyservice();\n}\n이 구조에서는 개발자가 모든 참조 필드의 객체를 직접 생성해야 합니다.\n만약 studyservice에도 필드를 초기화 해야한다면 controller에서 studyservice를 초기화 하기 위한 객체도 생성해야합니다.\nspring에서는 bean을 통해 이 문제를 해결합니다.\n[java]\n@restcontroller\npublic class studycontroller {\n    private final studyservice studyservice;\n\n    public studycontroller(studyservice studyservice) {\n        this.studyservice = studyservice;\n    }\n}\nstudyservice와 studycontroller가 spring container에서 관리하는 bean 대상일 때, spring은 studycontroller를 초기화 하기 위해 자동으로 생성자를 이용해 필드에 spring container에서 관리하는 bean을 자도으로 주입시켜 줍니다.\nspring container는 먼저 `studyservice` bean을 생성합니다. 그다음 `studycontroller`의 생성자에 해당 bean을 전달해 controller 객체를 완성합니다.\n이를 통해 두 가지 개념을 알 수 있습니다.\nioc(inversion of control, 제어의 역전): 객체의 생성, 생명주기 관리(객체의 생성과 삭제), 의존성 설정을 개발자가 아닌 스프링 컨테이너가 대신 수행하는 설계 원칙\ndi(dependency injection, 의존성 주입): 객체 간의 결합도를 낮추고 유연성과 유지보수성을 높이기 위해, 객체가 필요로 하는 의존성(다른 객체)을 직접 생성하지 않고 **외부에서 주입**해주는 디자인 패턴\ndi는 ioc를 구현하는 대표적인 방법입니다.\n## 6. spring boot\nspring framework만 사용해도 애플리케이션을 만들 수 있지만, 웹 서버·라이브러리 버전·bean 설정 등을 직접 조합해야 하는 부분이 많습니다. spring boot는 spring framework 위에서 다음 작업을 단순화합니다.\n### starter\n기능을 시작하는 데 필요한 관련 라이브러리 묶음을 제공합니다.\n[javascript]\nimplementation 'org.springframework.boot:spring-boot-starter-web'\n이 한 의존성에는 spring mvc, json 처리, 기본 웹 서버 등 웹 애플리케이션에 필요한 여러 의존성이 함께 연결됩니다.\n### auto-configuration\n현재 프로젝트에 추가된 라이브러리와 개발자가 작성한 설정을 보고 필요한 기본 설정을 구성합니다.\n예를 들어 spring web 의존성이 존재하면 spring boot는 mvc 웹 애플리케이션에 필요한 기본 설정, 내장 웹 서버와 json 변환기를 준비합니다.\n자동 구성은 무조건 고정되는 설정이 아닙니다. 개발자가 직접 bean이나 설정을 정의하면 필요한 부분을 교체할 수 있습니다.\n### embedded server\n별도의 tomcat 서버에 애플리케이션 파일을 복사하지 않아도 됩니다. 애플리케이션 안에 포함된 웹 서버를 java 프로그램과 함께 실행합니다.\ntomcat은 스프링 앞단에서 실제 클라이언트의 요청을 받는 서버라고 생각하면 편합니다.\n[bash]\n./gradlew bootrun\nspring boot 애플리케이션을 실행하면 내장 tomcat이 시작되고, 기본적으로 8080 포트에서 http 요청을 기다립니다.\n### externalized configuration\n`application.yaml`, 환경변수, 명령행 인자 등으로 실행 환경에 따라 설정을 변경할 수 있습니다.\n[yaml]\nserver:\n  port: 8080\n## 7. spring과 spring boot의 관계\n구분\t담당하는 역할\nspring framework\tbean, di, mvc, transaction 같은 핵심 기능을 제공합니다.\nspring boot\tspring 프로젝트를 빠르게 구성하고 실행할 수 있도록 starter, 자동 구성과 내장 서버 등을 제공합니다.\nspring boot가 spring을 대체하는 것은 아닙니다. spring boot 애플리케이션 내부에서도 spring framework의 container, bean, mvc와 transaction이 동작합니다.\n## 8. @springbootapplication\n[java]\n@springbootapplication\npublic class studymateapplication {\n    public static void main(string[] args) {\n        springapplication.run(studymateapplication.class, args);\n    }\n}\n`@springbootapplication`은 다음 세 역할을 묶은 편의 애너테이션입니다.\n`@springbootapplication`에는 세 가지 핵심 역할이 포함됩니다.\n- `@springbootconfiguration`: 이 클래스가 주요 설정 클래스임을 표시합니다.\n- `@enableautoconfiguration`: 의존성과 설정을 바탕으로 자동 구성을 활성화합니다.\n- `@componentscan`: 현재 패키지 아래에서 component 계열 클래스를 탐색합니다.\n메인 클래스는 프로젝트의 최상위 루트 패키지에 두는 것이 좋습니다. 그래야 하위 패키지의 controller, service, entity와 repository를 탐색하기 쉽습니다.\n## 9. 애플리케이션 시작 흐름\n애플리케이션은 다음 순서로 시작됩니다.\n1. jvm이 `main()`을 실행합니다.\n2. `springapplication.run()`이 호출됩니다.\n3. `applicationcontext`가 생성됩니다.\n4. 자동 구성 후보를 확인합니다.\n5. component scan으로 bean 후보를 탐색합니다.\n6. bean을 생성하고 di를 수행합니다.\n7. 내장 웹 서버를 시작합니다.\n8. http 요청을 기다립니다.\n## 공식 참고 문서\n- [spring ioc container와 bean](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)\n- [spring boot auto-configuration](https://docs.spring.io/spring-boot/reference/using/auto-configuration.html)\n- [spring boot build systems와 starters](https://docs.spring.io/spring-boot/reference/using/build-systems.html)\n- [`@springbootapplication`](https://docs.spring.io/spring-boot/api/java/org/springframework/boot/autoconfigure/springbootapplication.html)[ api](https://docs.spring.io/spring-boot/api/java/org/springframework/boot/autoconfigure/springbootapplication.html)\n- [spring boot 코드 구조](https://docs.spring.io/spring-boot/reference/using/structuring-your-code.html)"
  },
  {
    "id": "spring-chapter-00-java",
    "bookId": "spring",
    "title": "Java 기본 문법과 객체지향, Lombok",
    "blocks": [
      {
        "id": "spring-chapter-00-java-block-001",
        "kind": "paragraph",
        "content": "Spring은 Java 위에서 동작합니다. 따라서 Spring 애너테이션을 외우기 전에 Java 클래스, 객체, 생성자, 인터페이스, 제네릭 같은 기본 구조를 먼저 이해해야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-002",
        "kind": "heading",
        "content": "## 1. OOP(Object-Oriented Programming)",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-003",
        "kind": "paragraph",
        "content": "Java는 객체지향 언어로 객체의 상호작용을 기반으로 프로그램을 설게합니다.\n예를 들어 Study 조회 API 하나만 보더라도 한 객체가 모든 일을 처리하지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-004",
        "kind": "table",
        "content": "객체\t맡은 역할\n`StudyController`\tHTTP 요청을 받습니다.\n`StudyService`\t조회 작업의 순서를 처리합니다.\n`StudyRepository`\tDB에서 Study를 조회합니다.\n`StudyEntity`\tDB에 저장된 Study 한 건을 표현합니다.\n`StudyResponse`\t클라이언트에게 전달할 응답 형태를 표현합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-java-block-005",
        "kind": "paragraph",
        "content": "각 객체는 하나의 역할만을 가지고 서로 필요한 객체를 사용하면서 기능이 완성됩니다.\n같이 보면 좋은거:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-006",
        "kind": "heading",
        "content": "## 2. 클래스와 객체",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-007",
        "kind": "paragraph",
        "content": "클래스는 객체를 만들기 위한 설계입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-008",
        "kind": "code",
        "content": "[java]\npublic class Study {\n    private String title;\n    private String content;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-009",
        "kind": "paragraph",
        "content": "이 클래스만 작성했다고 실제 Study 데이터가 생긴 것은 아닙니다. 객체는 클래스를 바탕으로 메모리에 만들어진 실제 값입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-010",
        "kind": "code",
        "content": "[java]\nStudy study = new Study();",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-011",
        "kind": "paragraph",
        "content": "여기서 `Study`는 클래스이고, `study`는 생성된 객체를 가리키는 변수입니다. `new Study()`가 실제 Study 객체를 메모리에 생성합니다.\nSpring에서는 모든 객체를 개발자가 직접 `new`로 만들지는 않습니다. 어떤 객체는 Spring Container가 만들어 Bean으로 관리합니다. 하지만 Spring이 대신 만들어 준다고 해도 기본은 Java 객체입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-012",
        "kind": "heading",
        "content": "## 3. 필드와 메서드",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-013",
        "kind": "paragraph",
        "content": "필드는 객체가 가진 상태, 즉 데이터를 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-014",
        "kind": "code",
        "content": "[java]\nprivate String title;\nprivate String content;",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-015",
        "kind": "paragraph",
        "content": "메서드는 객체가 수행할 수 있는 동작을 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-016",
        "kind": "code",
        "content": "[java]\npublic void update(String title, String content) {\n    this.title = title;\n    this.content = content;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-017",
        "kind": "paragraph",
        "content": "`this`는 현재 객체 자신을 뜻합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-018",
        "kind": "code",
        "content": "[java]\nthis.title = title;",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-019",
        "kind": "paragraph",
        "content": "왼쪽의 `this.title`은 객체의 필드이고, 오른쪽의 `title`은 메서드로 전달받은 매개변수입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-020",
        "kind": "heading",
        "content": "## 4. 접근 제어자",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-021",
        "kind": "paragraph",
        "content": "접근 제어자는 클래스, 필드, 생성자, 메서드를 어디에서 사용할 수 있는지 제한합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-022",
        "kind": "table",
        "content": "접근 제어자\t의미\n`public`\t어디서든 접근 가능\n`protected`\t같은 패키지 또는 상속 관계에서 접근 가능\npackage-private\n`(default)`\t접근 제어자를 쓰지 않은 상태, 같은 패키지에서 접근 가능\n`private`\t같은 클래스 내부에서만 접근 가능",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-java-block-023",
        "kind": "paragraph",
        "content": "Entity의 필드는 보통 `private`으로 둡니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-024",
        "kind": "code",
        "content": "[java]\nprivate String title;",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-025",
        "kind": "paragraph",
        "content": "외부에서 다음처럼 필드를 직접 변경하지 못하게 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-026",
        "kind": "code",
        "content": "[java]\nstudy.title = \"수정된 제목\";",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-027",
        "kind": "paragraph",
        "content": "대신 객체가 허용한 메서드를 통해 변경합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-028",
        "kind": "code",
        "content": "[java]\nstudy.update(\"수정된 제목\", \"수정된 내용\");",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-029",
        "kind": "paragraph",
        "content": "이렇게 하면 객체의 상태를 아무 곳에서나 바꾸지 않고, 의미 있는 동작을 통해 바꿀 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-030",
        "kind": "heading",
        "content": "## 5. 캡슐화",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-031",
        "kind": "paragraph",
        "content": "캡슐화는 객체의 내부 데이터를 외부에 그대로 열어 두지 않고, 필요한 메서드를 통해 사용하게 만드는 방식입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-032",
        "kind": "code",
        "content": "[java]\npublic class StudyEntity {\n    private String title;\n\n    public String getTitle() { // getter\n        return title;\n    }\n\n    public void updateTitle(String title) { // setter\n        this.title = title;\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-033",
        "kind": "paragraph",
        "content": "`title` 필드는 외부에서 직접 바꿀 수 없지만, `getTitle()`로 읽고 `updateTitle()`로 의도 있는 변경을 수행할 수 있습니다.\n입문 단계에서는 다음 기준을 사용합니다.\n입문 단계에서는 다음 기준을 사용합니다.\n- 값을 외부에서 읽어야 한다면 Getter를 사용합니다.\n- Entity의 값을 아무 곳에서나 바꾸게 하지 않기 위해 전체 Setter는 습관적으로 붙이지 않습니다.\n- 상태 변경에는 `update()`, `validateOwner()`처럼 의도가 드러나는 메서드를 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-034",
        "kind": "heading",
        "content": "## 6. Getter와 Setter",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-035",
        "kind": "paragraph",
        "content": "Getter는 필드 값을 읽는 메서드입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-036",
        "kind": "code",
        "content": "[java]\nprivate String title;\n\npublic String getTitle() {\n    return title;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-037",
        "kind": "paragraph",
        "content": "Setter는 필드 값을 바꾸는 메서드입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-038",
        "kind": "code",
        "content": "[java]\npublic void setTitle(String title) {\n    this.title = title;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-039",
        "kind": "paragraph",
        "content": "Lombok의 `@Getter`와 `@Setter`는 이 반복 코드를 컴파일 과정에서 만들어 줍니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-040",
        "kind": "code",
        "content": "[java]\n@Getter\n@Setter\npublic class StudyRequest {\n    private String title;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-041",
        "kind": "paragraph",
        "content": "위 코드는 대략 다음 메서드를 가지게 됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-042",
        "kind": "code",
        "content": "[java]\npublic String getTitle() {\n    return title;\n}\n\npublic void setTitle(String title) {\n    this.title = title;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-043",
        "kind": "paragraph",
        "content": "다만 Entity에는 습관적으로 `@Setter`를 붙이지 않습니다. Setter는 모든 값을 외부에서 자유롭게 바꿀 수 있게 만들기 때문에 예기치 못한 문제가 발생할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-044",
        "kind": "heading",
        "content": "## 7. 생성자",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-045",
        "kind": "paragraph",
        "content": "생성자는 객체가 만들어질 때 실행되는 특별한 메서드입니다. 클래스 이름과 같고 반환 타입을 쓰지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-046",
        "kind": "code",
        "content": "[java]\npublic StudyEntity(String title, String content) {\n    this.title = title;\n    this.content = content;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-047",
        "kind": "code",
        "content": "[java]\nStudyEntity study = new StudyEntity(\n        \"Spring Boot 스터디\",\n        \"매주 월요일 진행\"\n);",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-048",
        "kind": "paragraph",
        "content": "생성자를 사용하면 객체가 처음부터 필요한 값을 가진 상태로 만들어집니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-049",
        "kind": "heading",
        "content": "## 8. 기본 생성자",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-050",
        "kind": "paragraph",
        "content": "매개변수가 없는 생성자를 기본 생성자라고 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-051",
        "kind": "code",
        "content": "[java]\npublic StudyEntity() {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-052",
        "kind": "paragraph",
        "content": "JPA Entity에는 기본 생성자가 필요합니다. JPA 구현체가 DB 조회 결과를 바탕으로 Entity 객체를 만들 때 사용할 수 있어야 하기 때문입니다.\n하지만 외부 코드에서 의미 없는 빈 Entity를 쉽게 만들지 못하게 하려면 `protected` 기본 생성자를 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-053",
        "kind": "code",
        "content": "[java]\n@NoArgsConstructor(access = AccessLevel.PROTECTED)\npublic class StudyEntity {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-054",
        "kind": "paragraph",
        "content": "Lombok이 만드는 코드는 다음과 비슷합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-055",
        "kind": "code",
        "content": "[java]\nprotected StudyEntity() {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-056",
        "kind": "heading",
        "content": "## 9. final 필드",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-057",
        "kind": "code",
        "content": "[java]\nprivate final StudyRepository studyRepository;",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-058",
        "kind": "paragraph",
        "content": "`final` 필드는 생성된 뒤 다른 값으로 다시 대입할 수 없습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-059",
        "kind": "code",
        "content": "[java]\nthis.studyRepository = studyRepository;",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-060",
        "kind": "paragraph",
        "content": "생성자 안에서 한 번 값이 들어가면 이후에는 다음처럼 바꿀 수 없습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-061",
        "kind": "code",
        "content": "[java]\nthis.studyRepository = anotherRepository; // 불가능",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-062",
        "kind": "paragraph",
        "content": "Service가 실행 중간에 다른 Repository로 바뀌면 안 됩니다. 따라서 필수 의존성은 `final` 필드로 두고 생성자를 통해 받는 방식이 명확합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-063",
        "kind": "heading",
        "content": "## 10. Interface를 제대로 이해하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-064",
        "kind": "paragraph",
        "content": "Interface는 단순히 “메서드 이름만 적는 파일”이 아닙니다. **사용하는 쪽과 구현하는 쪽 사이의 약속을 타입으로 표현하는 Java 문법**입니다.\n예를 들어 비밀번호를 처리하는 코드가 다음 기능을 필요로 한다고 가정합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-065",
        "kind": "code",
        "content": "[plain text]\n비밀번호를 저장 가능한 형태로 변환한다.\n입력 비밀번호와 저장된 값을 비교한다.",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-066",
        "kind": "paragraph",
        "content": "이 기능의 약속을 Interface로 표현할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-067",
        "kind": "code",
        "content": "[java]\npublic interface PasswordEncoder {\n\n    String encode(String rawPassword);\n\n    boolean matches(\n            String rawPassword,\n            String encodedPassword\n    );\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-068",
        "kind": "paragraph",
        "content": "Interface는 **어떻게 처리할 것인지**보다 **어떤 기능을 제공해야 하는지**를 먼저 정의합니다.\n`PasswordEncoder` Interface는 구현체가 `encode()`와 `matches()` 기능을 제공해야 한다는 약속을 정의합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-069",
        "kind": "heading",
        "content": "### Interface 자체로 객체를 만들 수는 없다",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-070",
        "kind": "paragraph",
        "content": "Interface는 구현 코드가 완성된 일반 클래스가 아니므로 다음처럼 직접 객체를 만들 수 없습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-071",
        "kind": "code",
        "content": "[java]\nPasswordEncoder encoder =\n        new PasswordEncoder(); // 컴파일 오류",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-072",
        "kind": "paragraph",
        "content": "실제 동작을 작성한 구현 클래스가 필요합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-073",
        "kind": "code",
        "content": "[java]\npublic class SimplePasswordEncoder\n        implements PasswordEncoder {\n\n    @Override\n    public String encode(String rawPassword) {\n        return \"encoded-\" + rawPassword;\n    }\n\n    @Override\n    public boolean matches(\n            String rawPassword,\n            String encodedPassword\n    ) {\n        return encode(rawPassword)\n                .equals(encodedPassword);\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-074",
        "kind": "paragraph",
        "content": "`implements`는 해당 클래스가 Interface의 약속을 구현한다는 뜻입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-075",
        "kind": "table",
        "content": "구분\t역할\n`PasswordEncoder`\t사용할 수 있는 기능의 약속을 정의하는 Interface입니다.\n`SimplePasswordEncoder`\t그 약속에 맞는 실제 동작을 작성한 구현체입니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-java-block-076",
        "kind": "heading",
        "content": "### Interface를 타입으로 사용하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-077",
        "kind": "paragraph",
        "content": "변수 타입은 Interface로 두고 실제 객체는 구현 클래스로 만들 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-078",
        "kind": "code",
        "content": "[java]\nPasswordEncoder encoder =\n        new SimplePasswordEncoder();",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-079",
        "kind": "paragraph",
        "content": "왼쪽과 오른쪽의 타입이 다른 것처럼 보이지만, `SimplePasswordEncoder`가 `PasswordEncoder`를 구현했기 때문에 가능합니다.\n이렇게 작성하면 사용하는 코드는 구체적인 구현 방식보다 Interface가 제공하는 기능에 의존합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-080",
        "kind": "code",
        "content": "[java]\npublic class UserService {\n\n    private final PasswordEncoder passwordEncoder;\n\n    public UserService(\n            PasswordEncoder passwordEncoder\n    ) {\n        this.passwordEncoder = passwordEncoder;\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-081",
        "kind": "paragraph",
        "content": "`UserService`는 BCrypt인지 다른 방식인지 직접 결정하지 않습니다. `encode()`와 `matches()`를 제공하는 객체가 필요하다는 사실만 알고 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-082",
        "kind": "heading",
        "content": "### 구현체를 바꿀 수 있는 이유",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-083",
        "kind": "code",
        "content": "[java]\nPasswordEncoder encoder =\n        new SimplePasswordEncoder();",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-084",
        "kind": "paragraph",
        "content": "다른 구현체가 같은 Interface를 구현한다면 사용하는 코드는 크게 바꾸지 않고 교체할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-085",
        "kind": "code",
        "content": "[java]\nPasswordEncoder encoder =\n        new AnotherPasswordEncoder();",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-086",
        "kind": "paragraph",
        "content": "이 구조를 이용하면 테스트용 구현체와 실제 구현체를 나누거나, 기술 선택을 한곳에서 관리하기 쉽습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-087",
        "kind": "heading",
        "content": "### 다형성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-088",
        "kind": "paragraph",
        "content": "같은 Interface 타입으로 서로 다른 구현 객체를 다룰 수 있는 성질을 다형성이라고 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-089",
        "kind": "code",
        "content": "[java]\nList<String> names = new ArrayList<>();",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-090",
        "kind": "paragraph",
        "content": "이 코드에서도 왼쪽은 `List` Interface이고 오른쪽은 `ArrayList` 구현 클래스입니다.\n필요에 따라 다른 구현체를 사용할 수도 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-091",
        "kind": "code",
        "content": "[java]\nList<String> names = new LinkedList<>();",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-092",
        "kind": "paragraph",
        "content": "사용하는 코드는 `add()`, `get()` 같은 `List`의 약속을 기준으로 작성합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-093",
        "kind": "heading",
        "content": "### 오버라이드",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-094",
        "kind": "paragraph",
        "content": "구현 클래스가 Interface의 메서드를 구현할 때 `@Override`를 붙입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-095",
        "kind": "code",
        "content": "[java]\n@Override\npublic String encode(String rawPassword) {\n    return ...;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-096",
        "kind": "paragraph",
        "content": "컴파일러가 정말 상위 타입의 메서드를 올바르게 구현했는지 검사할 수 있고, 코드를 읽는 사람도 새 메서드가 아니라 약속된 메서드의 구현이라는 사실을 알 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-097",
        "kind": "heading",
        "content": "### Interface에는 무엇을 작성할 수 있는가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-098",
        "kind": "paragraph",
        "content": "입문 단계에서는 추상 메서드의 약속에 집중합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-099",
        "kind": "code",
        "content": "[java]\npublic interface StatusCode {\n    int getStatus();\n    String getMessage();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-100",
        "kind": "paragraph",
        "content": "Java Interface는 상수, `default` 메서드, `static` 메서드 등도 가질 수 있지만, 처음에는 다음 기준을 먼저 이해합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-101",
        "kind": "code",
        "content": "[plain text]\nInterface\n→ 외부에 제공할 기능의 형태를 정의\n\nImplementation\n→ 그 기능이 실제로 동작하는 로직을 작성",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-102",
        "kind": "heading",
        "content": "### Spring DI와 Interface",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-103",
        "kind": "paragraph",
        "content": "Spring은 생성자 매개변수의 타입을 보고 주입할 Bean을 찾습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-104",
        "kind": "code",
        "content": "[java]\npublic UserService(\n        PasswordEncoder passwordEncoder\n) {\n    this.passwordEncoder = passwordEncoder;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-105",
        "kind": "paragraph",
        "content": "설정에서 구현 객체를 Bean으로 등록할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-106",
        "kind": "code",
        "content": "[java]\n@Bean\npublic PasswordEncoder passwordEncoder() {\n    return new BCryptPasswordEncoder();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-107",
        "kind": "code",
        "content": "[plain text]\n생성자가 요구하는 타입\n→ PasswordEncoder\n\nSpring Container에 등록된 객체\n→ BCryptPasswordEncoder\n\n두 타입의 관계\n→ BCryptPasswordEncoder implements PasswordEncoder\n\n결과\n→ Spring이 구현 객체를 생성자에 주입",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-108",
        "kind": "heading",
        "content": "### JPA를 이해할 때 Interface가 중요한 이유",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-109",
        "kind": "paragraph",
        "content": "JPA는 정확히 말하면 하나의 Java Interface가 아니라 **ORM 동작을 정의한 표준 명세**입니다. 이 명세에는 애너테이션, Interface와 동작 규칙이 포함됩니다.\n대표적인 핵심 Interface가 `EntityManager`입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-110",
        "kind": "code",
        "content": "[java]\npublic interface EntityManager {\n    void persist(Object entity);\n    <T> T find(Class<T> entityClass, Object primaryKey);\n    void remove(Object entity);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-111",
        "kind": "paragraph",
        "content": "개발자는 JPA가 정한 `EntityManager` API를 기준으로 작성할 수 있지만, Interface만으로는 SQL이 실행되지 않습니다. 실제 동작을 제공하는 JPA 구현체가 필요합니다.\nStudyMate의 Spring Boot 구성에서는 일반적으로 **Hibernate ORM**이 JPA 구현체로 사용됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-112",
        "kind": "code",
        "content": "[plain text]\nJakarta Persistence, JPA\n→ 표준 명세와 API\n\nEntityManager\n→ JPA가 정의한 핵심 Interface\n\nHibernate ORM\n→ JPA 명세를 실제로 구현\n→ Entity 상태 관리\n→ SQL 생성\n→ JDBC를 통해 DB와 통신",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-113",
        "kind": "paragraph",
        "content": "또한 `JpaRepository`는 JPA 표준 Interface가 아니라 **Spring Data JPA가 제공하는 Repository Interface**입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-114",
        "kind": "code",
        "content": "[java]\npublic interface StudyRepository\n        extends JpaRepository<StudyEntity, Long> {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-115",
        "kind": "paragraph",
        "content": "이 구조는 뒤에서 다음처럼 연결됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-116",
        "kind": "code",
        "content": "[plain text]\nStudyRepository\n→ 개발자가 선언한 Interface\n\nJpaRepository\n→ Spring Data JPA가 제공하는 Interface\n\nSpring Data JPA\n→ 런타임 Proxy 생성\n→ 기본 CRUD는 SimpleJpaRepository에 위임\n\nSimpleJpaRepository\n→ JPA EntityManager 사용\n\nHibernate\n→ EntityManager 동작 구현과 SQL 실행",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-117",
        "kind": "paragraph",
        "content": "즉, “JPA가 Repository Interface를 구현한다”라고 단순화하면 여러 계층이 섞입니다. 다음 세 가지를 구분해야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-118",
        "kind": "code",
        "content": "[plain text]\n1. JPA\n→ ORM 표준 명세\n\n2. Hibernate\n→ JPA 구현체\n\n3. Spring Data JPA\n→ JPA 위에서 Repository 개발을 편하게 해 주는 Spring 프로젝트",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-119",
        "kind": "paragraph",
        "content": "Chapter 00의 DB·JPA 페이지와 Chapter 01의 `StudyRepository`에서 이 구조를 실제 코드로 다시 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-120",
        "kind": "heading",
        "content": "### Chapter 04의 Interface 사용",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-121",
        "kind": "paragraph",
        "content": "공통 오류 코드도 Interface로 약속을 정의합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-122",
        "kind": "code",
        "content": "[java]\npublic interface StatusCode {\n    int getStatus();\n    String getMessage();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-123",
        "kind": "code",
        "content": "[java]\npublic enum StudyStatusCode\n        implements StatusCode {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-124",
        "kind": "paragraph",
        "content": "Study 오류와 Todo 오류가 서로 다른 enum이어도 Handler는 `StatusCode` 타입으로 동일하게 처리할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-125",
        "kind": "heading",
        "content": "## 11. 상속",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-126",
        "kind": "paragraph",
        "content": "상속은 기존 클래스의 성격을 이어받아 새로운 클래스를 만드는 방식입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-127",
        "kind": "code",
        "content": "[java]\npublic class ApplicationException extends RuntimeException {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-128",
        "kind": "code",
        "content": "[java]\npublic class StudyNotFoundException\n        extends ApplicationException {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-129",
        "kind": "code",
        "content": "[plain text]\nRuntimeException\n└── ApplicationException\n    └── StudyNotFoundException",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-130",
        "kind": "paragraph",
        "content": "Chapter 04에서는 `StudyNotFoundException`이 `ApplicationException`의 한 종류이기 때문에 전역 예외 처리기가 한 번에 처리할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-131",
        "kind": "heading",
        "content": "## 12. 제네릭",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-132",
        "kind": "paragraph",
        "content": "제네릭은 클래스나 메서드가 다룰 타입을 나중에 정할 수 있게 하는 문법입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-133",
        "kind": "code",
        "content": "[java]\npublic class ApiResponse<T> {\n    private T data;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-134",
        "kind": "code",
        "content": "[plain text]\nApiResponse<StudyResponse>\n→ data가 StudyResponse 타입\n\nApiResponse<Long>\n→ data가 Long 타입\n\nApiResponse<List<StudySummaryResponse>>\n→ data가 StudySummaryResponse 목록 타입",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-135",
        "kind": "paragraph",
        "content": "제네릭은 Chapter 04 공통 응답에서 중요하게 다시 다룹니다. 지금은 `<T>`가 “나중에 실제 타입으로 바뀌는 자리”라고 이해하면 충분합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-136",
        "kind": "heading",
        "content": "## 13. Enum",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-137",
        "kind": "paragraph",
        "content": "Enum은 정해진 값 중 하나만 사용할 수 있게 하는 타입입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-138",
        "kind": "code",
        "content": "[java]\npublic enum TodoStatus {\n    PENDING,\n    DONE\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-139",
        "kind": "paragraph",
        "content": "문자열로 상태를 표현하면 오타나 제각각의 표현이 들어갈 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-140",
        "kind": "code",
        "content": "[plain text]\n\"DONE\"\n\"done\"\n\"finish\"\n\"완료\"",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-141",
        "kind": "paragraph",
        "content": "Enum을 사용하면 가능한 값을 코드에서 제한할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-142",
        "kind": "code",
        "content": "[java]\nTodoStatus status = TodoStatus.PENDING;",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-143",
        "kind": "heading",
        "content": "## 14. Java 애너테이션",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-144",
        "kind": "paragraph",
        "content": "`@Getter`, `@Service`, `@Entity`처럼 `@`로 시작하는 표현을 애너테이션이라고 합니다. 애너테이션은 코드에 추가 정보를 붙입니다.\n하지만 모든 애너테이션이 같은 방식으로 동작하지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-145",
        "kind": "table",
        "content": "종류\t예시\nLombok\t`@Getter`, `@RequiredArgsConstructor`\nSpring\t`@Service`, `@RestController`\nJPA\t`@Entity`, `@ManyToOne`\nValidation\t`@NotBlank`, `@Size`",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-java-block-146",
        "kind": "heading",
        "content": "## 15. Lombok의 사용 예시",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-147",
        "kind": "paragraph",
        "content": "Lombok은 Java에서 반복적으로 작성하는 코드를 컴파일 과정에서 생성해 주는 도구입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-148",
        "kind": "heading",
        "content": "### @Getter",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-149",
        "kind": "code",
        "content": "[java]\n@Getter\npublic class StudyResponse {\n    private Long id;\n    private String title;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-150",
        "kind": "paragraph",
        "content": "대략 다음 메서드를 생성합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-151",
        "kind": "code",
        "content": "[java]\npublic Long getId() {\n    return id;\n}\n\npublic String getTitle() {\n    return title;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-152",
        "kind": "heading",
        "content": "### @NoArgsConstructor",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-153",
        "kind": "code",
        "content": "[java]\n@NoArgsConstructor\npublic class CreateStudyRequest {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-154",
        "kind": "paragraph",
        "content": "기본 생성자를 만듭니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-155",
        "kind": "code",
        "content": "[java]\npublic CreateStudyRequest() {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-156",
        "kind": "heading",
        "content": "### @RequiredArgsConstructor",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-157",
        "kind": "code",
        "content": "[java]\n@RequiredArgsConstructor\npublic class StudyService {\n    private final StudyRepository studyRepository;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-158",
        "kind": "paragraph",
        "content": "초기화되지 않은 `final` 필드를 받는 생성자를 만듭니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-159",
        "kind": "code",
        "content": "[java]\npublic StudyService(StudyRepository studyRepository) {\n    this.studyRepository = studyRepository;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-160",
        "kind": "paragraph",
        "content": "중요한 점은 다음입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-161",
        "kind": "code",
        "content": "[plain text]\nLombok\n→ 생성자 코드를 만든다.\n\nSpring\n→ 생성자를 호출하면서 Bean을 전달한다.",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-java-block-162",
        "kind": "paragraph",
        "content": "`@RequiredArgsConstructor`가 DI를 수행하는 것이 아닙니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-java-block-163",
        "kind": "heading",
        "content": "## 공식 참고 문서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-java-block-164",
        "kind": "paragraph",
        "content": "- [Spring IoC Container와 Bean](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)\n- [Spring Boot Auto-configuration](https://docs.spring.io/spring-boot/reference/using/auto-configuration.html)\n- [Spring Boot Build Systems와 Starters](https://docs.spring.io/spring-boot/reference/using/build-systems.html)\n- [Gradle Core Concepts](https://docs.gradle.org/current/userguide/gradle_basics.html)\n- [Gradle Wrapper](https://docs.gradle.org/current/userguide/gradle_wrapper.html)\n- [Java Classes and Objects](https://dev.java/learn/classes-objects/)\n- [Spring MVC Annotated Controllers](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller.html)\n- [Spring Data JPA Repository Core Concepts](https://docs.spring.io/spring-data/jpa/reference/repositories/core-concepts.html)",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "9496e559a65083d9a1ce01162e146617",
    "sourceFile": "notion/chapter-00-java-lombok.md",
    "chapterLabel": "Chapter 00 · 기본 개념",
    "objective": "이후 Spring 코드를 읽는 데 필요한 Java 문법과 객체지향 개념을 복습합니다.",
    "readingMinutes": 35,
    "order": 12,
    "parentId": "spring-chapter-00",
    "practiceUnitIds": [],
    "readOnly": true,
    "kind": "course",
    "searchText": "java 기본 문법과 객체지향, lombok\n이후 spring 코드를 읽는 데 필요한 java 문법과 객체지향 개념을 복습합니다.\nspring은 java 위에서 동작합니다. 따라서 spring 애너테이션을 외우기 전에 java 클래스, 객체, 생성자, 인터페이스, 제네릭 같은 기본 구조를 먼저 이해해야 합니다.\n## 1. oop(object-oriented programming)\njava는 객체지향 언어로 객체의 상호작용을 기반으로 프로그램을 설게합니다.\n예를 들어 study 조회 api 하나만 보더라도 한 객체가 모든 일을 처리하지 않습니다.\n객체\t맡은 역할\n`studycontroller`\thttp 요청을 받습니다.\n`studyservice`\t조회 작업의 순서를 처리합니다.\n`studyrepository`\tdb에서 study를 조회합니다.\n`studyentity`\tdb에 저장된 study 한 건을 표현합니다.\n`studyresponse`\t클라이언트에게 전달할 응답 형태를 표현합니다.\n각 객체는 하나의 역할만을 가지고 서로 필요한 객체를 사용하면서 기능이 완성됩니다.\n같이 보면 좋은거:\n## 2. 클래스와 객체\n클래스는 객체를 만들기 위한 설계입니다.\n[java]\npublic class study {\n    private string title;\n    private string content;\n}\n이 클래스만 작성했다고 실제 study 데이터가 생긴 것은 아닙니다. 객체는 클래스를 바탕으로 메모리에 만들어진 실제 값입니다.\n[java]\nstudy study = new study();\n여기서 `study`는 클래스이고, `study`는 생성된 객체를 가리키는 변수입니다. `new study()`가 실제 study 객체를 메모리에 생성합니다.\nspring에서는 모든 객체를 개발자가 직접 `new`로 만들지는 않습니다. 어떤 객체는 spring container가 만들어 bean으로 관리합니다. 하지만 spring이 대신 만들어 준다고 해도 기본은 java 객체입니다.\n## 3. 필드와 메서드\n필드는 객체가 가진 상태, 즉 데이터를 표현합니다.\n[java]\nprivate string title;\nprivate string content;\n메서드는 객체가 수행할 수 있는 동작을 표현합니다.\n[java]\npublic void update(string title, string content) {\n    this.title = title;\n    this.content = content;\n}\n`this`는 현재 객체 자신을 뜻합니다.\n[java]\nthis.title = title;\n왼쪽의 `this.title`은 객체의 필드이고, 오른쪽의 `title`은 메서드로 전달받은 매개변수입니다.\n## 4. 접근 제어자\n접근 제어자는 클래스, 필드, 생성자, 메서드를 어디에서 사용할 수 있는지 제한합니다.\n접근 제어자\t의미\n`public`\t어디서든 접근 가능\n`protected`\t같은 패키지 또는 상속 관계에서 접근 가능\npackage-private\n`(default)`\t접근 제어자를 쓰지 않은 상태, 같은 패키지에서 접근 가능\n`private`\t같은 클래스 내부에서만 접근 가능\nentity의 필드는 보통 `private`으로 둡니다.\n[java]\nprivate string title;\n외부에서 다음처럼 필드를 직접 변경하지 못하게 합니다.\n[java]\nstudy.title = \"수정된 제목\";\n대신 객체가 허용한 메서드를 통해 변경합니다.\n[java]\nstudy.update(\"수정된 제목\", \"수정된 내용\");\n이렇게 하면 객체의 상태를 아무 곳에서나 바꾸지 않고, 의미 있는 동작을 통해 바꿀 수 있습니다.\n## 5. 캡슐화\n캡슐화는 객체의 내부 데이터를 외부에 그대로 열어 두지 않고, 필요한 메서드를 통해 사용하게 만드는 방식입니다.\n[java]\npublic class studyentity {\n    private string title;\n\n    public string gettitle() { // getter\n        return title;\n    }\n\n    public void updatetitle(string title) { // setter\n        this.title = title;\n    }\n}\n`title` 필드는 외부에서 직접 바꿀 수 없지만, `gettitle()`로 읽고 `updatetitle()`로 의도 있는 변경을 수행할 수 있습니다.\n입문 단계에서는 다음 기준을 사용합니다.\n입문 단계에서는 다음 기준을 사용합니다.\n- 값을 외부에서 읽어야 한다면 getter를 사용합니다.\n- entity의 값을 아무 곳에서나 바꾸게 하지 않기 위해 전체 setter는 습관적으로 붙이지 않습니다.\n- 상태 변경에는 `update()`, `validateowner()`처럼 의도가 드러나는 메서드를 사용합니다.\n## 6. getter와 setter\ngetter는 필드 값을 읽는 메서드입니다.\n[java]\nprivate string title;\n\npublic string gettitle() {\n    return title;\n}\nsetter는 필드 값을 바꾸는 메서드입니다.\n[java]\npublic void settitle(string title) {\n    this.title = title;\n}\nlombok의 `@getter`와 `@setter`는 이 반복 코드를 컴파일 과정에서 만들어 줍니다.\n[java]\n@getter\n@setter\npublic class studyrequest {\n    private string title;\n}\n위 코드는 대략 다음 메서드를 가지게 됩니다.\n[java]\npublic string gettitle() {\n    return title;\n}\n\npublic void settitle(string title) {\n    this.title = title;\n}\n다만 entity에는 습관적으로 `@setter`를 붙이지 않습니다. setter는 모든 값을 외부에서 자유롭게 바꿀 수 있게 만들기 때문에 예기치 못한 문제가 발생할 수 있습니다.\n## 7. 생성자\n생성자는 객체가 만들어질 때 실행되는 특별한 메서드입니다. 클래스 이름과 같고 반환 타입을 쓰지 않습니다.\n[java]\npublic studyentity(string title, string content) {\n    this.title = title;\n    this.content = content;\n}\n[java]\nstudyentity study = new studyentity(\n        \"spring boot 스터디\",\n        \"매주 월요일 진행\"\n);\n생성자를 사용하면 객체가 처음부터 필요한 값을 가진 상태로 만들어집니다.\n## 8. 기본 생성자\n매개변수가 없는 생성자를 기본 생성자라고 합니다.\n[java]\npublic studyentity() {\n}\njpa entity에는 기본 생성자가 필요합니다. jpa 구현체가 db 조회 결과를 바탕으로 entity 객체를 만들 때 사용할 수 있어야 하기 때문입니다.\n하지만 외부 코드에서 의미 없는 빈 entity를 쉽게 만들지 못하게 하려면 `protected` 기본 생성자를 사용합니다.\n[java]\n@noargsconstructor(access = accesslevel.protected)\npublic class studyentity {\n}\nlombok이 만드는 코드는 다음과 비슷합니다.\n[java]\nprotected studyentity() {\n}\n## 9. final 필드\n[java]\nprivate final studyrepository studyrepository;\n`final` 필드는 생성된 뒤 다른 값으로 다시 대입할 수 없습니다.\n[java]\nthis.studyrepository = studyrepository;\n생성자 안에서 한 번 값이 들어가면 이후에는 다음처럼 바꿀 수 없습니다.\n[java]\nthis.studyrepository = anotherrepository; // 불가능\nservice가 실행 중간에 다른 repository로 바뀌면 안 됩니다. 따라서 필수 의존성은 `final` 필드로 두고 생성자를 통해 받는 방식이 명확합니다.\n## 10. interface를 제대로 이해하기\ninterface는 단순히 “메서드 이름만 적는 파일”이 아닙니다. **사용하는 쪽과 구현하는 쪽 사이의 약속을 타입으로 표현하는 java 문법**입니다.\n예를 들어 비밀번호를 처리하는 코드가 다음 기능을 필요로 한다고 가정합니다.\n[plain text]\n비밀번호를 저장 가능한 형태로 변환한다.\n입력 비밀번호와 저장된 값을 비교한다.\n이 기능의 약속을 interface로 표현할 수 있습니다.\n[java]\npublic interface passwordencoder {\n\n    string encode(string rawpassword);\n\n    boolean matches(\n            string rawpassword,\n            string encodedpassword\n    );\n}\ninterface는 **어떻게 처리할 것인지**보다 **어떤 기능을 제공해야 하는지**를 먼저 정의합니다.\n`passwordencoder` interface는 구현체가 `encode()`와 `matches()` 기능을 제공해야 한다는 약속을 정의합니다.\n### interface 자체로 객체를 만들 수는 없다\ninterface는 구현 코드가 완성된 일반 클래스가 아니므로 다음처럼 직접 객체를 만들 수 없습니다.\n[java]\npasswordencoder encoder =\n        new passwordencoder(); // 컴파일 오류\n실제 동작을 작성한 구현 클래스가 필요합니다.\n[java]\npublic class simplepasswordencoder\n        implements passwordencoder {\n\n    @override\n    public string encode(string rawpassword) {\n        return \"encoded-\" + rawpassword;\n    }\n\n    @override\n    public boolean matches(\n            string rawpassword,\n            string encodedpassword\n    ) {\n        return encode(rawpassword)\n                .equals(encodedpassword);\n    }\n}\n`implements`는 해당 클래스가 interface의 약속을 구현한다는 뜻입니다.\n구분\t역할\n`passwordencoder`\t사용할 수 있는 기능의 약속을 정의하는 interface입니다.\n`simplepasswordencoder`\t그 약속에 맞는 실제 동작을 작성한 구현체입니다.\n### interface를 타입으로 사용하기\n변수 타입은 interface로 두고 실제 객체는 구현 클래스로 만들 수 있습니다.\n[java]\npasswordencoder encoder =\n        new simplepasswordencoder();\n왼쪽과 오른쪽의 타입이 다른 것처럼 보이지만, `simplepasswordencoder`가 `passwordencoder`를 구현했기 때문에 가능합니다.\n이렇게 작성하면 사용하는 코드는 구체적인 구현 방식보다 interface가 제공하는 기능에 의존합니다.\n[java]\npublic class userservice {\n\n    private final passwordencoder passwordencoder;\n\n    public userservice(\n            passwordencoder passwordencoder\n    ) {\n        this.passwordencoder = passwordencoder;\n    }\n}\n`userservice`는 bcrypt인지 다른 방식인지 직접 결정하지 않습니다. `encode()`와 `matches()`를 제공하는 객체가 필요하다는 사실만 알고 있습니다.\n### 구현체를 바꿀 수 있는 이유\n[java]\npasswordencoder encoder =\n        new simplepasswordencoder();\n다른 구현체가 같은 interface를 구현한다면 사용하는 코드는 크게 바꾸지 않고 교체할 수 있습니다.\n[java]\npasswordencoder encoder =\n        new anotherpasswordencoder();\n이 구조를 이용하면 테스트용 구현체와 실제 구현체를 나누거나, 기술 선택을 한곳에서 관리하기 쉽습니다.\n### 다형성\n같은 interface 타입으로 서로 다른 구현 객체를 다룰 수 있는 성질을 다형성이라고 합니다.\n[java]\nlist<string> names = new arraylist<>();\n이 코드에서도 왼쪽은 `list` interface이고 오른쪽은 `arraylist` 구현 클래스입니다.\n필요에 따라 다른 구현체를 사용할 수도 있습니다.\n[java]\nlist<string> names = new linkedlist<>();\n사용하는 코드는 `add()`, `get()` 같은 `list`의 약속을 기준으로 작성합니다.\n### 오버라이드\n구현 클래스가 interface의 메서드를 구현할 때 `@override`를 붙입니다.\n[java]\n@override\npublic string encode(string rawpassword) {\n    return ...;\n}\n컴파일러가 정말 상위 타입의 메서드를 올바르게 구현했는지 검사할 수 있고, 코드를 읽는 사람도 새 메서드가 아니라 약속된 메서드의 구현이라는 사실을 알 수 있습니다.\n### interface에는 무엇을 작성할 수 있는가\n입문 단계에서는 추상 메서드의 약속에 집중합니다.\n[java]\npublic interface statuscode {\n    int getstatus();\n    string getmessage();\n}\njava interface는 상수, `default` 메서드, `static` 메서드 등도 가질 수 있지만, 처음에는 다음 기준을 먼저 이해합니다.\n[plain text]\ninterface\n→ 외부에 제공할 기능의 형태를 정의\n\nimplementation\n→ 그 기능이 실제로 동작하는 로직을 작성\n### spring di와 interface\nspring은 생성자 매개변수의 타입을 보고 주입할 bean을 찾습니다.\n[java]\npublic userservice(\n        passwordencoder passwordencoder\n) {\n    this.passwordencoder = passwordencoder;\n}\n설정에서 구현 객체를 bean으로 등록할 수 있습니다.\n[java]\n@bean\npublic passwordencoder passwordencoder() {\n    return new bcryptpasswordencoder();\n}\n[plain text]\n생성자가 요구하는 타입\n→ passwordencoder\n\nspring container에 등록된 객체\n→ bcryptpasswordencoder\n\n두 타입의 관계\n→ bcryptpasswordencoder implements passwordencoder\n\n결과\n→ spring이 구현 객체를 생성자에 주입\n### jpa를 이해할 때 interface가 중요한 이유\njpa는 정확히 말하면 하나의 java interface가 아니라 **orm 동작을 정의한 표준 명세**입니다. 이 명세에는 애너테이션, interface와 동작 규칙이 포함됩니다.\n대표적인 핵심 interface가 `entitymanager`입니다.\n[java]\npublic interface entitymanager {\n    void persist(object entity);\n    <t> t find(class<t> entityclass, object primarykey);\n    void remove(object entity);\n}\n개발자는 jpa가 정한 `entitymanager` api를 기준으로 작성할 수 있지만, interface만으로는 sql이 실행되지 않습니다. 실제 동작을 제공하는 jpa 구현체가 필요합니다.\nstudymate의 spring boot 구성에서는 일반적으로 **hibernate orm**이 jpa 구현체로 사용됩니다.\n[plain text]\njakarta persistence, jpa\n→ 표준 명세와 api\n\nentitymanager\n→ jpa가 정의한 핵심 interface\n\nhibernate orm\n→ jpa 명세를 실제로 구현\n→ entity 상태 관리\n→ sql 생성\n→ jdbc를 통해 db와 통신\n또한 `jparepository`는 jpa 표준 interface가 아니라 **spring data jpa가 제공하는 repository interface**입니다.\n[java]\npublic interface studyrepository\n        extends jparepository<studyentity, long> {\n}\n이 구조는 뒤에서 다음처럼 연결됩니다.\n[plain text]\nstudyrepository\n→ 개발자가 선언한 interface\n\njparepository\n→ spring data jpa가 제공하는 interface\n\nspring data jpa\n→ 런타임 proxy 생성\n→ 기본 crud는 simplejparepository에 위임\n\nsimplejparepository\n→ jpa entitymanager 사용\n\nhibernate\n→ entitymanager 동작 구현과 sql 실행\n즉, “jpa가 repository interface를 구현한다”라고 단순화하면 여러 계층이 섞입니다. 다음 세 가지를 구분해야 합니다.\n[plain text]\n1. jpa\n→ orm 표준 명세\n\n2. hibernate\n→ jpa 구현체\n\n3. spring data jpa\n→ jpa 위에서 repository 개발을 편하게 해 주는 spring 프로젝트\nchapter 00의 db·jpa 페이지와 chapter 01의 `studyrepository`에서 이 구조를 실제 코드로 다시 확인합니다.\n### chapter 04의 interface 사용\n공통 오류 코드도 interface로 약속을 정의합니다.\n[java]\npublic interface statuscode {\n    int getstatus();\n    string getmessage();\n}\n[java]\npublic enum studystatuscode\n        implements statuscode {\n}\nstudy 오류와 todo 오류가 서로 다른 enum이어도 handler는 `statuscode` 타입으로 동일하게 처리할 수 있습니다.\n## 11. 상속\n상속은 기존 클래스의 성격을 이어받아 새로운 클래스를 만드는 방식입니다.\n[java]\npublic class applicationexception extends runtimeexception {\n}\n[java]\npublic class studynotfoundexception\n        extends applicationexception {\n}\n[plain text]\nruntimeexception\n└── applicationexception\n    └── studynotfoundexception\nchapter 04에서는 `studynotfoundexception`이 `applicationexception`의 한 종류이기 때문에 전역 예외 처리기가 한 번에 처리할 수 있습니다.\n## 12. 제네릭\n제네릭은 클래스나 메서드가 다룰 타입을 나중에 정할 수 있게 하는 문법입니다.\n[java]\npublic class apiresponse<t> {\n    private t data;\n}\n[plain text]\napiresponse<studyresponse>\n→ data가 studyresponse 타입\n\napiresponse<long>\n→ data가 long 타입\n\napiresponse<list<studysummaryresponse>>\n→ data가 studysummaryresponse 목록 타입\n제네릭은 chapter 04 공통 응답에서 중요하게 다시 다룹니다. 지금은 `<t>`가 “나중에 실제 타입으로 바뀌는 자리”라고 이해하면 충분합니다.\n## 13. enum\nenum은 정해진 값 중 하나만 사용할 수 있게 하는 타입입니다.\n[java]\npublic enum todostatus {\n    pending,\n    done\n}\n문자열로 상태를 표현하면 오타나 제각각의 표현이 들어갈 수 있습니다.\n[plain text]\n\"done\"\n\"done\"\n\"finish\"\n\"완료\"\nenum을 사용하면 가능한 값을 코드에서 제한할 수 있습니다.\n[java]\ntodostatus status = todostatus.pending;\n## 14. java 애너테이션\n`@getter`, `@service`, `@entity`처럼 `@`로 시작하는 표현을 애너테이션이라고 합니다. 애너테이션은 코드에 추가 정보를 붙입니다.\n하지만 모든 애너테이션이 같은 방식으로 동작하지 않습니다.\n종류\t예시\nlombok\t`@getter`, `@requiredargsconstructor`\nspring\t`@service`, `@restcontroller`\njpa\t`@entity`, `@manytoone`\nvalidation\t`@notblank`, `@size`\n## 15. lombok의 사용 예시\nlombok은 java에서 반복적으로 작성하는 코드를 컴파일 과정에서 생성해 주는 도구입니다.\n### @getter\n[java]\n@getter\npublic class studyresponse {\n    private long id;\n    private string title;\n}\n대략 다음 메서드를 생성합니다.\n[java]\npublic long getid() {\n    return id;\n}\n\npublic string gettitle() {\n    return title;\n}\n### @noargsconstructor\n[java]\n@noargsconstructor\npublic class createstudyrequest {\n}\n기본 생성자를 만듭니다.\n[java]\npublic createstudyrequest() {\n}\n### @requiredargsconstructor\n[java]\n@requiredargsconstructor\npublic class studyservice {\n    private final studyrepository studyrepository;\n}\n초기화되지 않은 `final` 필드를 받는 생성자를 만듭니다.\n[java]\npublic studyservice(studyrepository studyrepository) {\n    this.studyrepository = studyrepository;\n}\n중요한 점은 다음입니다.\n[plain text]\nlombok\n→ 생성자 코드를 만든다.\n\nspring\n→ 생성자를 호출하면서 bean을 전달한다.\n`@requiredargsconstructor`가 di를 수행하는 것이 아닙니다.\n## 공식 참고 문서\n- [spring ioc container와 bean](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)\n- [spring boot auto-configuration](https://docs.spring.io/spring-boot/reference/using/auto-configuration.html)\n- [spring boot build systems와 starters](https://docs.spring.io/spring-boot/reference/using/build-systems.html)\n- [gradle core concepts](https://docs.gradle.org/current/userguide/gradle_basics.html)\n- [gradle wrapper](https://docs.gradle.org/current/userguide/gradle_wrapper.html)\n- [java classes and objects](https://dev.java/learn/classes-objects/)\n- [spring mvc annotated controllers](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller.html)\n- [spring data jpa repository core concepts](https://docs.spring.io/spring-data/jpa/reference/repositories/core-concepts.html)"
  },
  {
    "id": "spring-chapter-00-gradle",
    "bookId": "spring",
    "title": "Gradle과 의존성 관리",
    "blocks": [
      {
        "id": "spring-chapter-00-gradle-block-001",
        "kind": "paragraph",
        "content": "Spring Initializr에서 프로젝트를 생성할 때 `Gradle`을 선택했습니다. 그런데 Gradle이 정확히 무엇을 하는지는 아직 확인하지 않았습니다.\nJava 파일을 작성했다고 바로 Spring Boot 애플리케이션을 실행할 수 있는 것은 아닙니다. 작성한 코드를 컴파일해야 하고, Spring Web이나 JPA 같은 외부 라이브러리를 내려받아야 하며, 테스트와 실행 가능한 JAR 생성도 필요합니다.\n이 작업들을 매번 개발자가 직접 명령어로 처리하면 프로젝트마다 실행 방법이 달라질 수 있습니다. Gradle은 프로젝트를 어떤 순서로 빌드하고 어떤 외부 코드를 사용할지 정리해주는 Build Tool입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-002",
        "kind": "code",
        "content": "[plain text]\nJava 코드 작성\n→ Gradle이 필요한 Library 준비\n→ Java 컴파일\n→ 테스트\n→ Spring Boot 실행 또는 JAR 생성",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-003",
        "kind": "paragraph",
        "content": "이번에는 `build.gradle`에 적힌 내용을 한 줄씩 보면서, 의존성을 추가했을 때 왜 새로운 Spring 기능을 사용할 수 있게 되는지 알아봅시다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-004",
        "kind": "heading",
        "content": "## 1. 빌드란 무엇인가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-005",
        "kind": "paragraph",
        "content": "개발자가 작성한 소스 코드는 바로 배포되는 프로그램이 아닙니다. 일반적인 Java 프로젝트는 다음 과정을 거칩니다.\n일반적인 Java 프로젝트는 소스 코드를 컴파일하고, 테스트를 실행하고, 필요한 리소스를 포함한 뒤 실행 가능한 결과물을 만드는 과정을 거칩니다. 이 전체 과정을 빌드라고 합니다.\n이 전체 과정을 빌드라고 합니다.\nSpring Boot 프로젝트에서는 Gradle이 다음 작업을 수행합니다.\n- Java 소스 컴파일\n- 필요한 라이브러리 다운로드\n- 테스트 실행\n- 실행 가능한 JAR 생성\n- 애플리케이션 실행\n- 생성 결과물 정리",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-006",
        "kind": "heading",
        "content": "## 2. Gradle의 핵심 개념",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-007",
        "kind": "heading",
        "content": "### Build",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-008",
        "kind": "paragraph",
        "content": "프로젝트를 결과물로 만드는 전체 과정과 환경입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-009",
        "kind": "heading",
        "content": "### Project",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-010",
        "kind": "paragraph",
        "content": "빌드할 소프트웨어 단위입니다. StudyMate 저장소는 하나의 루트 프로젝트로 시작합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-011",
        "kind": "heading",
        "content": "### Task",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-012",
        "kind": "paragraph",
        "content": "Gradle이 수행하는 하나의 작업 단위입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-013",
        "kind": "table",
        "content": "Task\t수행하는 작업\n`compileJava`\tJava 코드를 컴파일합니다.\n`test`\t테스트를 실행합니다.\n`build`\t검사와 패키징을 수행합니다.\n`bootRun`\tSpring Boot 애플리케이션을 실행합니다.\n`clean`\t이전 빌드 결과를 삭제합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-gradle-block-014",
        "kind": "heading",
        "content": "### Build Script",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-015",
        "kind": "paragraph",
        "content": "어떤 Plugin과 의존성을 사용하고 프로젝트를 어떻게 빌드할지 선언하는 파일입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-016",
        "kind": "code",
        "content": "[plain text]\nbuild.gradle",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-017",
        "kind": "heading",
        "content": "### Plugin",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-018",
        "kind": "paragraph",
        "content": "Gradle 프로젝트에 새로운 Task와 빌드 규칙을 추가합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-019",
        "kind": "code",
        "content": "[javascript]\nplugins {\n    id 'java'\n    id 'org.springframework.boot'\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-020",
        "kind": "paragraph",
        "content": "`java` Plugin은 Java 컴파일과 테스트에 필요한 Task와 디렉터리 규칙을 제공합니다. Spring Boot Plugin은 `bootRun`, `bootJar` 등 Spring Boot 애플리케이션용 기능을 추가합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-021",
        "kind": "heading",
        "content": "## 3. Gradle Wrapper",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-022",
        "kind": "paragraph",
        "content": "프로젝트 루트에는 다음 파일이 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-023",
        "kind": "code",
        "content": "[plain text]\ngradlew\ngradlew.bat\ngradle/wrapper/gradle-wrapper.jar\ngradle/wrapper/gradle-wrapper.properties",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-024",
        "kind": "paragraph",
        "content": "Gradle Wrapper는 프로젝트가 지정한 Gradle 버전으로 빌드를 실행하는 스크립트입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-025",
        "kind": "code",
        "content": "[bash]\n./gradlew build",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-026",
        "kind": "paragraph",
        "content": "Wrapper를 사용하면 팀원마다 Gradle을 따로 설치하거나 서로 다른 버전을 사용하는 문제를 줄일 수 있습니다. 필요한 Gradle 버전이 없다면 Wrapper가 내려받아 실행합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-027",
        "kind": "table",
        "content": "명령\t사용하는 Gradle\n`gradle build`\t컴퓨터에 별도로 설치된 Gradle을 사용합니다.\n`./gradlew build`\t프로젝트가 지정한 Gradle 버전을 사용합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-gradle-block-028",
        "kind": "paragraph",
        "content": "교육과정과 CI에서는 Wrapper 명령을 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-029",
        "kind": "heading",
        "content": "## 4. `settings.gradle`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-030",
        "kind": "code",
        "content": "[javascript]\nrootProject.name = 'studymate'",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-031",
        "kind": "paragraph",
        "content": "루트 프로젝트 이름과 멀티 프로젝트 구성을 정의합니다. 현재는 하나의 프로젝트이므로 이름을 확인하는 정도로 시작합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-032",
        "kind": "heading",
        "content": "## 5. `build.gradle` 기본 구조",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-033",
        "kind": "code",
        "content": "[javascript]\nplugins {\n    id 'java'\n    id 'org.springframework.boot' version '...'\n    id 'io.spring.dependency-management' version '...'\n}\n\ngroup = 'com.ducami'\nversion = '0.0.1-SNAPSHOT'\n\njava {\n    toolchain {\n        languageVersion = JavaLanguageVersion.of(21)\n    }\n}\n\nrepositories {\n    mavenCentral()\n}\n\ndependencies {\n    implementation 'org.springframework.boot:spring-boot-starter-web'\n    testImplementation 'org.springframework.boot:spring-boot-starter-test'\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-034",
        "kind": "paragraph",
        "content": "각 블록을 구분해서 읽습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-035",
        "kind": "table",
        "content": "블록\t역할\n`plugins`\tGradle에 어떤 빌드 기능을 추가할지 정합니다.\n`group`, `version`\t프로젝트 결과물을 구분하는 정보를 정합니다.\n`java.toolchain`\t빌드에 사용할 Java 버전을 정합니다.\n`repositories`\t외부 라이브러리를 어디에서 찾을지 정합니다.\n`dependencies`\t프로젝트가 필요로 하는 라이브러리를 선언합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-gradle-block-036",
        "kind": "heading",
        "content": "## 6. 의존성이란 무엇인가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-037",
        "kind": "paragraph",
        "content": "우리 프로젝트가 기능을 구현하기 위해 사용하는 외부 코드나 다른 모듈을 의존성이라고 합니다.\nStudyMate가 Spring Web의 클래스와 기능을 사용한다면, StudyMate 프로젝트는 Spring Web에 의존한다고 표현합니다.\nGradle은 선언된 의존성을 Repository에서 찾고, 다운로드하고, 로컬에 캐시하며, 컴파일과 실행에 필요한 Classpath를 구성합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-038",
        "kind": "heading",
        "content": "## 7. 의존성 표기와 범위",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-039",
        "kind": "code",
        "content": "[javascript]\nimplementation 'org.springframework.boot:spring-boot-starter-web'",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-040",
        "kind": "paragraph",
        "content": "외부 모듈은 일반적으로 다음 좌표로 식별합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-041",
        "kind": "code",
        "content": "[plain text]\ngroup : name : version",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-042",
        "kind": "paragraph",
        "content": "Spring Boot가 관리하는 의존성은 많은 경우 개별 버전을 직접 작성하지 않습니다. Spring Boot 버전에 맞는 호환성 있는 의존성 목록을 제공하기 때문입니다.\n주요 의존성 범위는 다음과 같습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-043",
        "kind": "table",
        "content": "범위\t의미\n`implementation`\t메인 코드의 컴파일과 실행에 필요\n`compileOnly`\t컴파일에는 필요하지만 실행 결과에는 포함하지 않음\n`annotationProcessor`\t컴파일 중 애너테이션을 처리하는 도구\n`runtimeOnly`\t컴파일보다는 실행 시점에 필요\n`testImplementation`\t테스트 코드 작성과 실행에 필요",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-gradle-block-044",
        "kind": "paragraph",
        "content": "Lombok은 다음처럼 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-045",
        "kind": "code",
        "content": "[javascript]\ncompileOnly 'org.projectlombok:lombok'\nannotationProcessor 'org.projectlombok:lombok'",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-046",
        "kind": "paragraph",
        "content": "Lombok은 `compileOnly`로 애너테이션 타입을 참조하고, `annotationProcessor`로 컴파일 과정에서 Getter와 생성자 코드를 생성합니다.\nMySQL Driver는 일반적으로 애플리케이션 실행 시 DB 통신에 필요합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-047",
        "kind": "code",
        "content": "[javascript]\nruntimeOnly 'com.mysql:mysql-connector-j'",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-048",
        "kind": "heading",
        "content": "## 8. Starter와 전이 의존성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-049",
        "kind": "code",
        "content": "[javascript]\nimplementation 'org.springframework.boot:spring-boot-starter-web'",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-050",
        "kind": "paragraph",
        "content": "Starter는 웹 개발에 필요한 의존성을 편리하게 묶은 설명자입니다. Starter 하나를 추가했지만 실제로는 여러 의존성이 연결됩니다.\n`spring-boot-starter-web`을 추가하면 Spring MVC, JSON 처리, 기본 로깅과 내장 Tomcat 관련 의존성이 전이 의존성으로 함께 연결됩니다.\n의존성이 다시 필요로 하는 의존성을 전이 의존성이라고 합니다. Gradle은 이를 함께 해석합니다.\n현재 의존성 트리는 다음 명령으로 확인할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-051",
        "kind": "code",
        "content": "[bash]\n./gradlew dependencies",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-052",
        "kind": "paragraph",
        "content": "특정 의존성이 왜 포함되었는지 확인할 때는 `dependencyInsight` Task를 사용할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-053",
        "kind": "heading",
        "content": "## 9. 자주 사용하는 명령",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-054",
        "kind": "code",
        "content": "[bash]\n./gradlew tasks",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-055",
        "kind": "paragraph",
        "content": "현재 프로젝트에서 사용할 수 있는 Task를 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-056",
        "kind": "code",
        "content": "[bash]\n./gradlew clean",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-057",
        "kind": "paragraph",
        "content": "`build/` 디렉터리의 기존 결과물을 삭제합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-058",
        "kind": "code",
        "content": "[bash]\n./gradlew test",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-059",
        "kind": "paragraph",
        "content": "테스트를 실행합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-060",
        "kind": "code",
        "content": "[bash]\n./gradlew build",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-061",
        "kind": "paragraph",
        "content": "컴파일, 테스트와 패키징을 수행합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-062",
        "kind": "code",
        "content": "[bash]\n./gradlew bootRun",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-063",
        "kind": "paragraph",
        "content": "Spring Boot 애플리케이션을 실행합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-064",
        "kind": "code",
        "content": "[bash]\n./gradlew bootJar",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-065",
        "kind": "paragraph",
        "content": "실행 가능한 Spring Boot JAR를 만듭니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-066",
        "kind": "heading",
        "content": "## 10. 빌드 결과물",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-067",
        "kind": "paragraph",
        "content": "Gradle의 생성 결과는 일반적으로 `build/` 아래에 저장됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-068",
        "kind": "table",
        "content": "경로\t저장되는 결과\n`build/classes`\t컴파일된 클래스\n`build/reports/tests`\t테스트 결과 보고서\n`build/libs`\t생성된 JAR 파일",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-gradle-block-069",
        "kind": "paragraph",
        "content": "이 디렉터리는 다시 만들 수 있는 결과물이므로 보통 Git에 커밋하지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-070",
        "kind": "heading",
        "content": "## 11. 직접 확인하는 실험",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-071",
        "kind": "heading",
        "content": "### 실험 A: Task 목록 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-072",
        "kind": "code",
        "content": "[bash]\n./gradlew tasks",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-073",
        "kind": "paragraph",
        "content": "Java Plugin과 Spring Boot Plugin이 어떤 Task를 추가했는지 찾습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-074",
        "kind": "heading",
        "content": "### 실험 B: 의존성 트리 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-075",
        "kind": "code",
        "content": "[bash]\n./gradlew dependencies",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-076",
        "kind": "paragraph",
        "content": "`spring-boot-starter-web` 아래에 어떤 라이브러리가 연결되어 있는지 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-077",
        "kind": "heading",
        "content": "### 실험 C: 의존성 제거",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-078",
        "kind": "paragraph",
        "content": "`spring-boot-starter-web`을 잠시 제거한 뒤 Controller 코드가 컴파일되는지 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-079",
        "kind": "code",
        "content": "[plain text]\n예상 결과\n→ @RestController, @GetMapping 등을 찾지 못하는 컴파일 오류",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-080",
        "kind": "paragraph",
        "content": "이 실험으로 의존성은 코드와 무관한 목록이 아니라, 프로젝트가 사용할 수 있는 클래스와 기능의 범위를 결정한다는 점을 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-081",
        "kind": "heading",
        "content": "### 실험 D: Wrapper 버전 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-082",
        "kind": "code",
        "content": "[bash]\n./gradlew --version",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-gradle-block-083",
        "kind": "paragraph",
        "content": "JVM과 Gradle 버전을 확인하고 `gradle-wrapper.properties`의 버전과 비교합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-084",
        "kind": "heading",
        "content": "## 이 단계에서 반드시 이해할 내용",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-085",
        "kind": "paragraph",
        "content": "- 빌드는 컴파일·테스트·패키징을 포함하는 전체 과정입니다.\n- Gradle은 프로젝트를 Task 단위로 빌드하고 외부 의존성을 관리합니다.\n- Plugin은 새로운 Task와 빌드 규칙을 제공합니다.\n- `build.gradle`은 실행 코드가 아니라 빌드 방법을 선언하는 스크립트입니다.\n- 의존성 범위에 따라 컴파일·실행·테스트에서 사용하는 라이브러리가 달라집니다.\n- Gradle Wrapper를 사용하면 프로젝트가 지정한 버전으로 동일하게 빌드할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-gradle-block-086",
        "kind": "heading",
        "content": "## 공식 참고 문서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-gradle-block-087",
        "kind": "paragraph",
        "content": "- [Gradle Core Concepts](https://docs.gradle.org/current/userguide/gradle_basics.html)\n- [Gradle Wrapper](https://docs.gradle.org/current/userguide/gradle_wrapper.html)\n- [Gradle Dependency Management](https://docs.gradle.org/current/userguide/dependency_management_basics.html)\n- [Gradle Declaring Dependencies](https://docs.gradle.org/current/userguide/declaring_dependencies_basics.html)\n- [Spring Boot Build Systems와 Starters](https://docs.spring.io/spring-boot/reference/using/build-systems.html)",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "3a56e559a65081658303f1c398aefc40",
    "sourceFile": "notion/chapter-00-gradle.md",
    "chapterLabel": "Chapter 00 · 기본 개념",
    "objective": "Gradle Wrapper, Task와 의존성 범위를 직접 확인합니다.",
    "readingMinutes": 22,
    "order": 13,
    "parentId": "spring-chapter-00",
    "practiceUnitIds": [
      "spring-practice-02"
    ],
    "readOnly": true,
    "kind": "course",
    "searchText": "gradle과 의존성 관리\ngradle wrapper, task와 의존성 범위를 직접 확인합니다.\nspring initializr에서 프로젝트를 생성할 때 `gradle`을 선택했습니다. 그런데 gradle이 정확히 무엇을 하는지는 아직 확인하지 않았습니다.\njava 파일을 작성했다고 바로 spring boot 애플리케이션을 실행할 수 있는 것은 아닙니다. 작성한 코드를 컴파일해야 하고, spring web이나 jpa 같은 외부 라이브러리를 내려받아야 하며, 테스트와 실행 가능한 jar 생성도 필요합니다.\n이 작업들을 매번 개발자가 직접 명령어로 처리하면 프로젝트마다 실행 방법이 달라질 수 있습니다. gradle은 프로젝트를 어떤 순서로 빌드하고 어떤 외부 코드를 사용할지 정리해주는 build tool입니다.\n[plain text]\njava 코드 작성\n→ gradle이 필요한 library 준비\n→ java 컴파일\n→ 테스트\n→ spring boot 실행 또는 jar 생성\n이번에는 `build.gradle`에 적힌 내용을 한 줄씩 보면서, 의존성을 추가했을 때 왜 새로운 spring 기능을 사용할 수 있게 되는지 알아봅시다.\n## 1. 빌드란 무엇인가\n개발자가 작성한 소스 코드는 바로 배포되는 프로그램이 아닙니다. 일반적인 java 프로젝트는 다음 과정을 거칩니다.\n일반적인 java 프로젝트는 소스 코드를 컴파일하고, 테스트를 실행하고, 필요한 리소스를 포함한 뒤 실행 가능한 결과물을 만드는 과정을 거칩니다. 이 전체 과정을 빌드라고 합니다.\n이 전체 과정을 빌드라고 합니다.\nspring boot 프로젝트에서는 gradle이 다음 작업을 수행합니다.\n- java 소스 컴파일\n- 필요한 라이브러리 다운로드\n- 테스트 실행\n- 실행 가능한 jar 생성\n- 애플리케이션 실행\n- 생성 결과물 정리\n## 2. gradle의 핵심 개념\n### build\n프로젝트를 결과물로 만드는 전체 과정과 환경입니다.\n### project\n빌드할 소프트웨어 단위입니다. studymate 저장소는 하나의 루트 프로젝트로 시작합니다.\n### task\ngradle이 수행하는 하나의 작업 단위입니다.\ntask\t수행하는 작업\n`compilejava`\tjava 코드를 컴파일합니다.\n`test`\t테스트를 실행합니다.\n`build`\t검사와 패키징을 수행합니다.\n`bootrun`\tspring boot 애플리케이션을 실행합니다.\n`clean`\t이전 빌드 결과를 삭제합니다.\n### build script\n어떤 plugin과 의존성을 사용하고 프로젝트를 어떻게 빌드할지 선언하는 파일입니다.\n[plain text]\nbuild.gradle\n### plugin\ngradle 프로젝트에 새로운 task와 빌드 규칙을 추가합니다.\n[javascript]\nplugins {\n    id 'java'\n    id 'org.springframework.boot'\n}\n`java` plugin은 java 컴파일과 테스트에 필요한 task와 디렉터리 규칙을 제공합니다. spring boot plugin은 `bootrun`, `bootjar` 등 spring boot 애플리케이션용 기능을 추가합니다.\n## 3. gradle wrapper\n프로젝트 루트에는 다음 파일이 있습니다.\n[plain text]\ngradlew\ngradlew.bat\ngradle/wrapper/gradle-wrapper.jar\ngradle/wrapper/gradle-wrapper.properties\ngradle wrapper는 프로젝트가 지정한 gradle 버전으로 빌드를 실행하는 스크립트입니다.\n[bash]\n./gradlew build\nwrapper를 사용하면 팀원마다 gradle을 따로 설치하거나 서로 다른 버전을 사용하는 문제를 줄일 수 있습니다. 필요한 gradle 버전이 없다면 wrapper가 내려받아 실행합니다.\n명령\t사용하는 gradle\n`gradle build`\t컴퓨터에 별도로 설치된 gradle을 사용합니다.\n`./gradlew build`\t프로젝트가 지정한 gradle 버전을 사용합니다.\n교육과정과 ci에서는 wrapper 명령을 사용합니다.\n## 4. `settings.gradle`\n[javascript]\nrootproject.name = 'studymate'\n루트 프로젝트 이름과 멀티 프로젝트 구성을 정의합니다. 현재는 하나의 프로젝트이므로 이름을 확인하는 정도로 시작합니다.\n## 5. `build.gradle` 기본 구조\n[javascript]\nplugins {\n    id 'java'\n    id 'org.springframework.boot' version '...'\n    id 'io.spring.dependency-management' version '...'\n}\n\ngroup = 'com.ducami'\nversion = '0.0.1-snapshot'\n\njava {\n    toolchain {\n        languageversion = javalanguageversion.of(21)\n    }\n}\n\nrepositories {\n    mavencentral()\n}\n\ndependencies {\n    implementation 'org.springframework.boot:spring-boot-starter-web'\n    testimplementation 'org.springframework.boot:spring-boot-starter-test'\n}\n각 블록을 구분해서 읽습니다.\n블록\t역할\n`plugins`\tgradle에 어떤 빌드 기능을 추가할지 정합니다.\n`group`, `version`\t프로젝트 결과물을 구분하는 정보를 정합니다.\n`java.toolchain`\t빌드에 사용할 java 버전을 정합니다.\n`repositories`\t외부 라이브러리를 어디에서 찾을지 정합니다.\n`dependencies`\t프로젝트가 필요로 하는 라이브러리를 선언합니다.\n## 6. 의존성이란 무엇인가\n우리 프로젝트가 기능을 구현하기 위해 사용하는 외부 코드나 다른 모듈을 의존성이라고 합니다.\nstudymate가 spring web의 클래스와 기능을 사용한다면, studymate 프로젝트는 spring web에 의존한다고 표현합니다.\ngradle은 선언된 의존성을 repository에서 찾고, 다운로드하고, 로컬에 캐시하며, 컴파일과 실행에 필요한 classpath를 구성합니다.\n## 7. 의존성 표기와 범위\n[javascript]\nimplementation 'org.springframework.boot:spring-boot-starter-web'\n외부 모듈은 일반적으로 다음 좌표로 식별합니다.\n[plain text]\ngroup : name : version\nspring boot가 관리하는 의존성은 많은 경우 개별 버전을 직접 작성하지 않습니다. spring boot 버전에 맞는 호환성 있는 의존성 목록을 제공하기 때문입니다.\n주요 의존성 범위는 다음과 같습니다.\n범위\t의미\n`implementation`\t메인 코드의 컴파일과 실행에 필요\n`compileonly`\t컴파일에는 필요하지만 실행 결과에는 포함하지 않음\n`annotationprocessor`\t컴파일 중 애너테이션을 처리하는 도구\n`runtimeonly`\t컴파일보다는 실행 시점에 필요\n`testimplementation`\t테스트 코드 작성과 실행에 필요\nlombok은 다음처럼 사용합니다.\n[javascript]\ncompileonly 'org.projectlombok:lombok'\nannotationprocessor 'org.projectlombok:lombok'\nlombok은 `compileonly`로 애너테이션 타입을 참조하고, `annotationprocessor`로 컴파일 과정에서 getter와 생성자 코드를 생성합니다.\nmysql driver는 일반적으로 애플리케이션 실행 시 db 통신에 필요합니다.\n[javascript]\nruntimeonly 'com.mysql:mysql-connector-j'\n## 8. starter와 전이 의존성\n[javascript]\nimplementation 'org.springframework.boot:spring-boot-starter-web'\nstarter는 웹 개발에 필요한 의존성을 편리하게 묶은 설명자입니다. starter 하나를 추가했지만 실제로는 여러 의존성이 연결됩니다.\n`spring-boot-starter-web`을 추가하면 spring mvc, json 처리, 기본 로깅과 내장 tomcat 관련 의존성이 전이 의존성으로 함께 연결됩니다.\n의존성이 다시 필요로 하는 의존성을 전이 의존성이라고 합니다. gradle은 이를 함께 해석합니다.\n현재 의존성 트리는 다음 명령으로 확인할 수 있습니다.\n[bash]\n./gradlew dependencies\n특정 의존성이 왜 포함되었는지 확인할 때는 `dependencyinsight` task를 사용할 수 있습니다.\n## 9. 자주 사용하는 명령\n[bash]\n./gradlew tasks\n현재 프로젝트에서 사용할 수 있는 task를 확인합니다.\n[bash]\n./gradlew clean\n`build/` 디렉터리의 기존 결과물을 삭제합니다.\n[bash]\n./gradlew test\n테스트를 실행합니다.\n[bash]\n./gradlew build\n컴파일, 테스트와 패키징을 수행합니다.\n[bash]\n./gradlew bootrun\nspring boot 애플리케이션을 실행합니다.\n[bash]\n./gradlew bootjar\n실행 가능한 spring boot jar를 만듭니다.\n## 10. 빌드 결과물\ngradle의 생성 결과는 일반적으로 `build/` 아래에 저장됩니다.\n경로\t저장되는 결과\n`build/classes`\t컴파일된 클래스\n`build/reports/tests`\t테스트 결과 보고서\n`build/libs`\t생성된 jar 파일\n이 디렉터리는 다시 만들 수 있는 결과물이므로 보통 git에 커밋하지 않습니다.\n## 11. 직접 확인하는 실험\n### 실험 a: task 목록 확인\n[bash]\n./gradlew tasks\njava plugin과 spring boot plugin이 어떤 task를 추가했는지 찾습니다.\n### 실험 b: 의존성 트리 확인\n[bash]\n./gradlew dependencies\n`spring-boot-starter-web` 아래에 어떤 라이브러리가 연결되어 있는지 확인합니다.\n### 실험 c: 의존성 제거\n`spring-boot-starter-web`을 잠시 제거한 뒤 controller 코드가 컴파일되는지 확인합니다.\n[plain text]\n예상 결과\n→ @restcontroller, @getmapping 등을 찾지 못하는 컴파일 오류\n이 실험으로 의존성은 코드와 무관한 목록이 아니라, 프로젝트가 사용할 수 있는 클래스와 기능의 범위를 결정한다는 점을 확인합니다.\n### 실험 d: wrapper 버전 확인\n[bash]\n./gradlew --version\njvm과 gradle 버전을 확인하고 `gradle-wrapper.properties`의 버전과 비교합니다.\n## 이 단계에서 반드시 이해할 내용\n- 빌드는 컴파일·테스트·패키징을 포함하는 전체 과정입니다.\n- gradle은 프로젝트를 task 단위로 빌드하고 외부 의존성을 관리합니다.\n- plugin은 새로운 task와 빌드 규칙을 제공합니다.\n- `build.gradle`은 실행 코드가 아니라 빌드 방법을 선언하는 스크립트입니다.\n- 의존성 범위에 따라 컴파일·실행·테스트에서 사용하는 라이브러리가 달라집니다.\n- gradle wrapper를 사용하면 프로젝트가 지정한 버전으로 동일하게 빌드할 수 있습니다.\n## 공식 참고 문서\n- [gradle core concepts](https://docs.gradle.org/current/userguide/gradle_basics.html)\n- [gradle wrapper](https://docs.gradle.org/current/userguide/gradle_wrapper.html)\n- [gradle dependency management](https://docs.gradle.org/current/userguide/dependency_management_basics.html)\n- [gradle declaring dependencies](https://docs.gradle.org/current/userguide/declaring_dependencies_basics.html)\n- [spring boot build systems와 starters](https://docs.spring.io/spring-boot/reference/using/build-systems.html)"
  },
  {
    "id": "spring-chapter-00-http",
    "bookId": "spring",
    "title": "HTTP·API·JSON 기초",
    "blocks": [
      {
        "id": "spring-chapter-00-http-block-001",
        "kind": "heading",
        "content": "## 1. 클라이언트와 서버",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-002",
        "kind": "paragraph",
        "content": "클라이언트는 기능을 요청하고 서버는 요청을 처리한 뒤 응답합니다.\n클라이언트가 HTTP 요청을 보내면 백엔드 서버가 이를 처리하고, 처리 결과를 HTTP 응답으로 다시 클라이언트에게 전달합니다.\n클라이언트는 브라우저, React 애플리케이션, 모바일 앱, Swagger UI, Postman 또는 다른 서버가 될 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-003",
        "kind": "heading",
        "content": "## 2. HTTP 요청의 구성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-004",
        "kind": "paragraph",
        "content": "StudyMate에서 먼저 확인할 부분은 다음 네 가지입니다.\n- HTTP 메서드\n- 요청 경로\n- Header\n- Body\n예시:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-005",
        "kind": "code",
        "content": "[javascript]\nPOST /api/v1/studies\nContent-Type: application/json\nAuthorization: Bearer eyJ...",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-http-block-006",
        "kind": "code",
        "content": "[json]\n{\n  \"title\": \"Spring Boot 스터디\",\n  \"content\": \"매주 월요일 진행\"\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-http-block-007",
        "kind": "heading",
        "content": "### HTTP 메서드",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-008",
        "kind": "paragraph",
        "content": "요청이 어떤 종류의 작업인지 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-009",
        "kind": "table",
        "content": "메서드\t사용 예시\n`GET`\t데이터 조회\n`POST`\t새 데이터 생성\n`PUT`\t리소스 전체 수정\n`PATCH`\t리소스 일부 수정\n`DELETE`\t데이터 삭제",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-http-block-010",
        "kind": "heading",
        "content": "### 요청 경로",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-011",
        "kind": "paragraph",
        "content": "서버에서 어떤 리소스를 대상으로 하는지 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-012",
        "kind": "table",
        "content": "요청 경로\t나타내는 대상\n`/api/v1/studies`\tStudy 전체 모음\n`/api/v1/studies/1`\tID가 1인 Study 한 개",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-http-block-013",
        "kind": "heading",
        "content": "### Header",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-014",
        "kind": "paragraph",
        "content": "요청에 대한 부가 정보를 전달합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-015",
        "kind": "table",
        "content": "Header\t의미\n`Content-Type: application/json`\t요청 Body가 JSON 형식임을 알립니다.\n`Authorization: Bearer <token>`\t인증에 사용할 토큰을 전달합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-http-block-016",
        "kind": "heading",
        "content": "### Body",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-017",
        "kind": "paragraph",
        "content": "생성이나 수정에 필요한 실제 데이터를 전달합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-018",
        "kind": "code",
        "content": "[json]\n{\n  \"title\": \"Spring Boot 스터디\"\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-http-block-019",
        "kind": "heading",
        "content": "## 3. Endpoint",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-020",
        "kind": "paragraph",
        "content": "API는 경로만으로 구분하지 않습니다. HTTP 메서드와 경로를 함께 봅니다.\n예를 들어 `GET /api/v1/studies`는 조회 API이고, `POST /api/v1/studies`는 생성 API입니다. 경로가 같아도 HTTP 메서드가 다르기 때문에 서로 다른 Endpoint입니다.\n경로는 같지만 첫 번째는 조회, 두 번째는 생성입니다. 이 조합을 Endpoint라고 부릅니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-021",
        "kind": "heading",
        "content": "## 4. REST API와 리소스",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-022",
        "kind": "paragraph",
        "content": "REST API에서는 서버가 관리하는 대상을 리소스로 바라봅니다. StudyMate의 주요 리소스는 Study, Todo, User입니다.\nURL에는 가능한 한 동작보다 대상을 명사로 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-023",
        "kind": "code",
        "content": "[plain text]\n권장\nGET /api/v1/studies\nDELETE /api/v1/studies/1\n\n피할 표현\nGET /api/v1/getStudies\nPOST /api/v1/deleteStudy",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-http-block-024",
        "kind": "paragraph",
        "content": "어떤 동작인지는 HTTP 메서드가 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-025",
        "kind": "heading",
        "content": "## 5. CRUD",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-026",
        "kind": "paragraph",
        "content": "CRUD는 데이터의 네 가지 기본 작업입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-027",
        "kind": "table",
        "content": "CRUD\t의미\t주로 사용하는 HTTP 메서드\nCreate\t생성\t`POST`\nRead\t조회\t`GET`\nUpdate\t수정\t`PUT`, `PATCH`\nDelete\t삭제\t`DELETE`",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-http-block-028",
        "kind": "heading",
        "content": "## 6. Path Variable",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-029",
        "kind": "paragraph",
        "content": "경로 안의 일부를 값으로 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-030",
        "kind": "code",
        "content": "[java]\n@GetMapping(\"/{id}\")\npublic StudyResponse findById(@PathVariable Long id) {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-http-block-031",
        "kind": "code",
        "content": "[javascript]\nGET /api/v1/studies/10",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-http-block-032",
        "kind": "paragraph",
        "content": "이 요청에서는 `id`에 `10L`이 들어갑니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-033",
        "kind": "heading",
        "content": "## 7. JSON",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-034",
        "kind": "paragraph",
        "content": "JSON은 클라이언트와 서버가 데이터를 주고받을 때 자주 사용하는 텍스트 형식입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-035",
        "kind": "code",
        "content": "[json]\n{\n  \"id\": 1,\n  \"title\": \"Spring Boot 스터디\",\n  \"active\": true\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-http-block-036",
        "kind": "paragraph",
        "content": "객체는 `{}`로 표현하고, 배열은 `[]`로 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-037",
        "kind": "code",
        "content": "[json]\n[\n  {\"id\": 1, \"title\": \"Spring\"},\n  {\"id\": 2, \"title\": \"Java\"}\n]",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-http-block-038",
        "kind": "heading",
        "content": "## 8. 직렬화와 역직렬화",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-039",
        "kind": "paragraph",
        "content": "직렬화는 프로그램 메모리상에 존재하는 **객체나 데이터 구조**를 바이트 스트림이나 문자열(**JSON, XML 등**) 형태로 변환하여, 파일에 저장하거나 네트워크를 통해 다른 환경으로 전송할 수 있게 만드는 과정입니다.\n직렬화에서는 `StudyResponse` Java 객체가 JSON으로 변환됩니다.\n이와 반대로 역직렬화는 파일이나 네트워크를 통해 전송된 연속적인 데이터(바이트, JSON, XML 등)를 프로그램이 다시 메모리에서 다룰 수 있는** 원래의 객체나 데이터 구조로 변환**하는 과정입니다.\n역직렬화에서는 JSON 요청 Body가 `CreateStudyRequest` Java 객체로 변환됩니다.\nSpring MVC는 `HttpMessageConverter`를 사용하고, Spring Boot의 일반적인 JSON 구성에서는 Jackson이 변환을 처리합니다.\n`@RestController`는 반환값을 응답 Body로 직렬화하는 동작을 포함합니다. `@RequestBody`는 요청 Body를 Java 객체로 역직렬화하게 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-040",
        "kind": "heading",
        "content": "## 9. HTTP 응답의 구성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-041",
        "kind": "paragraph",
        "content": "응답에는 상태 코드, Header, Body가 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-042",
        "kind": "code",
        "content": "[javascript]\nHTTP/1.1 201 Created\nContent-Type: application/json",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-http-block-043",
        "kind": "code",
        "content": "[json]\n{\n  \"id\": 1\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-http-block-044",
        "kind": "heading",
        "content": "### 주요 상태 코드",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-045",
        "kind": "table",
        "content": "상태 코드\t의미\n`200 OK`\t요청 성공\n`201 Created`\t새 리소스 생성 성공\n`204 No Content`\t성공했지만 Body 없음\n`400 Bad Request`\t요청값이 올바르지 않음\n`401 Unauthorized`\t인증 정보가 없거나 유효하지 않음\n`403 Forbidden`\t인증되었지만 권한 없음\n`404 Not Found`\t리소스를 찾지 못함\n`500 Internal Server Error`\t서버 내부에서 처리하지 못한 오류",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-http-block-046",
        "kind": "paragraph",
        "content": "> `401`의 이름에 Unauthorized가 들어가지만 실무적으로는 인증 실패에 사용하고, 권한 부족은 `403`으로 구분합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-http-block-047",
        "kind": "heading",
        "content": "## 공식 참고 문서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-http-block-048",
        "kind": "paragraph",
        "content": "- [Spring MVC Annotated Controllers](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller.html)\n- [Spring MVC Request Body](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html)\n- [Spring MVC Response Body](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/responsebody.html)\n- [Spring MVC Request Mapping](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html)",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "9ad6e559a6508220a64f01e86db5b1a7",
    "sourceFile": "notion/chapter-00-http-api-json.md",
    "chapterLabel": "Chapter 00 · 기본 개념",
    "objective": "HTTP 요청과 응답, REST API와 JSON의 역할을 구분합니다.",
    "readingMinutes": 18,
    "order": 14,
    "parentId": "spring-chapter-00",
    "practiceUnitIds": [],
    "readOnly": true,
    "kind": "course",
    "searchText": "http·api·json 기초\nhttp 요청과 응답, rest api와 json의 역할을 구분합니다.\n## 1. 클라이언트와 서버\n클라이언트는 기능을 요청하고 서버는 요청을 처리한 뒤 응답합니다.\n클라이언트가 http 요청을 보내면 백엔드 서버가 이를 처리하고, 처리 결과를 http 응답으로 다시 클라이언트에게 전달합니다.\n클라이언트는 브라우저, react 애플리케이션, 모바일 앱, swagger ui, postman 또는 다른 서버가 될 수 있습니다.\n## 2. http 요청의 구성\nstudymate에서 먼저 확인할 부분은 다음 네 가지입니다.\n- http 메서드\n- 요청 경로\n- header\n- body\n예시:\n[javascript]\npost /api/v1/studies\ncontent-type: application/json\nauthorization: bearer eyj...\n[json]\n{\n  \"title\": \"spring boot 스터디\",\n  \"content\": \"매주 월요일 진행\"\n}\n### http 메서드\n요청이 어떤 종류의 작업인지 표현합니다.\n메서드\t사용 예시\n`get`\t데이터 조회\n`post`\t새 데이터 생성\n`put`\t리소스 전체 수정\n`patch`\t리소스 일부 수정\n`delete`\t데이터 삭제\n### 요청 경로\n서버에서 어떤 리소스를 대상으로 하는지 표현합니다.\n요청 경로\t나타내는 대상\n`/api/v1/studies`\tstudy 전체 모음\n`/api/v1/studies/1`\tid가 1인 study 한 개\n### header\n요청에 대한 부가 정보를 전달합니다.\nheader\t의미\n`content-type: application/json`\t요청 body가 json 형식임을 알립니다.\n`authorization: bearer <token>`\t인증에 사용할 토큰을 전달합니다.\n### body\n생성이나 수정에 필요한 실제 데이터를 전달합니다.\n[json]\n{\n  \"title\": \"spring boot 스터디\"\n}\n## 3. endpoint\napi는 경로만으로 구분하지 않습니다. http 메서드와 경로를 함께 봅니다.\n예를 들어 `get /api/v1/studies`는 조회 api이고, `post /api/v1/studies`는 생성 api입니다. 경로가 같아도 http 메서드가 다르기 때문에 서로 다른 endpoint입니다.\n경로는 같지만 첫 번째는 조회, 두 번째는 생성입니다. 이 조합을 endpoint라고 부릅니다.\n## 4. rest api와 리소스\nrest api에서는 서버가 관리하는 대상을 리소스로 바라봅니다. studymate의 주요 리소스는 study, todo, user입니다.\nurl에는 가능한 한 동작보다 대상을 명사로 표현합니다.\n[plain text]\n권장\nget /api/v1/studies\ndelete /api/v1/studies/1\n\n피할 표현\nget /api/v1/getstudies\npost /api/v1/deletestudy\n어떤 동작인지는 http 메서드가 표현합니다.\n## 5. crud\ncrud는 데이터의 네 가지 기본 작업입니다.\ncrud\t의미\t주로 사용하는 http 메서드\ncreate\t생성\t`post`\nread\t조회\t`get`\nupdate\t수정\t`put`, `patch`\ndelete\t삭제\t`delete`\n## 6. path variable\n경로 안의 일부를 값으로 사용합니다.\n[java]\n@getmapping(\"/{id}\")\npublic studyresponse findbyid(@pathvariable long id) {\n}\n[javascript]\nget /api/v1/studies/10\n이 요청에서는 `id`에 `10l`이 들어갑니다.\n## 7. json\njson은 클라이언트와 서버가 데이터를 주고받을 때 자주 사용하는 텍스트 형식입니다.\n[json]\n{\n  \"id\": 1,\n  \"title\": \"spring boot 스터디\",\n  \"active\": true\n}\n객체는 `{}`로 표현하고, 배열은 `[]`로 표현합니다.\n[json]\n[\n  {\"id\": 1, \"title\": \"spring\"},\n  {\"id\": 2, \"title\": \"java\"}\n]\n## 8. 직렬화와 역직렬화\n직렬화는 프로그램 메모리상에 존재하는 **객체나 데이터 구조**를 바이트 스트림이나 문자열(**json, xml 등**) 형태로 변환하여, 파일에 저장하거나 네트워크를 통해 다른 환경으로 전송할 수 있게 만드는 과정입니다.\n직렬화에서는 `studyresponse` java 객체가 json으로 변환됩니다.\n이와 반대로 역직렬화는 파일이나 네트워크를 통해 전송된 연속적인 데이터(바이트, json, xml 등)를 프로그램이 다시 메모리에서 다룰 수 있는** 원래의 객체나 데이터 구조로 변환**하는 과정입니다.\n역직렬화에서는 json 요청 body가 `createstudyrequest` java 객체로 변환됩니다.\nspring mvc는 `httpmessageconverter`를 사용하고, spring boot의 일반적인 json 구성에서는 jackson이 변환을 처리합니다.\n`@restcontroller`는 반환값을 응답 body로 직렬화하는 동작을 포함합니다. `@requestbody`는 요청 body를 java 객체로 역직렬화하게 합니다.\n## 9. http 응답의 구성\n응답에는 상태 코드, header, body가 있습니다.\n[javascript]\nhttp/1.1 201 created\ncontent-type: application/json\n[json]\n{\n  \"id\": 1\n}\n### 주요 상태 코드\n상태 코드\t의미\n`200 ok`\t요청 성공\n`201 created`\t새 리소스 생성 성공\n`204 no content`\t성공했지만 body 없음\n`400 bad request`\t요청값이 올바르지 않음\n`401 unauthorized`\t인증 정보가 없거나 유효하지 않음\n`403 forbidden`\t인증되었지만 권한 없음\n`404 not found`\t리소스를 찾지 못함\n`500 internal server error`\t서버 내부에서 처리하지 못한 오류\n> `401`의 이름에 unauthorized가 들어가지만 실무적으로는 인증 실패에 사용하고, 권한 부족은 `403`으로 구분합니다.\n## 공식 참고 문서\n- [spring mvc annotated controllers](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller.html)\n- [spring mvc request body](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html)\n- [spring mvc response body](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/responsebody.html)\n- [spring mvc request mapping](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html)"
  },
  {
    "id": "spring-chapter-00-jpa",
    "bookId": "spring",
    "title": "관계형 DB와 JPA 첫걸음",
    "blocks": [
      {
        "id": "spring-chapter-00-jpa-block-001",
        "kind": "paragraph",
        "content": "Spring Boot 프로젝트를 만들면서 `Spring Data JPA`와 MySQL Driver를 추가했습니다. 하지만 DB가 무엇인지 모르는 상태에서 `@Entity`, `@Id`, `JpaRepository`부터 사용하면 애너테이션을 붙였더니 데이터가 저장된다고만 이해하기 쉽습니다.\n먼저 Java 객체의 값이 어디에 저장되는지부터 생각해 봅시다. 서버를 끄면 메모리에 있던 객체는 사라지지만 사용자가 만든 스터디는 다음 실행에서도 남아 있어야 합니다. 이를 위해 Database에 데이터를 저장합니다.\n이번 내용에서는 테이블, 행, 열, Primary Key를 먼저 확인하고, 그 구조가 `StudyEntity`와 어떻게 연결되는지 알아봅니다. 그다음 JPA, Hibernate, Spring Data JPA의 차이를 구분해봅시다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-002",
        "kind": "code",
        "content": "[plain text]\nJava 객체\n→ JPA API\n→ Hibernate가 SQL 생성\n→ MySQL에 데이터 저장",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-003",
        "kind": "paragraph",
        "content": "현재는 복잡한 쿼리 최적화보다 **객체와 테이블이 어떻게 연결되는가**를 이해하는 것이 우선입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-004",
        "kind": "heading",
        "content": "## 학습 목표",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-005",
        "kind": "paragraph",
        "content": "다음 두 구조가 어떻게 연결되는지 설명할 수 있어야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-006",
        "kind": "code",
        "content": "[java]\n@Entity\n@Table(name = \"tb_studies\")\npublic class StudyEntity {\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n\n    @Column(nullable = false)\n    private String title;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-007",
        "kind": "code",
        "content": "[plain text]\ntb_studies\n+----+----------------------+\n| id | title                |\n+----+----------------------+\n|  1 | Spring Boot 스터디   |\n+----+----------------------+",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-008",
        "kind": "heading",
        "content": "## 1. 데이터베이스가 필요한 이유",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-009",
        "kind": "paragraph",
        "content": "애플리케이션의 Java 객체는 서버가 종료되면 메모리에서 사라집니다. Study, Todo, User를 서버 재시작 후에도 유지하려면 데이터를 영구적으로 저장할 공간이 필요합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-010",
        "kind": "table",
        "content": "저장 위치\t특징\nJava 메모리\t실행 중 객체를 사용하며 서버가 종료되면 사라질 수 있습니다.\nDatabase\t데이터를 영구 저장해 서버를 다시 실행한 뒤에도 조회할 수 있습니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-jpa-block-011",
        "kind": "heading",
        "content": "## 2. 관계형 데이터베이스",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-012",
        "kind": "paragraph",
        "content": "관계형 데이터베이스는 데이터를 테이블 형태로 저장합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-013",
        "kind": "heading",
        "content": "### 테이블",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-014",
        "kind": "paragraph",
        "content": "같은 종류의 데이터를 모아 두는 구조입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-015",
        "kind": "code",
        "content": "[plain text]\ntb_studies",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-016",
        "kind": "heading",
        "content": "### 행, Row",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-017",
        "kind": "paragraph",
        "content": "실제 데이터 한 건입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-018",
        "kind": "code",
        "content": "[plain text]\n1 | Spring Boot 스터디 | 매주 월요일 진행",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-019",
        "kind": "heading",
        "content": "### 열, Column",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-020",
        "kind": "paragraph",
        "content": "각 데이터가 가진 속성입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-021",
        "kind": "code",
        "content": "[plain text]\nid | title | content",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-022",
        "kind": "heading",
        "content": "## 3. Study 테이블 예시",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-023",
        "kind": "table",
        "content": "id\ttitle\tcontent\n1\tSpring Boot 스터디\t매주 월요일 진행\n2\t알고리즘 스터디\t매주 수요일 진행",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-jpa-block-024",
        "kind": "paragraph",
        "content": "각 행은 Study 한 개이고 각 열은 Study가 가진 값입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-025",
        "kind": "heading",
        "content": "## 4. Primary Key",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-026",
        "kind": "paragraph",
        "content": "Primary Key, 기본 키는 테이블의 각 행을 고유하게 구분하는 값입니다.\nStudyMate에서는 `id`를 기본 키로 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-027",
        "kind": "code",
        "content": "[plain text]\nid = 1\n→ 첫 번째 Study를 고유하게 식별",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-028",
        "kind": "paragraph",
        "content": "기본 키는 중복되지 않아야 하고 비어 있으면 안 됩니다. MySQL은 숫자 ID를 자동 증가시키는 방식을 사용할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-029",
        "kind": "heading",
        "content": "## 5. SQL과 CRUD",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-030",
        "kind": "paragraph",
        "content": "데이터베이스에 작업을 요청하는 언어를 SQL이라고 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-031",
        "kind": "code",
        "content": "[sql]\nSELECT * FROM tb_studies;",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-032",
        "kind": "code",
        "content": "[sql]\nINSERT INTO tb_studies(title, content)\nVALUES ('Spring Boot 스터디', '매주 월요일 진행');",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-033",
        "kind": "code",
        "content": "[sql]\nUPDATE tb_studies\nSET title = 'Spring 심화 스터디'\nWHERE id = 1;",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-034",
        "kind": "code",
        "content": "[sql]\nDELETE FROM tb_studies\nWHERE id = 1;",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-035",
        "kind": "paragraph",
        "content": "애플리케이션 CRUD와 SQL은 다음처럼 연결됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-036",
        "kind": "table",
        "content": "애플리케이션 작업\tSQL\nCreate\t`INSERT`\nRead\t`SELECT`\nUpdate\t`UPDATE`\nDelete\t`DELETE`",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-jpa-block-037",
        "kind": "heading",
        "content": "## 6. ORM, JPA와 구현체",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-038",
        "kind": "paragraph",
        "content": "Java에서는 객체를 사용하고 관계형 DB에서는 테이블을 사용합니다. 따라서 객체 필드와 테이블 컬럼을 연결하고, 객체에 대한 작업을 SQL로 바꾸는 계층이 필요합니다.\nORM은 `StudyEntity.id`를 `tb_studies.id`와, `StudyEntity.title`을 `tb_studies.title`과 연결하는 것처럼 객체 필드와 테이블 컬럼을 매핑합니다.\nORM은 Object-Relational Mapping의 약자로, 객체와 관계형 데이터베이스 사이를 매핑하는 방식입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-039",
        "kind": "heading",
        "content": "### JPA는 하나의 Interface가 아니라 표준 명세다",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-040",
        "kind": "paragraph",
        "content": "입문 설명에서 JPA를 “Interface”라고 부르는 경우가 있지만, 정확히 말하면 JPA의 현재 공식 명칭인 **Jakarta Persistence는 Java ORM이 따라야 할 API와 동작 규칙을 정의한 표준 명세**입니다.\nJPA 명세에는 다음이 포함됩니다.\nJPA 명세에는 매핑 애너테이션, `EntityManager` 같은 API, Entity 생명주기와 영속성 컨텍스트 규칙, JPQL, 트랜잭션과 flush에 관한 동작 규칙이 포함됩니다.\n즉, 다음 두 문장을 구분해야 합니다.\nJPA를 하나의 Interface라고 부르는 것은 부정확합니다. JPA는 ORM 표준 명세이며, 그 API 안에 `EntityManager`와 같은 여러 Interface가 존재합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-041",
        "kind": "heading",
        "content": "### 핵심 Interface: EntityManager",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-042",
        "kind": "paragraph",
        "content": "JPA가 정의한 대표적인 Interface가 `EntityManager`입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-043",
        "kind": "code",
        "content": "[java]\npublic interface EntityManager {\n\n    void persist(Object entity);\n\n    <T> T find(\n            Class<T> entityClass,\n            Object primaryKey\n    );\n\n    <T> T merge(T entity);\n\n    void remove(Object entity);\n\n    void flush();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-044",
        "kind": "paragraph",
        "content": "위 코드는 개념을 보기 위해 핵심 메서드만 줄여 쓴 형태입니다. `EntityManager`는 다음 기능의 약속을 정의합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-045",
        "kind": "table",
        "content": "메서드\t기본 역할\n`persist`\t새 Entity를 영속 상태로 만듭니다.\n`find`\t기본 키로 Entity를 찾습니다.\n`merge`\t전달받은 상태를 관리되는 Entity에 병합합니다.\n`remove`\tEntity를 삭제 대상으로 만듭니다.\n`flush`\t영속성 컨텍스트의 변경을 DB와 동기화합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-jpa-block-046",
        "kind": "paragraph",
        "content": "하지만 Interface에는 실제 SQL 생성과 DB 통신 로직이 완성되어 있지 않습니다. 실제 구현체가 필요합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-047",
        "kind": "heading",
        "content": "### StudyMate에서 사용하는 JPA 구현체: Hibernate ORM",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-048",
        "kind": "paragraph",
        "content": "StudyMate는 `spring-boot-starter-data-jpa`를 사용합니다. Spring Boot의 일반적인 Starter 구성에는 다음 핵심 요소가 포함됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-049",
        "kind": "code",
        "content": "[plain text]\nHibernate ORM\n→ JPA 구현체\n\nSpring Data JPA\n→ Repository 개발 편의 기능\n\nSpring ORM\n→ Spring과 ORM 기술의 통합 지원",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-050",
        "kind": "paragraph",
        "content": "Hibernate는 JPA가 정의한 `EntityManager`, 매핑 애너테이션과 동작 규칙을 실제로 구현합니다.\n우리 코드가 JPA 표준 API를 호출하면 Hibernate 구현 코드가 실행됩니다. Hibernate는 SQL을 생성하고 JDBC Driver를 통해 MySQL과 통신합니다.\n예를 들어 JPA API 기준으로 다음 동작을 요청하면,",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-051",
        "kind": "code",
        "content": "[java]\nentityManager.find(StudyEntity.class, 1L);",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-052",
        "kind": "paragraph",
        "content": "StudyMate에서는 Hibernate가 이를 실제 DB 조회로 처리합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-053",
        "kind": "code",
        "content": "[plain text]\nEntityManager.find(...)\n→ Hibernate가 Entity 매핑 정보 확인\n→ SQL 생성\n→ JDBC로 MySQL에 전달\n→ 조회 결과를 StudyEntity로 구성",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-054",
        "kind": "heading",
        "content": "### 구현체를 분리하는 이유",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-055",
        "kind": "paragraph",
        "content": "우리 코드가 Hibernate 전용 클래스보다 JPA 표준 API를 기준으로 작성되면, 사용하는 쪽은 구체적인 내부 구현보다 약속에 의존할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-056",
        "kind": "code",
        "content": "[plain text]\n사용하는 코드\n→ EntityManager Interface의 기능을 사용\n\n실제 동작\n→ Hibernate가 구현",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-057",
        "kind": "paragraph",
        "content": "다른 JPA Provider로 교체하는 것이 항상 설정 하나로 끝나는 것은 아닙니다. 구현체별 설정과 동작 차이가 있을 수 있습니다. 하지만 표준 API를 기준으로 코드를 작성하면 특정 구현체에 직접 묶이는 범위를 줄일 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-058",
        "kind": "heading",
        "content": "### Hibernate의 자체 API도 있다",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-059",
        "kind": "paragraph",
        "content": "Hibernate는 JPA 구현체인 동시에 JPA 표준보다 더 많은 자체 기능도 제공합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-060",
        "kind": "code",
        "content": "[plain text]\nJPA 표준 API\n→ EntityManager\n\nHibernate 자체 API\n→ Session 등",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-061",
        "kind": "paragraph",
        "content": "Hibernate의 `Session`은 JPA `EntityManager`와 가까운 역할을 하지만 Hibernate 전용 API입니다. 입문 과정에서는 먼저 JPA 표준 API와 Spring Data JPA를 사용하고, 구현체 전용 기능이 실제로 필요할 때 구분해 학습합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-062",
        "kind": "heading",
        "content": "### 현재 구현체를 Gradle에서 확인하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-063",
        "kind": "paragraph",
        "content": "의존성 트리에서 Hibernate가 포함되어 있는지 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-064",
        "kind": "code",
        "content": "[bash]\n./gradlew dependencyInsight \\\n  --dependency hibernate-core \\\n  --configuration runtimeClasspath",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-065",
        "kind": "paragraph",
        "content": "또는 전체 Runtime 의존성을 확인할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-066",
        "kind": "code",
        "content": "[bash]\n./gradlew dependencies \\\n  --configuration runtimeClasspath",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-067",
        "kind": "paragraph",
        "content": "이 실험으로 다음 연결을 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-068",
        "kind": "code",
        "content": "[plain text]\nbuild.gradle에 Spring Data JPA Starter 추가\n→ 전이 의존성으로 Hibernate ORM 포함\n→ 실행 시 Hibernate가 JPA Provider로 동작",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-069",
        "kind": "heading",
        "content": "### 세 개념을 한 문장으로 구분하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-070",
        "kind": "table",
        "content": "기술\t역할\nJPA, Jakarta Persistence\tORM의 표준 명세와 API를 정의합니다.\nHibernate ORM\tJPA 표준을 실제로 실행하는 구현체이자 Provider입니다.\nSpring Data JPA\tJPA를 기반으로 Repository 작성을 편리하게 해 주는 Spring 프로젝트입니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-jpa-block-071",
        "kind": "paragraph",
        "content": "이 세 가지는 서로 대체 관계가 아닙니다. StudyMate에서는 세 계층이 함께 동작합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-072",
        "kind": "heading",
        "content": "## 7. `@Entity`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-073",
        "kind": "code",
        "content": "[java]\n@Entity\npublic class StudyEntity {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-074",
        "kind": "paragraph",
        "content": "`@Entity`는 이 클래스가 JPA가 관리하는 Entity임을 나타냅니다. Entity의 필드들은 기본적으로 테이블 컬럼과 연결될 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-075",
        "kind": "heading",
        "content": "## 8. `@Table`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-076",
        "kind": "code",
        "content": "[java]\n@Table(name = \"tb_studies\")",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-077",
        "kind": "paragraph",
        "content": "Entity가 연결될 테이블 이름을 지정합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-078",
        "kind": "code",
        "content": "[plain text]\nStudyEntity\n↔ tb_studies",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-079",
        "kind": "paragraph",
        "content": "`@Entity(name = \"tb_studies\")`의 `name`은 JPQL에서 사용하는 Entity 이름이고 실제 테이블명을 명확하게 지정하려면 `@Table(name = \"tb_studies\")`를 사용하는 편이 이해하기 쉽습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-080",
        "kind": "heading",
        "content": "## 9. `@Id`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-081",
        "kind": "code",
        "content": "[java]\n@Id\nprivate Long id;",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-082",
        "kind": "paragraph",
        "content": "`@Id`는 Entity의 기본 키 필드를 표시합니다. 모든 Entity는 기본 키를 가져야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-083",
        "kind": "heading",
        "content": "## 10. `@GeneratedValue`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-084",
        "kind": "code",
        "content": "[java]\n@GeneratedValue(strategy = GenerationType.IDENTITY)",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-085",
        "kind": "paragraph",
        "content": "새 행을 저장할 때 기본 키 값을 생성하는 전략을 지정합니다. `IDENTITY`는 데이터베이스의 자동 증가 기능을 사용하는 방식으로 이해하면 됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-086",
        "kind": "code",
        "content": "[plain text]\n저장 전 Java 객체\nid = null\n\nINSERT 실행 후\nid = 1",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-087",
        "kind": "heading",
        "content": "## 11. `@Column`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-088",
        "kind": "code",
        "content": "[java]\n@Column(nullable = false, length = 100)\nprivate String title;",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-089",
        "kind": "paragraph",
        "content": "- `nullable = false`: DB에서 `NULL`을 허용하지 않음\n- `length = 100`: 문자열 컬럼 길이 설정에 사용\n- `name`: Java 필드와 다른 컬럼명을 사용할 때 지정\n`columnDefinition`은 DB에 종속적인 SQL 조각을 지정할 수 있지만 이식성이 떨어질 수 있으므로 꼭 필요할 때만 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-090",
        "kind": "heading",
        "content": "## 12. Entity 기본 생성자",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-091",
        "kind": "paragraph",
        "content": "JPA Entity는 JPA 구현체가 객체를 만들 수 있도록 `public` 또는 `protected` 기본 생성자를 가져야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-092",
        "kind": "code",
        "content": "[java]\n@NoArgsConstructor(access = AccessLevel.PROTECTED)",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-093",
        "kind": "paragraph",
        "content": "이 애너테이션은 Lombok이 다음 생성자를 만들게 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-094",
        "kind": "code",
        "content": "[java]\nprotected StudyEntity() {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-095",
        "kind": "heading",
        "content": "## 13. Repository Interface와 실제 구현 객체",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-096",
        "kind": "paragraph",
        "content": "Repository는 데이터베이스 접근 역할을 담당합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-097",
        "kind": "code",
        "content": "[java]\npublic interface StudyRepository\n        extends JpaRepository<StudyEntity, Long> {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-098",
        "kind": "paragraph",
        "content": "여기에는 Interface 개념이 두 단계로 등장합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-099",
        "kind": "code",
        "content": "[plain text]\nStudyRepository\n→ 우리가 선언한 도메인 Repository Interface\n\nJpaRepository\n→ Spring Data JPA가 제공하는 Repository Interface",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-100",
        "kind": "heading",
        "content": "### Interface 상속",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-101",
        "kind": "paragraph",
        "content": "Interface는 다른 Interface를 `extends`할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-102",
        "kind": "code",
        "content": "[java]\npublic interface StudyRepository\n        extends JpaRepository<StudyEntity, Long> {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-103",
        "kind": "paragraph",
        "content": "따라서 `StudyRepository`는 자신에게 메서드가 직접 적혀 있지 않아도 상위 Interface가 정의한 기능 계약을 물려받습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-104",
        "kind": "code",
        "content": "[plain text]\nJpaRepository가 제공하는 계약\n→ save, findById, findAll, delete 등\n\nStudyRepository\n→ 위 계약을 StudyEntity와 Long 타입으로 사용",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-105",
        "kind": "paragraph",
        "content": "제네릭 타입은 다음처럼 읽습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-106",
        "kind": "code",
        "content": "[plain text]\nStudyEntity\n→ 이 Repository가 관리할 Entity\n\nLong\n→ StudyEntity의 ID 타입",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-107",
        "kind": "heading",
        "content": "### `JpaRepository`는 JPA 표준 Interface가 아니다",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-108",
        "kind": "paragraph",
        "content": "이름에 JPA가 들어가지만 `JpaRepository`는 Jakarta Persistence 표준에 포함된 Interface가 아닙니다. **Spring Data JPA가 제공하는 Interface**입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-109",
        "kind": "code",
        "content": "[plain text]\nJakarta Persistence 표준 Interface\n→ EntityManager\n\nSpring Data JPA Interface\n→ JpaRepository",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-110",
        "kind": "paragraph",
        "content": "이 구분을 해야 JPA, Hibernate와 Spring Data JPA의 역할이 섞이지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-111",
        "kind": "heading",
        "content": "### 구현 클래스를 작성하지 않았는데 왜 사용할 수 있는가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-112",
        "kind": "paragraph",
        "content": "Spring Data JPA는 애플리케이션 시작 시 Repository Interface를 분석하고 Proxy 객체를 만듭니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-113",
        "kind": "code",
        "content": "[plain text]\nStudyRepository Interface 발견\n→ Spring Data JPA Repository Factory 동작\n→ StudyRepository 타입의 Proxy 생성\n→ Spring Bean으로 등록\n→ StudyService 생성자에 주입",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-114",
        "kind": "paragraph",
        "content": "주입되는 객체는 개발자가 작성한 `StudyRepositoryImpl` 클래스가 아닙니다. Spring Data JPA가 런타임에 만든 Proxy입니다.\n기본 CRUD 메서드의 실제 처리는 일반적으로 Spring Data JPA의 기본 구현 클래스인 `SimpleJpaRepository`에 위임됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-115",
        "kind": "code",
        "content": "[plain text]\nStudyService\n→ StudyRepository Proxy\n→ SimpleJpaRepository\n→ JPA EntityManager\n→ Hibernate\n→ JDBC\n→ MySQL",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-116",
        "kind": "heading",
        "content": "### `save()` 내부의 연결",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-117",
        "kind": "paragraph",
        "content": "Spring Data JPA의 `save()`는 Entity가 새로운지 판단한 뒤 JPA `EntityManager`를 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-118",
        "kind": "code",
        "content": "[plain text]\n새 Entity\n→ EntityManager.persist(...)\n\n기존 Entity 또는 분리된 상태\n→ EntityManager.merge(...)",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-119",
        "kind": "paragraph",
        "content": "따라서 다음 코드는 한 계층에서 바로 DB로 가는 것이 아닙니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-120",
        "kind": "code",
        "content": "[java]\nstudyRepository.save(study);",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-121",
        "kind": "code",
        "content": "[plain text]\nJpaRepository.save()\n→ SimpleJpaRepository\n→ EntityManager.persist() 또는 merge()\n→ Hibernate 구현\n→ SQL\n→ MySQL",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-122",
        "kind": "heading",
        "content": "### Query Method는 누가 구현하는가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-123",
        "kind": "paragraph",
        "content": "나중에 다음 메서드를 추가할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-124",
        "kind": "code",
        "content": "[java]\nOptional<UserEntity> findByEmail(String email);",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-125",
        "kind": "paragraph",
        "content": "우리는 메서드 이름과 반환 타입만 Interface에 선언합니다. Spring Data JPA가 이름을 분석하고 쿼리 실행 로직을 구성합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-126",
        "kind": "code",
        "content": "[plain text]\nfindByEmail\n→ find\n→ 조건: email\n→ 조회 쿼리 생성과 실행",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-127",
        "kind": "paragraph",
        "content": "기본 CRUD는 `SimpleJpaRepository`가 제공하고, 이름 기반 Query Method는 Spring Data의 Query 생성 기능이 처리한다고 구분하면 됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-128",
        "kind": "heading",
        "content": "### 런타임 객체 확인 실험",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-129",
        "kind": "paragraph",
        "content": "학습 목적으로 Service에서 실제 주입 객체의 클래스 이름을 잠시 출력할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-130",
        "kind": "code",
        "content": "[java]\nSystem.out.println(\n        studyRepository.getClass().getName()\n);",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-131",
        "kind": "paragraph",
        "content": "환경과 Spring 버전에 따라 이름은 달라질 수 있지만 Proxy 형태의 클래스가 표시될 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-132",
        "kind": "code",
        "content": "[plain text]\n핵심 확인\n→ StudyRepository라는 구현 클래스를 직접 만들지 않았음\n→ 런타임에 Spring Data JPA가 객체를 만들어 주입함",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-133",
        "kind": "paragraph",
        "content": "출력된 내부 클래스 이름 자체를 외우지는 않습니다. Proxy가 Interface 호출을 받아 실제 Repository 처리로 연결한다는 구조만 이해합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-134",
        "kind": "heading",
        "content": "### 기본 제공 메서드",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-135",
        "kind": "table",
        "content": "메서드\t작업\n`save(entity)`\t새 Entity 저장 또는 기존 Entity 상태 병합\n`findById(id)`\t기본 키로 한 건 조회\n`findAll()`\t전체 조회\n`delete(entity)`\tEntity 삭제\n`existsById(id)`\tID 존재 여부 확인",
        "type": "table"
      },
      {
        "id": "spring-chapter-00-jpa-block-136",
        "kind": "heading",
        "content": "### 전체 계층 정리",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-137",
        "kind": "code",
        "content": "[plain text]\nStudyRepository\n→ 우리 도메인의 Interface\n\nJpaRepository\n→ Spring Data JPA의 Interface\n\nRepository Proxy\n→ Spring Data JPA가 런타임에 생성\n\nSimpleJpaRepository\n→ 기본 CRUD 로직\n\nEntityManager\n→ JPA 표준 Interface\n\nHibernate\n→ JPA 구현체\n\nMySQL Driver\n→ JDBC를 통해 실제 DB와 통신",
        "type": "code"
      },
      {
        "id": "spring-chapter-00-jpa-block-138",
        "kind": "paragraph",
        "content": "이 계층을 설명할 수 있으면 Interface가 단순한 문법이 아니라 기술 사이의 경계를 만드는 도구라는 점을 이해한 것입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-139",
        "kind": "heading",
        "content": "## 14. 직접 실습",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-140",
        "kind": "paragraph",
        "content": "1. MySQL에서 `studymate` 데이터베이스를 준비합니다.\n2. Study Entity를 직접 작성합니다.\n3. 애플리케이션을 실행해 생성된 테이블을 확인합니다.\n4. DB 도구에서 `tb_studies`의 컬럼을 확인합니다.\n5. SQL로 샘플 데이터를 한 행 입력합니다.\n6. Chapter 01에서 Repository 조회 API로 같은 데이터를 가져옵니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-141",
        "kind": "heading",
        "content": "## 이 단계에서 알아야 하는 범위",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-142",
        "kind": "heading",
        "content": "### 반드시 이해",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-143",
        "kind": "paragraph",
        "content": "- 테이블, 행, 열\n- Primary Key\n- Entity와 테이블의 대응 관계\n- `@Entity`, `@Table`, `@Id`, `@GeneratedValue`, `@Column`\n- JPA가 하나의 Interface가 아니라 표준 명세이며, 그 안에 `EntityManager` 같은 Interface가 있다는 점\n- Hibernate가 StudyMate에서 사용하는 JPA 구현체라는 점\n- Spring Data JPA와 JPA가 같은 것이 아니라는 점\n- `JpaRepository`가 Spring Data JPA의 Interface라는 점\n- Repository Proxy, `SimpleJpaRepository`, `EntityManager`, Hibernate의 호출 순서\n- `JpaRepository<Entity, IdType>` 읽는 법",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-144",
        "kind": "heading",
        "content": "### 나중에 학습",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-145",
        "kind": "paragraph",
        "content": "- 영속성 컨텍스트 상태 전이\n- 1차 캐시\n- Flush의 정확한 시점\n- SQL 실행 계획과 인덱스\n- 복합 키와 상속 매핑",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-00-jpa-block-146",
        "kind": "heading",
        "content": "## 공식 참고 문서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-00-jpa-block-147",
        "kind": "paragraph",
        "content": "- [Jakarta Persistence Entity](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/entity)\n- [Jakarta Persistence Id](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/id)\n- [Jakarta Persistence GeneratedValue](https://jakarta.ee/specifications/persistence/3.0/apidocs/jakarta.persistence/jakarta/persistence/generatedvalue)\n- [Jakarta Persistence Table](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/table)\n- [Jakarta Persistence EntityManager Interface](https://jakarta.ee/specifications/persistence/3.2/apidocs/jakarta.persistence/jakarta/persistence/entitymanager)\n- [Hibernate와 Jakarta Persistence](https://docs.hibernate.org/orm/current/introduction/html_single/#preface-jpa)\n- [Spring Boot JPA와 Spring Data JPA](https://docs.spring.io/spring-boot/reference/data/sql.html#data.sql.jpa-and-spring-data)\n- [Spring Data JPA Repository Core Concepts](https://docs.spring.io/spring-data/jpa/reference/repositories/core-concepts.html)\n- [Spring Data JPA Entity 저장](https://docs.spring.io/spring-data/jpa/reference/jpa/entity-persistence.html)\n- [MySQL Primary Key Guidance](https://dev.mysql.com/doc/refman/8.4/en/using-innodb-tables.html)",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "3a26e559a650814b952af54630ddb03a",
    "sourceFile": "notion/chapter-00-jpa.md",
    "chapterLabel": "Chapter 00 · 기본 개념",
    "objective": "테이블, Entity, JPA와 Repository가 연결되는 첫 흐름을 구현합니다.",
    "readingMinutes": 30,
    "order": 15,
    "parentId": "spring-chapter-00",
    "practiceUnitIds": [
      "spring-practice-03"
    ],
    "readOnly": true,
    "kind": "course",
    "searchText": "관계형 db와 jpa 첫걸음\n테이블, entity, jpa와 repository가 연결되는 첫 흐름을 구현합니다.\nspring boot 프로젝트를 만들면서 `spring data jpa`와 mysql driver를 추가했습니다. 하지만 db가 무엇인지 모르는 상태에서 `@entity`, `@id`, `jparepository`부터 사용하면 애너테이션을 붙였더니 데이터가 저장된다고만 이해하기 쉽습니다.\n먼저 java 객체의 값이 어디에 저장되는지부터 생각해 봅시다. 서버를 끄면 메모리에 있던 객체는 사라지지만 사용자가 만든 스터디는 다음 실행에서도 남아 있어야 합니다. 이를 위해 database에 데이터를 저장합니다.\n이번 내용에서는 테이블, 행, 열, primary key를 먼저 확인하고, 그 구조가 `studyentity`와 어떻게 연결되는지 알아봅니다. 그다음 jpa, hibernate, spring data jpa의 차이를 구분해봅시다.\n[plain text]\njava 객체\n→ jpa api\n→ hibernate가 sql 생성\n→ mysql에 데이터 저장\n현재는 복잡한 쿼리 최적화보다 **객체와 테이블이 어떻게 연결되는가**를 이해하는 것이 우선입니다.\n## 학습 목표\n다음 두 구조가 어떻게 연결되는지 설명할 수 있어야 합니다.\n[java]\n@entity\n@table(name = \"tb_studies\")\npublic class studyentity {\n    @id\n    @generatedvalue(strategy = generationtype.identity)\n    private long id;\n\n    @column(nullable = false)\n    private string title;\n}\n[plain text]\ntb_studies\n+----+----------------------+\n| id | title                |\n+----+----------------------+\n|  1 | spring boot 스터디   |\n+----+----------------------+\n## 1. 데이터베이스가 필요한 이유\n애플리케이션의 java 객체는 서버가 종료되면 메모리에서 사라집니다. study, todo, user를 서버 재시작 후에도 유지하려면 데이터를 영구적으로 저장할 공간이 필요합니다.\n저장 위치\t특징\njava 메모리\t실행 중 객체를 사용하며 서버가 종료되면 사라질 수 있습니다.\ndatabase\t데이터를 영구 저장해 서버를 다시 실행한 뒤에도 조회할 수 있습니다.\n## 2. 관계형 데이터베이스\n관계형 데이터베이스는 데이터를 테이블 형태로 저장합니다.\n### 테이블\n같은 종류의 데이터를 모아 두는 구조입니다.\n[plain text]\ntb_studies\n### 행, row\n실제 데이터 한 건입니다.\n[plain text]\n1 | spring boot 스터디 | 매주 월요일 진행\n### 열, column\n각 데이터가 가진 속성입니다.\n[plain text]\nid | title | content\n## 3. study 테이블 예시\nid\ttitle\tcontent\n1\tspring boot 스터디\t매주 월요일 진행\n2\t알고리즘 스터디\t매주 수요일 진행\n각 행은 study 한 개이고 각 열은 study가 가진 값입니다.\n## 4. primary key\nprimary key, 기본 키는 테이블의 각 행을 고유하게 구분하는 값입니다.\nstudymate에서는 `id`를 기본 키로 사용합니다.\n[plain text]\nid = 1\n→ 첫 번째 study를 고유하게 식별\n기본 키는 중복되지 않아야 하고 비어 있으면 안 됩니다. mysql은 숫자 id를 자동 증가시키는 방식을 사용할 수 있습니다.\n## 5. sql과 crud\n데이터베이스에 작업을 요청하는 언어를 sql이라고 합니다.\n[sql]\nselect * from tb_studies;\n[sql]\ninsert into tb_studies(title, content)\nvalues ('spring boot 스터디', '매주 월요일 진행');\n[sql]\nupdate tb_studies\nset title = 'spring 심화 스터디'\nwhere id = 1;\n[sql]\ndelete from tb_studies\nwhere id = 1;\n애플리케이션 crud와 sql은 다음처럼 연결됩니다.\n애플리케이션 작업\tsql\ncreate\t`insert`\nread\t`select`\nupdate\t`update`\ndelete\t`delete`\n## 6. orm, jpa와 구현체\njava에서는 객체를 사용하고 관계형 db에서는 테이블을 사용합니다. 따라서 객체 필드와 테이블 컬럼을 연결하고, 객체에 대한 작업을 sql로 바꾸는 계층이 필요합니다.\norm은 `studyentity.id`를 `tb_studies.id`와, `studyentity.title`을 `tb_studies.title`과 연결하는 것처럼 객체 필드와 테이블 컬럼을 매핑합니다.\norm은 object-relational mapping의 약자로, 객체와 관계형 데이터베이스 사이를 매핑하는 방식입니다.\n### jpa는 하나의 interface가 아니라 표준 명세다\n입문 설명에서 jpa를 “interface”라고 부르는 경우가 있지만, 정확히 말하면 jpa의 현재 공식 명칭인 **jakarta persistence는 java orm이 따라야 할 api와 동작 규칙을 정의한 표준 명세**입니다.\njpa 명세에는 다음이 포함됩니다.\njpa 명세에는 매핑 애너테이션, `entitymanager` 같은 api, entity 생명주기와 영속성 컨텍스트 규칙, jpql, 트랜잭션과 flush에 관한 동작 규칙이 포함됩니다.\n즉, 다음 두 문장을 구분해야 합니다.\njpa를 하나의 interface라고 부르는 것은 부정확합니다. jpa는 orm 표준 명세이며, 그 api 안에 `entitymanager`와 같은 여러 interface가 존재합니다.\n### 핵심 interface: entitymanager\njpa가 정의한 대표적인 interface가 `entitymanager`입니다.\n[java]\npublic interface entitymanager {\n\n    void persist(object entity);\n\n    <t> t find(\n            class<t> entityclass,\n            object primarykey\n    );\n\n    <t> t merge(t entity);\n\n    void remove(object entity);\n\n    void flush();\n}\n위 코드는 개념을 보기 위해 핵심 메서드만 줄여 쓴 형태입니다. `entitymanager`는 다음 기능의 약속을 정의합니다.\n메서드\t기본 역할\n`persist`\t새 entity를 영속 상태로 만듭니다.\n`find`\t기본 키로 entity를 찾습니다.\n`merge`\t전달받은 상태를 관리되는 entity에 병합합니다.\n`remove`\tentity를 삭제 대상으로 만듭니다.\n`flush`\t영속성 컨텍스트의 변경을 db와 동기화합니다.\n하지만 interface에는 실제 sql 생성과 db 통신 로직이 완성되어 있지 않습니다. 실제 구현체가 필요합니다.\n### studymate에서 사용하는 jpa 구현체: hibernate orm\nstudymate는 `spring-boot-starter-data-jpa`를 사용합니다. spring boot의 일반적인 starter 구성에는 다음 핵심 요소가 포함됩니다.\n[plain text]\nhibernate orm\n→ jpa 구현체\n\nspring data jpa\n→ repository 개발 편의 기능\n\nspring orm\n→ spring과 orm 기술의 통합 지원\nhibernate는 jpa가 정의한 `entitymanager`, 매핑 애너테이션과 동작 규칙을 실제로 구현합니다.\n우리 코드가 jpa 표준 api를 호출하면 hibernate 구현 코드가 실행됩니다. hibernate는 sql을 생성하고 jdbc driver를 통해 mysql과 통신합니다.\n예를 들어 jpa api 기준으로 다음 동작을 요청하면,\n[java]\nentitymanager.find(studyentity.class, 1l);\nstudymate에서는 hibernate가 이를 실제 db 조회로 처리합니다.\n[plain text]\nentitymanager.find(...)\n→ hibernate가 entity 매핑 정보 확인\n→ sql 생성\n→ jdbc로 mysql에 전달\n→ 조회 결과를 studyentity로 구성\n### 구현체를 분리하는 이유\n우리 코드가 hibernate 전용 클래스보다 jpa 표준 api를 기준으로 작성되면, 사용하는 쪽은 구체적인 내부 구현보다 약속에 의존할 수 있습니다.\n[plain text]\n사용하는 코드\n→ entitymanager interface의 기능을 사용\n\n실제 동작\n→ hibernate가 구현\n다른 jpa provider로 교체하는 것이 항상 설정 하나로 끝나는 것은 아닙니다. 구현체별 설정과 동작 차이가 있을 수 있습니다. 하지만 표준 api를 기준으로 코드를 작성하면 특정 구현체에 직접 묶이는 범위를 줄일 수 있습니다.\n### hibernate의 자체 api도 있다\nhibernate는 jpa 구현체인 동시에 jpa 표준보다 더 많은 자체 기능도 제공합니다.\n[plain text]\njpa 표준 api\n→ entitymanager\n\nhibernate 자체 api\n→ session 등\nhibernate의 `session`은 jpa `entitymanager`와 가까운 역할을 하지만 hibernate 전용 api입니다. 입문 과정에서는 먼저 jpa 표준 api와 spring data jpa를 사용하고, 구현체 전용 기능이 실제로 필요할 때 구분해 학습합니다.\n### 현재 구현체를 gradle에서 확인하기\n의존성 트리에서 hibernate가 포함되어 있는지 확인합니다.\n[bash]\n./gradlew dependencyinsight \\\n  --dependency hibernate-core \\\n  --configuration runtimeclasspath\n또는 전체 runtime 의존성을 확인할 수 있습니다.\n[bash]\n./gradlew dependencies \\\n  --configuration runtimeclasspath\n이 실험으로 다음 연결을 확인합니다.\n[plain text]\nbuild.gradle에 spring data jpa starter 추가\n→ 전이 의존성으로 hibernate orm 포함\n→ 실행 시 hibernate가 jpa provider로 동작\n### 세 개념을 한 문장으로 구분하기\n기술\t역할\njpa, jakarta persistence\torm의 표준 명세와 api를 정의합니다.\nhibernate orm\tjpa 표준을 실제로 실행하는 구현체이자 provider입니다.\nspring data jpa\tjpa를 기반으로 repository 작성을 편리하게 해 주는 spring 프로젝트입니다.\n이 세 가지는 서로 대체 관계가 아닙니다. studymate에서는 세 계층이 함께 동작합니다.\n## 7. `@entity`\n[java]\n@entity\npublic class studyentity {\n}\n`@entity`는 이 클래스가 jpa가 관리하는 entity임을 나타냅니다. entity의 필드들은 기본적으로 테이블 컬럼과 연결될 수 있습니다.\n## 8. `@table`\n[java]\n@table(name = \"tb_studies\")\nentity가 연결될 테이블 이름을 지정합니다.\n[plain text]\nstudyentity\n↔ tb_studies\n`@entity(name = \"tb_studies\")`의 `name`은 jpql에서 사용하는 entity 이름이고 실제 테이블명을 명확하게 지정하려면 `@table(name = \"tb_studies\")`를 사용하는 편이 이해하기 쉽습니다.\n## 9. `@id`\n[java]\n@id\nprivate long id;\n`@id`는 entity의 기본 키 필드를 표시합니다. 모든 entity는 기본 키를 가져야 합니다.\n## 10. `@generatedvalue`\n[java]\n@generatedvalue(strategy = generationtype.identity)\n새 행을 저장할 때 기본 키 값을 생성하는 전략을 지정합니다. `identity`는 데이터베이스의 자동 증가 기능을 사용하는 방식으로 이해하면 됩니다.\n[plain text]\n저장 전 java 객체\nid = null\n\ninsert 실행 후\nid = 1\n## 11. `@column`\n[java]\n@column(nullable = false, length = 100)\nprivate string title;\n- `nullable = false`: db에서 `null`을 허용하지 않음\n- `length = 100`: 문자열 컬럼 길이 설정에 사용\n- `name`: java 필드와 다른 컬럼명을 사용할 때 지정\n`columndefinition`은 db에 종속적인 sql 조각을 지정할 수 있지만 이식성이 떨어질 수 있으므로 꼭 필요할 때만 사용합니다.\n## 12. entity 기본 생성자\njpa entity는 jpa 구현체가 객체를 만들 수 있도록 `public` 또는 `protected` 기본 생성자를 가져야 합니다.\n[java]\n@noargsconstructor(access = accesslevel.protected)\n이 애너테이션은 lombok이 다음 생성자를 만들게 합니다.\n[java]\nprotected studyentity() {\n}\n## 13. repository interface와 실제 구현 객체\nrepository는 데이터베이스 접근 역할을 담당합니다.\n[java]\npublic interface studyrepository\n        extends jparepository<studyentity, long> {\n}\n여기에는 interface 개념이 두 단계로 등장합니다.\n[plain text]\nstudyrepository\n→ 우리가 선언한 도메인 repository interface\n\njparepository\n→ spring data jpa가 제공하는 repository interface\n### interface 상속\ninterface는 다른 interface를 `extends`할 수 있습니다.\n[java]\npublic interface studyrepository\n        extends jparepository<studyentity, long> {\n}\n따라서 `studyrepository`는 자신에게 메서드가 직접 적혀 있지 않아도 상위 interface가 정의한 기능 계약을 물려받습니다.\n[plain text]\njparepository가 제공하는 계약\n→ save, findbyid, findall, delete 등\n\nstudyrepository\n→ 위 계약을 studyentity와 long 타입으로 사용\n제네릭 타입은 다음처럼 읽습니다.\n[plain text]\nstudyentity\n→ 이 repository가 관리할 entity\n\nlong\n→ studyentity의 id 타입\n### `jparepository`는 jpa 표준 interface가 아니다\n이름에 jpa가 들어가지만 `jparepository`는 jakarta persistence 표준에 포함된 interface가 아닙니다. **spring data jpa가 제공하는 interface**입니다.\n[plain text]\njakarta persistence 표준 interface\n→ entitymanager\n\nspring data jpa interface\n→ jparepository\n이 구분을 해야 jpa, hibernate와 spring data jpa의 역할이 섞이지 않습니다.\n### 구현 클래스를 작성하지 않았는데 왜 사용할 수 있는가\nspring data jpa는 애플리케이션 시작 시 repository interface를 분석하고 proxy 객체를 만듭니다.\n[plain text]\nstudyrepository interface 발견\n→ spring data jpa repository factory 동작\n→ studyrepository 타입의 proxy 생성\n→ spring bean으로 등록\n→ studyservice 생성자에 주입\n주입되는 객체는 개발자가 작성한 `studyrepositoryimpl` 클래스가 아닙니다. spring data jpa가 런타임에 만든 proxy입니다.\n기본 crud 메서드의 실제 처리는 일반적으로 spring data jpa의 기본 구현 클래스인 `simplejparepository`에 위임됩니다.\n[plain text]\nstudyservice\n→ studyrepository proxy\n→ simplejparepository\n→ jpa entitymanager\n→ hibernate\n→ jdbc\n→ mysql\n### `save()` 내부의 연결\nspring data jpa의 `save()`는 entity가 새로운지 판단한 뒤 jpa `entitymanager`를 사용합니다.\n[plain text]\n새 entity\n→ entitymanager.persist(...)\n\n기존 entity 또는 분리된 상태\n→ entitymanager.merge(...)\n따라서 다음 코드는 한 계층에서 바로 db로 가는 것이 아닙니다.\n[java]\nstudyrepository.save(study);\n[plain text]\njparepository.save()\n→ simplejparepository\n→ entitymanager.persist() 또는 merge()\n→ hibernate 구현\n→ sql\n→ mysql\n### query method는 누가 구현하는가\n나중에 다음 메서드를 추가할 수 있습니다.\n[java]\noptional<userentity> findbyemail(string email);\n우리는 메서드 이름과 반환 타입만 interface에 선언합니다. spring data jpa가 이름을 분석하고 쿼리 실행 로직을 구성합니다.\n[plain text]\nfindbyemail\n→ find\n→ 조건: email\n→ 조회 쿼리 생성과 실행\n기본 crud는 `simplejparepository`가 제공하고, 이름 기반 query method는 spring data의 query 생성 기능이 처리한다고 구분하면 됩니다.\n### 런타임 객체 확인 실험\n학습 목적으로 service에서 실제 주입 객체의 클래스 이름을 잠시 출력할 수 있습니다.\n[java]\nsystem.out.println(\n        studyrepository.getclass().getname()\n);\n환경과 spring 버전에 따라 이름은 달라질 수 있지만 proxy 형태의 클래스가 표시될 수 있습니다.\n[plain text]\n핵심 확인\n→ studyrepository라는 구현 클래스를 직접 만들지 않았음\n→ 런타임에 spring data jpa가 객체를 만들어 주입함\n출력된 내부 클래스 이름 자체를 외우지는 않습니다. proxy가 interface 호출을 받아 실제 repository 처리로 연결한다는 구조만 이해합니다.\n### 기본 제공 메서드\n메서드\t작업\n`save(entity)`\t새 entity 저장 또는 기존 entity 상태 병합\n`findbyid(id)`\t기본 키로 한 건 조회\n`findall()`\t전체 조회\n`delete(entity)`\tentity 삭제\n`existsbyid(id)`\tid 존재 여부 확인\n### 전체 계층 정리\n[plain text]\nstudyrepository\n→ 우리 도메인의 interface\n\njparepository\n→ spring data jpa의 interface\n\nrepository proxy\n→ spring data jpa가 런타임에 생성\n\nsimplejparepository\n→ 기본 crud 로직\n\nentitymanager\n→ jpa 표준 interface\n\nhibernate\n→ jpa 구현체\n\nmysql driver\n→ jdbc를 통해 실제 db와 통신\n이 계층을 설명할 수 있으면 interface가 단순한 문법이 아니라 기술 사이의 경계를 만드는 도구라는 점을 이해한 것입니다.\n## 14. 직접 실습\n1. mysql에서 `studymate` 데이터베이스를 준비합니다.\n2. study entity를 직접 작성합니다.\n3. 애플리케이션을 실행해 생성된 테이블을 확인합니다.\n4. db 도구에서 `tb_studies`의 컬럼을 확인합니다.\n5. sql로 샘플 데이터를 한 행 입력합니다.\n6. chapter 01에서 repository 조회 api로 같은 데이터를 가져옵니다.\n## 이 단계에서 알아야 하는 범위\n### 반드시 이해\n- 테이블, 행, 열\n- primary key\n- entity와 테이블의 대응 관계\n- `@entity`, `@table`, `@id`, `@generatedvalue`, `@column`\n- jpa가 하나의 interface가 아니라 표준 명세이며, 그 안에 `entitymanager` 같은 interface가 있다는 점\n- hibernate가 studymate에서 사용하는 jpa 구현체라는 점\n- spring data jpa와 jpa가 같은 것이 아니라는 점\n- `jparepository`가 spring data jpa의 interface라는 점\n- repository proxy, `simplejparepository`, `entitymanager`, hibernate의 호출 순서\n- `jparepository<entity, idtype>` 읽는 법\n### 나중에 학습\n- 영속성 컨텍스트 상태 전이\n- 1차 캐시\n- flush의 정확한 시점\n- sql 실행 계획과 인덱스\n- 복합 키와 상속 매핑\n## 공식 참고 문서\n- [jakarta persistence entity](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/entity)\n- [jakarta persistence id](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/id)\n- [jakarta persistence generatedvalue](https://jakarta.ee/specifications/persistence/3.0/apidocs/jakarta.persistence/jakarta/persistence/generatedvalue)\n- [jakarta persistence table](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/table)\n- [jakarta persistence entitymanager interface](https://jakarta.ee/specifications/persistence/3.2/apidocs/jakarta.persistence/jakarta/persistence/entitymanager)\n- [hibernate와 jakarta persistence](https://docs.hibernate.org/orm/current/introduction/html_single/#preface-jpa)\n- [spring boot jpa와 spring data jpa](https://docs.spring.io/spring-boot/reference/data/sql.html#data.sql.jpa-and-spring-data)\n- [spring data jpa repository core concepts](https://docs.spring.io/spring-data/jpa/reference/repositories/core-concepts.html)\n- [spring data jpa entity 저장](https://docs.spring.io/spring-data/jpa/reference/jpa/entity-persistence.html)\n- [mysql primary key guidance](https://dev.mysql.com/doc/refman/8.4/en/using-innodb-tables.html)"
  },
  {
    "id": "spring-chapter-01",
    "bookId": "spring",
    "title": "Chapter 01. 스터디 조회 API와 요청 흐름",
    "blocks": [
      {
        "id": "spring-chapter-01-block-001",
        "kind": "paragraph",
        "content": "이번 챕터부터는 실제로 Spring Boot를 이용한 애플리케이션 개발을 시작합니다.\n처음부터 생성·수정·삭제까지 모두 만들지는 않습니다. 먼저 DB에 저장된 스터디를 조회하면서 하나의 HTTP 요청이 Spring MVC, Service, Repository와 JPA를 거쳐 처리되는 흐름을 확인해 봅시다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-002",
        "kind": "heading",
        "content": "## 이번 챕터에서 만들 기능",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-003",
        "kind": "table",
        "content": "기능\tHTTP 메서드\t경로\t정상 상태 코드\nStudy 목록 조회\t`GET`\t`/api/v1/studies`\t`200 OK`\nStudy 상세 조회\t`GET`\t`/api/v1/studies/{id}`\t`200 OK`",
        "type": "table"
      },
      {
        "id": "spring-chapter-01-block-004",
        "kind": "heading",
        "content": "## Spring MVC에서 요청이 처리되는 흐름",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-005",
        "kind": "paragraph",
        "content": "클라이언트가 Controller의 메서드를 직접 실행하는 것은 아닙니다. 내장 Tomcat이 HTTP 요청을 받은 뒤 Spring MVC의 중앙 진입점인 `DispatcherServlet`에 전달합니다. `DispatcherServlet`은 애플리케이션이 시작될 때 등록된 요청 정보를 바탕으로 HTTP 메서드와 경로에 맞는 Controller 메서드를 찾습니다.\n예를 들어 `GET /api/v1/studies` 요청이 들어오면 `StudyController.findAll()`이 실행됩니다. Controller는 `StudyService.findAll()`을 호출하고, Service는 `StudyRepository.findAll()`을 이용해 DB에 저장된 데이터를 조회합니다. 실제 `SELECT`는 JPA 구현체인 Hibernate가 생성하고 실행합니다.\n조회 결과는 `StudyEntity` 목록으로 돌아옵니다. Service가 이를 API 응답에 사용할 `StudySummaryResponse` 목록으로 변환하고, Spring MVC가 반환된 Java 객체를 JSON으로 직렬화해 `200 OK`와 함께 클라이언트에게 전달합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-006",
        "kind": "heading",
        "content": "## Study 데이터 구조 설계",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-007",
        "kind": "paragraph",
        "content": "무작정 Java 클래스부터 만들지 말고 사용자가 어떤 데이터를 필요로 하는지 먼저 생각해 봅시다.\n사용자는 자신이 원하는 스터디를 만들고, 스터디의 이름과 내용을 작성합니다. 실제 서비스라면 모집 인원, 진행 기간과 작성자 같은 값도 필요할 수 있지만 현재는 요청 흐름을 이해하는 데 필요한 값만 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-008",
        "kind": "table",
        "content": "id\ttitle\tcontent\n1\tSpring Boot 스터디\t매주 월요일 진행",
        "type": "table"
      },
      {
        "id": "spring-chapter-01-block-009",
        "kind": "paragraph",
        "content": "`id`는 각각의 스터디를 구분하는 고유 번호입니다. `title`은 스터디 이름이고, `content`는 스터디에 대한 설명입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-010",
        "kind": "heading",
        "content": "## StudyEntity 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-011",
        "kind": "paragraph",
        "content": "위에서 생각한 테이블을 Java 객체로 표현해봅시다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-012",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.entity;\n\nimport jakarta.persistence.Column;\nimport jakarta.persistence.Entity;\nimport jakarta.persistence.GeneratedValue;\nimport jakarta.persistence.GenerationType;\nimport jakarta.persistence.Id;\nimport jakarta.persistence.Table;\nimport lombok.AccessLevel;\nimport lombok.Getter;\nimport lombok.NoArgsConstructor;\n\n@Getter\n@Entity\n@Table(name = \"tb_studies\")\n@NoArgsConstructor(access = AccessLevel.PROTECTED)\npublic class StudyEntity {\n\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n\n    @Column(nullable = false)\n    private String title;\n\n    @Column(columnDefinition = \"TEXT\")\n    private String content;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-01-block-013",
        "kind": "heading",
        "content": "### Entity는 일반 Java 객체와 무엇이 다른가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-014",
        "kind": "paragraph",
        "content": "Entity도 Java 객체입니다. 다만 `@Entity`가 붙은 객체는 JPA가 DB 테이블과 연결하고 영속성 컨텍스트에서 관리합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-015",
        "kind": "table",
        "content": "Entity 필드\tDB 컬럼\n`StudyEntity.id`\t`tb_studies.id`\n`StudyEntity.title`\t`tb_studies.title`\n`StudyEntity.content`\t`tb_studies.content`",
        "type": "table"
      },
      {
        "id": "spring-chapter-01-block-016",
        "kind": "paragraph",
        "content": "`@Table`은 연결할 테이블 이름을 지정합니다. `@Id`는 Primary Key로 사용할 필드를 표시하고, `@GeneratedValue`는 새로운 데이터를 저장할 때 ID를 생성하는 방식을 지정합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-017",
        "kind": "heading",
        "content": "### 기본 생성자가 필요한 이유",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-018",
        "kind": "paragraph",
        "content": "JPA 구현체는 DB에서 조회한 값으로 Entity 객체를 만들어야 합니다. 이를 위해 Entity에는 `public` 또는 `protected` 기본 생성자가 필요합니다.\n`@NoArgsConstructor(access = AccessLevel.PROTECTED)`를 사용하면 Lombok이 `protected StudyEntity() { }` 형태의 생성자를 만듭니다. JPA에는 객체를 생성할 통로를 제공하면서 외부 코드가 의미 없는 빈 Entity를 쉽게 만들지 못하게 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-019",
        "kind": "heading",
        "content": "## StudyRepository 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-020",
        "kind": "paragraph",
        "content": "이제 Study 데이터에 접근할 Repository를 작성해봅시다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-021",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.repository;\n\nimport com.ducami.studymate.domain.study.entity.StudyEntity;\nimport org.springframework.data.jpa.repository.JpaRepository;\n\npublic interface StudyRepository\n        extends JpaRepository<StudyEntity, Long> {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-01-block-022",
        "kind": "heading",
        "content": "### Interface를 구현하지 않았는데 왜 작동하는 걸까요?",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-023",
        "kind": "paragraph",
        "content": "`StudyRepository`에는 `findAll()`이나 `findById()`의 구현 코드가 없습니다. 여기에서 Chapter 00에서 배운 Interface와 구현체 개념이 실제 Spring 코드에 적용됩니다.\n`StudyRepository`는 개발자가 선언한 Repository Interface이고, `JpaRepository`는 Spring Data JPA가 제공하는 Interface입니다. JPA 자체는 하나의 Interface가 아니라 ORM의 표준 명세와 API 묶음이며, 그 안에는 `EntityManager` 같은 Interface가 존재합니다. StudyMate에서는 Hibernate가 JPA API를 실제로 구현합니다.\n애플리케이션이 시작되면 Spring Data JPA가 `StudyRepository`를 분석해 Repository Proxy 객체를 만들고 Spring Bean으로 등록합니다. `StudyService`에는 우리가 직접 작성한 구현 클래스가 아니라 Spring Data JPA가 만든 객체가 주입됩니다.\n따라서 다음과 같은 메서드를 직접 구현하지 않아도 사용할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-024",
        "kind": "code",
        "content": "[java]\nstudyRepository.findAll();\nstudyRepository.findById(id);",
        "type": "code"
      },
      {
        "id": "spring-chapter-01-block-025",
        "kind": "paragraph",
        "content": "`JpaRepository<StudyEntity, Long>`에서 `StudyEntity`는 Repository가 관리할 Entity이고, `Long`은 Entity ID의 타입입니다.\nRepository를 사용한다고 SQL이 사라지는 것은 아닙니다. 개발자는 Repository 메서드를 사용하고, Spring Data JPA와 Hibernate가 뒤에서 JPA 호출과 SQL 실행을 처리합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-026",
        "kind": "heading",
        "content": "## Response DTO 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-027",
        "kind": "paragraph",
        "content": "Entity를 그대로 반환하지 않고 API에 필요한 형태로 변환해봅시다.\n목록에서는 스터디의 전체 내용보다 ID와 제목만 있으면 됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-028",
        "kind": "code",
        "content": "[java]\n@Getter\n@RequiredArgsConstructor(access = AccessLevel.PRIVATE)\npublic class StudySummaryResponse {\n\n    private final Long id;\n    private final String title;\n\n    public static StudySummaryResponse from(\n            StudyEntity study\n    ) {\n        return new StudySummaryResponse(\n                study.getId(),\n                study.getTitle()\n        );\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-01-block-029",
        "kind": "paragraph",
        "content": "상세 조회에서는 내용도 함께 반환합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-030",
        "kind": "code",
        "content": "[java]\n@Getter\n@RequiredArgsConstructor(access = AccessLevel.PRIVATE)\npublic class StudyResponse {\n\n    private final Long id;\n    private final String title;\n    private final String content;\n\n    public static StudyResponse from(\n            StudyEntity study\n    ) {\n        return new StudyResponse(\n                study.getId(),\n                study.getTitle(),\n                study.getContent()\n        );\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-01-block-031",
        "kind": "heading",
        "content": "### Entity를 그대로 응답하지 않는 이유",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-032",
        "kind": "paragraph",
        "content": "Entity는 DB 저장 구조와 JPA가 관리하는 상태를 표현합니다. Response DTO는 클라이언트에게 공개할 API 응답 형태를 표현합니다.\nEntity에 내부 관리용 필드나 연관관계가 추가되었을 때 이를 그대로 반환하면 공개할 필요가 없는 값이 응답에 포함되거나 JSON 변환 과정이 복잡해질 수 있습니다. 목록 화면처럼 일부 값만 필요한 경우에도 Entity 전체를 반환하면 불필요한 데이터가 전달됩니다.\nDTO를 분리하면 DB 구조가 변경되더라도 외부 API에 공개할 값을 별도로 관리할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-033",
        "kind": "heading",
        "content": "### `from()`의 역할",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-034",
        "kind": "paragraph",
        "content": "`StudySummaryResponse.from(study)`는 `StudyEntity`를 `StudySummaryResponse`로 변환합니다. 변환 규칙을 DTO 안에 모아두기 때문에 Service에서 필드를 하나씩 조립하는 코드가 반복되지 않습니다.\n`from()`은 `static` 메서드이므로 `StudySummaryResponse` 객체를 먼저 만들지 않고 클래스 이름으로 호출할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-035",
        "kind": "heading",
        "content": "## StudyService 목록 조회",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-036",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.service;\n\nimport com.ducami.studymate.domain.study.dto.StudySummaryResponse;\nimport com.ducami.studymate.domain.study.entity.StudyEntity;\nimport com.ducami.studymate.domain.study.repository.StudyRepository;\nimport java.util.ArrayList;\nimport java.util.List;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.stereotype.Service;\nimport org.springframework.transaction.annotation.Transactional;\n\n@Service\n@RequiredArgsConstructor\n@Transactional(readOnly = true)\npublic class StudyService {\n\n    private final StudyRepository studyRepository;\n\n    public List<StudySummaryResponse> findAll() {\n        List<StudyEntity> studies =\n                studyRepository.findAll();\n        List<StudySummaryResponse> responses =\n                new ArrayList<>();\n\n        for (StudyEntity study : studies) {\n            StudySummaryResponse response =\n                    StudySummaryResponse.from(study);\n            responses.add(response);\n        }\n\n        return responses;\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-01-block-037",
        "kind": "paragraph",
        "content": "Service는 DB에서 Study 목록을 조회하고, Entity 목록을 Response DTO 목록으로 변환한 뒤 Controller에 반환합니다.\nController에서 Repository를 직접 호출할 수도 있지만 기능이 추가되면 검증, 권한 확인과 여러 DB 작업이 HTTP 요청 처리 코드에 섞일 수 있습니다. Service를 분리하면 기능을 처리하는 순서를 한곳에서 관리할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-038",
        "kind": "heading",
        "content": "### `@Transactional(readOnly = true)`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-039",
        "kind": "paragraph",
        "content": "`@Transactional(readOnly = true)`는 이 Service의 기본 작업이 조회라는 사실을 표현합니다. `readOnly = true`가 Java 코드의 변경을 무조건 막는 것은 아니며, DB Driver와 JPA 구현체에 읽기 전용 작업이라는 힌트를 전달합니다. Hibernate는 상황에 따라 불필요한 변경 감지를 줄일 수 있습니다.\n트랜잭션과 변경 감지는 Chapter 02에서 수정 기능을 만들면서 더 자세히 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-040",
        "kind": "heading",
        "content": "### Stream API로 작성한다면",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-041",
        "kind": "paragraph",
        "content": "현재는 Entity가 DTO로 변환되는 과정을 직접 확인하기 위해 `for`문을 사용했습니다. 같은 코드는 Stream API를 이용해 다음과 같이 작성할 수도 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-042",
        "kind": "code",
        "content": "[java]\nreturn studyRepository.findAll()\n        .stream()\n        .map(StudySummaryResponse::from)\n        .toList();",
        "type": "code"
      },
      {
        "id": "spring-chapter-01-block-043",
        "kind": "paragraph",
        "content": "처음부터 짧은 코드만 외우기보다 `findAll()`의 결과가 어떻게 DTO 목록으로 바뀌는지 이해한 뒤 필요한 방식으로 작성하면 됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-044",
        "kind": "heading",
        "content": "## StudyController 목록 조회",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-045",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.controller;\n\nimport com.ducami.studymate.domain.study.dto.StudySummaryResponse;\nimport com.ducami.studymate.domain.study.service.StudyService;\nimport java.util.List;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.web.bind.annotation.GetMapping;\nimport org.springframework.web.bind.annotation.RequestMapping;\nimport org.springframework.web.bind.annotation.RestController;\n\n@RestController\n@RequestMapping(\"/api/v1/studies\")\n@RequiredArgsConstructor\npublic class StudyController {\n\n    private final StudyService studyService;\n\n    @GetMapping\n    public ResponseEntity<List<StudySummaryResponse>>\n    findAll() {\n        List<StudySummaryResponse> responses =\n                studyService.findAll();\n\n        return ResponseEntity.ok(responses);\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-01-block-046",
        "kind": "paragraph",
        "content": "`@RestController`가 붙은 클래스는 Spring MVC가 HTTP 요청을 처리하는 Controller Bean으로 사용합니다. `@RequestMapping(\"/api/v1/studies\")`는 클래스의 공통 경로를 지정하고, 추가 경로가 없는 `@GetMapping`과 합쳐져 `GET /api/v1/studies` Endpoint가 됩니다.\n`ResponseEntity.ok(responses)`는 `200 OK` 상태 코드와 `responses`를 응답 Body에 담아 반환합니다. Spring MVC의 `HttpMessageConverter`와 Jackson이 DTO 목록을 JSON 배열로 직렬화합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-047",
        "kind": "heading",
        "content": "## 목록 조회",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-048",
        "kind": "paragraph",
        "content": "서버를 실행한 뒤 DB에 샘플 데이터를 넣고 다음 요청을 보내봅시다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-049",
        "kind": "code",
        "content": "[javascript]\nGET /api/v1/studies",
        "type": "code"
      },
      {
        "id": "spring-chapter-01-block-050",
        "kind": "paragraph",
        "content": "정상적으로 조회되면 다음과 같은 JSON 배열이 반환됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-051",
        "kind": "code",
        "content": "[json]\n[\n  {\n    \"id\": 1,\n    \"title\": \"Spring Boot 스터디\"\n  }\n]",
        "type": "code"
      },
      {
        "id": "spring-chapter-01-block-052",
        "kind": "paragraph",
        "content": "DB가 비어 있다면 오류가 아니라 빈 배열이 반환됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-053",
        "kind": "code",
        "content": "[json]\n[]",
        "type": "code"
      },
      {
        "id": "spring-chapter-01-block-054",
        "kind": "paragraph",
        "content": "목록 조회는 `GET /api/v1/studies` 요청으로 시작합니다. `DispatcherServlet`이 요청을 `StudyController.findAll()`에 연결하고, Controller는 `StudyService.findAll()`을 호출합니다. Service가 `StudyRepository.findAll()`로 데이터를 조회하면 Hibernate가 `SELECT`를 실행합니다. 조회된 Entity 목록은 `StudySummaryResponse` 목록으로 변환되고 JSON으로 직렬화되어 `200 OK`로 반환됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-055",
        "kind": "heading",
        "content": "## 상세 조회",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-056",
        "kind": "paragraph",
        "content": "이제 ID를 이용해 Study 한 개를 조회해봅시다.\nService에 다음 메서드를 추가합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-057",
        "kind": "code",
        "content": "[java]\npublic StudyResponse findById(Long id) {\n    Optional<StudyEntity> studyOptional =\n            studyRepository.findById(id);\n\n    if (studyOptional.isEmpty()) {\n        throw new IllegalArgumentException(\n                \"스터디가 존재하지 않습니다.\"\n        );\n    }\n\n    StudyEntity study = studyOptional.get();\n    return StudyResponse.from(study);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-01-block-058",
        "kind": "paragraph",
        "content": "Controller에는 상세 조회 Endpoint를 추가합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-059",
        "kind": "code",
        "content": "[java]\n@GetMapping(\"/{id}\")\npublic ResponseEntity<StudyResponse> findById(\n        @PathVariable Long id\n) {\n    StudyResponse response =\n            studyService.findById(id);\n\n    return ResponseEntity.ok(response);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-01-block-060",
        "kind": "paragraph",
        "content": "`GET /api/v1/studies/1` 요청을 보내면 Spring MVC가 URL의 `1`을 `Long`으로 변환해 `id` 매개변수에 전달합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-061",
        "kind": "heading",
        "content": "### Optional이 필요한 이유",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-062",
        "kind": "paragraph",
        "content": "`findById(id)`는 `StudyEntity`를 바로 반환하지 않고 `Optional<StudyEntity>`를 반환합니다. 전달받은 ID에 해당하는 Study가 DB에 없을 수도 있기 때문입니다.\n현재는 `isEmpty()`로 값이 없는지 먼저 확인하고, 값이 있다면 `get()`으로 Entity를 꺼냅니다. 존재 여부를 확인하지 않고 `get()`을 호출하면 값이 없을 때 별도의 예외가 발생합니다.\n이후에는 `orElseThrow()`를 이용해 더 짧게 작성할 수도 있지만, 지금은 조회 결과가 있을 때와 없을 때의 흐름을 직접 나누어 확인합니다.\n상세 조회는 `GET /api/v1/studies/1`처럼 URL에 ID를 포함합니다. `DispatcherServlet`이 요청을 Controller에 연결하면서 `{id}`를 변환하고, Repository는 `findById(1)`로 데이터를 조회합니다. Study가 존재하면 `StudyResponse`로 변환한 뒤 JSON으로 직렬화해 `200 OK`로 응답합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-063",
        "kind": "heading",
        "content": "## 현재 예외 처리의 한계",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-064",
        "kind": "paragraph",
        "content": "`IllegalArgumentException`을 발생시킨다고 자동으로 `404 Not Found`가 반환되는 것은 아닙니다. 현재는 Java 예외를 어떤 HTTP 상태 코드와 JSON으로 바꿀지 정하지 않았기 때문에 Spring의 기본 오류 응답이나 `500 Internal Server Error`가 반환될 수 있습니다.\n지금은 Study가 없을 수 있다는 상황을 코드로 구분하는 것까지만 확인합니다. Chapter 04에서는 `StudyNotFoundException`과 전역 예외 처리를 추가해 이 실패를 `404 Not Found` 응답으로 바꿉니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-065",
        "kind": "heading",
        "content": "## 다음 챕터",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-066",
        "kind": "paragraph",
        "content": "현재는 DB에 저장된 Study를 조회할 수 있습니다. 다음 챕터에서는 새로운 Study를 생성하고, 기존 Study를 수정하거나 삭제하는 기능을 추가합니다. 이 과정에서 `@RequestBody`, Validation, 트랜잭션과 JPA 변경 감지를 학습합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-01-block-067",
        "kind": "heading",
        "content": "## 공식 참고 문서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-01-block-068",
        "kind": "paragraph",
        "content": "- [Spring MVC Annotated Controllers](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller.html)\n- [Spring MVC Request Mapping](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html)\n- [Spring Data JPA](https://docs.spring.io/spring-data/jpa/reference/jpa.html)\n- [Spring Data JPA Transactionality](https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html)",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "f4b6e559a650828c8990810c3241cb1b",
    "sourceFile": "notion/chapter-01.md",
    "chapterLabel": "Chapter 01",
    "objective": "Controller, Service, Repository와 JPA를 거쳐 Study를 조회하는 API를 완성합니다.",
    "readingMinutes": 32,
    "order": 20,
    "parentId": "spring-course-overview",
    "practiceUnitIds": [
      "spring-practice-04"
    ],
    "readOnly": true,
    "kind": "course",
    "searchText": "chapter 01. 스터디 조회 api와 요청 흐름\ncontroller, service, repository와 jpa를 거쳐 study를 조회하는 api를 완성합니다.\n이번 챕터부터는 실제로 spring boot를 이용한 애플리케이션 개발을 시작합니다.\n처음부터 생성·수정·삭제까지 모두 만들지는 않습니다. 먼저 db에 저장된 스터디를 조회하면서 하나의 http 요청이 spring mvc, service, repository와 jpa를 거쳐 처리되는 흐름을 확인해 봅시다.\n## 이번 챕터에서 만들 기능\n기능\thttp 메서드\t경로\t정상 상태 코드\nstudy 목록 조회\t`get`\t`/api/v1/studies`\t`200 ok`\nstudy 상세 조회\t`get`\t`/api/v1/studies/{id}`\t`200 ok`\n## spring mvc에서 요청이 처리되는 흐름\n클라이언트가 controller의 메서드를 직접 실행하는 것은 아닙니다. 내장 tomcat이 http 요청을 받은 뒤 spring mvc의 중앙 진입점인 `dispatcherservlet`에 전달합니다. `dispatcherservlet`은 애플리케이션이 시작될 때 등록된 요청 정보를 바탕으로 http 메서드와 경로에 맞는 controller 메서드를 찾습니다.\n예를 들어 `get /api/v1/studies` 요청이 들어오면 `studycontroller.findall()`이 실행됩니다. controller는 `studyservice.findall()`을 호출하고, service는 `studyrepository.findall()`을 이용해 db에 저장된 데이터를 조회합니다. 실제 `select`는 jpa 구현체인 hibernate가 생성하고 실행합니다.\n조회 결과는 `studyentity` 목록으로 돌아옵니다. service가 이를 api 응답에 사용할 `studysummaryresponse` 목록으로 변환하고, spring mvc가 반환된 java 객체를 json으로 직렬화해 `200 ok`와 함께 클라이언트에게 전달합니다.\n## study 데이터 구조 설계\n무작정 java 클래스부터 만들지 말고 사용자가 어떤 데이터를 필요로 하는지 먼저 생각해 봅시다.\n사용자는 자신이 원하는 스터디를 만들고, 스터디의 이름과 내용을 작성합니다. 실제 서비스라면 모집 인원, 진행 기간과 작성자 같은 값도 필요할 수 있지만 현재는 요청 흐름을 이해하는 데 필요한 값만 사용합니다.\nid\ttitle\tcontent\n1\tspring boot 스터디\t매주 월요일 진행\n`id`는 각각의 스터디를 구분하는 고유 번호입니다. `title`은 스터디 이름이고, `content`는 스터디에 대한 설명입니다.\n## studyentity 작성\n위에서 생각한 테이블을 java 객체로 표현해봅시다.\n[java]\npackage com.ducami.studymate.domain.study.entity;\n\nimport jakarta.persistence.column;\nimport jakarta.persistence.entity;\nimport jakarta.persistence.generatedvalue;\nimport jakarta.persistence.generationtype;\nimport jakarta.persistence.id;\nimport jakarta.persistence.table;\nimport lombok.accesslevel;\nimport lombok.getter;\nimport lombok.noargsconstructor;\n\n@getter\n@entity\n@table(name = \"tb_studies\")\n@noargsconstructor(access = accesslevel.protected)\npublic class studyentity {\n\n    @id\n    @generatedvalue(strategy = generationtype.identity)\n    private long id;\n\n    @column(nullable = false)\n    private string title;\n\n    @column(columndefinition = \"text\")\n    private string content;\n}\n### entity는 일반 java 객체와 무엇이 다른가\nentity도 java 객체입니다. 다만 `@entity`가 붙은 객체는 jpa가 db 테이블과 연결하고 영속성 컨텍스트에서 관리합니다.\nentity 필드\tdb 컬럼\n`studyentity.id`\t`tb_studies.id`\n`studyentity.title`\t`tb_studies.title`\n`studyentity.content`\t`tb_studies.content`\n`@table`은 연결할 테이블 이름을 지정합니다. `@id`는 primary key로 사용할 필드를 표시하고, `@generatedvalue`는 새로운 데이터를 저장할 때 id를 생성하는 방식을 지정합니다.\n### 기본 생성자가 필요한 이유\njpa 구현체는 db에서 조회한 값으로 entity 객체를 만들어야 합니다. 이를 위해 entity에는 `public` 또는 `protected` 기본 생성자가 필요합니다.\n`@noargsconstructor(access = accesslevel.protected)`를 사용하면 lombok이 `protected studyentity() { }` 형태의 생성자를 만듭니다. jpa에는 객체를 생성할 통로를 제공하면서 외부 코드가 의미 없는 빈 entity를 쉽게 만들지 못하게 합니다.\n## studyrepository 작성\n이제 study 데이터에 접근할 repository를 작성해봅시다.\n[java]\npackage com.ducami.studymate.domain.study.repository;\n\nimport com.ducami.studymate.domain.study.entity.studyentity;\nimport org.springframework.data.jpa.repository.jparepository;\n\npublic interface studyrepository\n        extends jparepository<studyentity, long> {\n}\n### interface를 구현하지 않았는데 왜 작동하는 걸까요?\n`studyrepository`에는 `findall()`이나 `findbyid()`의 구현 코드가 없습니다. 여기에서 chapter 00에서 배운 interface와 구현체 개념이 실제 spring 코드에 적용됩니다.\n`studyrepository`는 개발자가 선언한 repository interface이고, `jparepository`는 spring data jpa가 제공하는 interface입니다. jpa 자체는 하나의 interface가 아니라 orm의 표준 명세와 api 묶음이며, 그 안에는 `entitymanager` 같은 interface가 존재합니다. studymate에서는 hibernate가 jpa api를 실제로 구현합니다.\n애플리케이션이 시작되면 spring data jpa가 `studyrepository`를 분석해 repository proxy 객체를 만들고 spring bean으로 등록합니다. `studyservice`에는 우리가 직접 작성한 구현 클래스가 아니라 spring data jpa가 만든 객체가 주입됩니다.\n따라서 다음과 같은 메서드를 직접 구현하지 않아도 사용할 수 있습니다.\n[java]\nstudyrepository.findall();\nstudyrepository.findbyid(id);\n`jparepository<studyentity, long>`에서 `studyentity`는 repository가 관리할 entity이고, `long`은 entity id의 타입입니다.\nrepository를 사용한다고 sql이 사라지는 것은 아닙니다. 개발자는 repository 메서드를 사용하고, spring data jpa와 hibernate가 뒤에서 jpa 호출과 sql 실행을 처리합니다.\n## response dto 작성\nentity를 그대로 반환하지 않고 api에 필요한 형태로 변환해봅시다.\n목록에서는 스터디의 전체 내용보다 id와 제목만 있으면 됩니다.\n[java]\n@getter\n@requiredargsconstructor(access = accesslevel.private)\npublic class studysummaryresponse {\n\n    private final long id;\n    private final string title;\n\n    public static studysummaryresponse from(\n            studyentity study\n    ) {\n        return new studysummaryresponse(\n                study.getid(),\n                study.gettitle()\n        );\n    }\n}\n상세 조회에서는 내용도 함께 반환합니다.\n[java]\n@getter\n@requiredargsconstructor(access = accesslevel.private)\npublic class studyresponse {\n\n    private final long id;\n    private final string title;\n    private final string content;\n\n    public static studyresponse from(\n            studyentity study\n    ) {\n        return new studyresponse(\n                study.getid(),\n                study.gettitle(),\n                study.getcontent()\n        );\n    }\n}\n### entity를 그대로 응답하지 않는 이유\nentity는 db 저장 구조와 jpa가 관리하는 상태를 표현합니다. response dto는 클라이언트에게 공개할 api 응답 형태를 표현합니다.\nentity에 내부 관리용 필드나 연관관계가 추가되었을 때 이를 그대로 반환하면 공개할 필요가 없는 값이 응답에 포함되거나 json 변환 과정이 복잡해질 수 있습니다. 목록 화면처럼 일부 값만 필요한 경우에도 entity 전체를 반환하면 불필요한 데이터가 전달됩니다.\ndto를 분리하면 db 구조가 변경되더라도 외부 api에 공개할 값을 별도로 관리할 수 있습니다.\n### `from()`의 역할\n`studysummaryresponse.from(study)`는 `studyentity`를 `studysummaryresponse`로 변환합니다. 변환 규칙을 dto 안에 모아두기 때문에 service에서 필드를 하나씩 조립하는 코드가 반복되지 않습니다.\n`from()`은 `static` 메서드이므로 `studysummaryresponse` 객체를 먼저 만들지 않고 클래스 이름으로 호출할 수 있습니다.\n## studyservice 목록 조회\n[java]\npackage com.ducami.studymate.domain.study.service;\n\nimport com.ducami.studymate.domain.study.dto.studysummaryresponse;\nimport com.ducami.studymate.domain.study.entity.studyentity;\nimport com.ducami.studymate.domain.study.repository.studyrepository;\nimport java.util.arraylist;\nimport java.util.list;\nimport lombok.requiredargsconstructor;\nimport org.springframework.stereotype.service;\nimport org.springframework.transaction.annotation.transactional;\n\n@service\n@requiredargsconstructor\n@transactional(readonly = true)\npublic class studyservice {\n\n    private final studyrepository studyrepository;\n\n    public list<studysummaryresponse> findall() {\n        list<studyentity> studies =\n                studyrepository.findall();\n        list<studysummaryresponse> responses =\n                new arraylist<>();\n\n        for (studyentity study : studies) {\n            studysummaryresponse response =\n                    studysummaryresponse.from(study);\n            responses.add(response);\n        }\n\n        return responses;\n    }\n}\nservice는 db에서 study 목록을 조회하고, entity 목록을 response dto 목록으로 변환한 뒤 controller에 반환합니다.\ncontroller에서 repository를 직접 호출할 수도 있지만 기능이 추가되면 검증, 권한 확인과 여러 db 작업이 http 요청 처리 코드에 섞일 수 있습니다. service를 분리하면 기능을 처리하는 순서를 한곳에서 관리할 수 있습니다.\n### `@transactional(readonly = true)`\n`@transactional(readonly = true)`는 이 service의 기본 작업이 조회라는 사실을 표현합니다. `readonly = true`가 java 코드의 변경을 무조건 막는 것은 아니며, db driver와 jpa 구현체에 읽기 전용 작업이라는 힌트를 전달합니다. hibernate는 상황에 따라 불필요한 변경 감지를 줄일 수 있습니다.\n트랜잭션과 변경 감지는 chapter 02에서 수정 기능을 만들면서 더 자세히 확인합니다.\n### stream api로 작성한다면\n현재는 entity가 dto로 변환되는 과정을 직접 확인하기 위해 `for`문을 사용했습니다. 같은 코드는 stream api를 이용해 다음과 같이 작성할 수도 있습니다.\n[java]\nreturn studyrepository.findall()\n        .stream()\n        .map(studysummaryresponse::from)\n        .tolist();\n처음부터 짧은 코드만 외우기보다 `findall()`의 결과가 어떻게 dto 목록으로 바뀌는지 이해한 뒤 필요한 방식으로 작성하면 됩니다.\n## studycontroller 목록 조회\n[java]\npackage com.ducami.studymate.domain.study.controller;\n\nimport com.ducami.studymate.domain.study.dto.studysummaryresponse;\nimport com.ducami.studymate.domain.study.service.studyservice;\nimport java.util.list;\nimport lombok.requiredargsconstructor;\nimport org.springframework.http.responseentity;\nimport org.springframework.web.bind.annotation.getmapping;\nimport org.springframework.web.bind.annotation.requestmapping;\nimport org.springframework.web.bind.annotation.restcontroller;\n\n@restcontroller\n@requestmapping(\"/api/v1/studies\")\n@requiredargsconstructor\npublic class studycontroller {\n\n    private final studyservice studyservice;\n\n    @getmapping\n    public responseentity<list<studysummaryresponse>>\n    findall() {\n        list<studysummaryresponse> responses =\n                studyservice.findall();\n\n        return responseentity.ok(responses);\n    }\n}\n`@restcontroller`가 붙은 클래스는 spring mvc가 http 요청을 처리하는 controller bean으로 사용합니다. `@requestmapping(\"/api/v1/studies\")`는 클래스의 공통 경로를 지정하고, 추가 경로가 없는 `@getmapping`과 합쳐져 `get /api/v1/studies` endpoint가 됩니다.\n`responseentity.ok(responses)`는 `200 ok` 상태 코드와 `responses`를 응답 body에 담아 반환합니다. spring mvc의 `httpmessageconverter`와 jackson이 dto 목록을 json 배열로 직렬화합니다.\n## 목록 조회\n서버를 실행한 뒤 db에 샘플 데이터를 넣고 다음 요청을 보내봅시다.\n[javascript]\nget /api/v1/studies\n정상적으로 조회되면 다음과 같은 json 배열이 반환됩니다.\n[json]\n[\n  {\n    \"id\": 1,\n    \"title\": \"spring boot 스터디\"\n  }\n]\ndb가 비어 있다면 오류가 아니라 빈 배열이 반환됩니다.\n[json]\n[]\n목록 조회는 `get /api/v1/studies` 요청으로 시작합니다. `dispatcherservlet`이 요청을 `studycontroller.findall()`에 연결하고, controller는 `studyservice.findall()`을 호출합니다. service가 `studyrepository.findall()`로 데이터를 조회하면 hibernate가 `select`를 실행합니다. 조회된 entity 목록은 `studysummaryresponse` 목록으로 변환되고 json으로 직렬화되어 `200 ok`로 반환됩니다.\n## 상세 조회\n이제 id를 이용해 study 한 개를 조회해봅시다.\nservice에 다음 메서드를 추가합니다.\n[java]\npublic studyresponse findbyid(long id) {\n    optional<studyentity> studyoptional =\n            studyrepository.findbyid(id);\n\n    if (studyoptional.isempty()) {\n        throw new illegalargumentexception(\n                \"스터디가 존재하지 않습니다.\"\n        );\n    }\n\n    studyentity study = studyoptional.get();\n    return studyresponse.from(study);\n}\ncontroller에는 상세 조회 endpoint를 추가합니다.\n[java]\n@getmapping(\"/{id}\")\npublic responseentity<studyresponse> findbyid(\n        @pathvariable long id\n) {\n    studyresponse response =\n            studyservice.findbyid(id);\n\n    return responseentity.ok(response);\n}\n`get /api/v1/studies/1` 요청을 보내면 spring mvc가 url의 `1`을 `long`으로 변환해 `id` 매개변수에 전달합니다.\n### optional이 필요한 이유\n`findbyid(id)`는 `studyentity`를 바로 반환하지 않고 `optional<studyentity>`를 반환합니다. 전달받은 id에 해당하는 study가 db에 없을 수도 있기 때문입니다.\n현재는 `isempty()`로 값이 없는지 먼저 확인하고, 값이 있다면 `get()`으로 entity를 꺼냅니다. 존재 여부를 확인하지 않고 `get()`을 호출하면 값이 없을 때 별도의 예외가 발생합니다.\n이후에는 `orelsethrow()`를 이용해 더 짧게 작성할 수도 있지만, 지금은 조회 결과가 있을 때와 없을 때의 흐름을 직접 나누어 확인합니다.\n상세 조회는 `get /api/v1/studies/1`처럼 url에 id를 포함합니다. `dispatcherservlet`이 요청을 controller에 연결하면서 `{id}`를 변환하고, repository는 `findbyid(1)`로 데이터를 조회합니다. study가 존재하면 `studyresponse`로 변환한 뒤 json으로 직렬화해 `200 ok`로 응답합니다.\n## 현재 예외 처리의 한계\n`illegalargumentexception`을 발생시킨다고 자동으로 `404 not found`가 반환되는 것은 아닙니다. 현재는 java 예외를 어떤 http 상태 코드와 json으로 바꿀지 정하지 않았기 때문에 spring의 기본 오류 응답이나 `500 internal server error`가 반환될 수 있습니다.\n지금은 study가 없을 수 있다는 상황을 코드로 구분하는 것까지만 확인합니다. chapter 04에서는 `studynotfoundexception`과 전역 예외 처리를 추가해 이 실패를 `404 not found` 응답으로 바꿉니다.\n## 다음 챕터\n현재는 db에 저장된 study를 조회할 수 있습니다. 다음 챕터에서는 새로운 study를 생성하고, 기존 study를 수정하거나 삭제하는 기능을 추가합니다. 이 과정에서 `@requestbody`, validation, 트랜잭션과 jpa 변경 감지를 학습합니다.\n## 공식 참고 문서\n- [spring mvc annotated controllers](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller.html)\n- [spring mvc request mapping](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html)\n- [spring data jpa](https://docs.spring.io/spring-data/jpa/reference/jpa.html)\n- [spring data jpa transactionality](https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html)"
  },
  {
    "id": "spring-chapter-02",
    "bookId": "spring",
    "title": "Chapter 02. 스터디 생성·수정·삭제",
    "blocks": [
      {
        "id": "spring-chapter-02-block-001",
        "kind": "paragraph",
        "content": "Chapter 01에서는 DB에 저장된 스터디를 조회하는 기능을 만들었습니다. 하지만 조회만 가능한 서비스에서는 새로운 스터디를 만들거나, 잘못 작성한 내용을 수정할 수 없습니다.\n이번 챕터에서는 기존 조회 코드 위에 생성, 수정, 삭제 기능을 하나씩 추가해봅시다. 이 과정에서 JSON으로 전달된 값이 어떻게 Java 객체가 되는지, 잘못된 요청을 어떻게 막는지, JPA가 변경된 Entity를 어떻게 DB에 반영하는지를 확인합니다.\n클라이언트가 JSON 요청을 보내면 Spring MVC가 이를 Request DTO로 변환합니다. Validation으로 요청값을 검사한 뒤 Service가 Entity를 생성하거나 변경하고, JPA가 필요한 `INSERT`, `UPDATE`, `DELETE`를 실행합니다.\n처음부터 CRUD 전체 코드를 복사하지 않습니다. 생성 API를 먼저 완성하고 실제로 데이터가 저장되는 것을 확인한 뒤 수정과 삭제를 이어서 작성합니다.\n> 완성 결과는 [`chapter/02-study-crud`](https://github.com/DUCAMI-10th/studymate-sample/tree/chapter/02-study-crud) 브랜치에서 확인할 수 있습니다. 모든 기능을 직접 만든 뒤 비교해봅시다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-002",
        "kind": "heading",
        "content": "## 이번 챕터에서 만들 기능",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-003",
        "kind": "table",
        "content": "기능\tHTTP 메서드\t경로\t정상 상태 코드\nStudy 생성\t`POST`\t`/api/v1/studies`\t`201 Created`\nStudy 수정\t`PUT`\t`/api/v1/studies/{id}`\t`204 No Content`\nStudy 삭제\t`DELETE`\t`/api/v1/studies/{id}`\t`204 No Content`",
        "type": "table"
      },
      {
        "id": "spring-chapter-02-block-004",
        "kind": "paragraph",
        "content": "Chapter 01의 `GET /api/v1/studies`, `GET /api/v1/studies/{id}` 조회 API도 그대로 유지됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-005",
        "kind": "heading",
        "content": "## 조회 요청과 상태 변경 요청의 차이",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-006",
        "kind": "paragraph",
        "content": "조회는 DB 상태를 바꾸지 않습니다.\n`GET` 요청은 일반적으로 `SELECT`를 실행한 뒤 조회 결과를 반환하며 DB 상태를 변경하지 않습니다.\n생성·수정·삭제는 DB 상태를 바꿉니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-007",
        "kind": "table",
        "content": "HTTP 메서드\t일반적인 DB 작업\n`POST`\t새로운 데이터를 `INSERT`합니다.\n`PUT`·`PATCH`\t대상을 조회한 뒤 값을 `UPDATE`합니다.\n`DELETE`\t대상을 `DELETE`합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-02-block-008",
        "kind": "paragraph",
        "content": "이번 Chapter에는 요청 Body, Request DTO, JSON 역직렬화, Validation, 쓰기 트랜잭션과 JPA 변경 감지 개념이 새로 등장합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-009",
        "kind": "heading",
        "content": "## 이번 챕터의 학습 순서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-010",
        "kind": "paragraph",
        "content": "1. 생성 API 계약을 작성합니다.\n2. `CreateStudyRequest`를 작성합니다.\n3. `StudyEntity`에 생성 경로를 추가합니다.\n4. `StudyService.save()`를 작성합니다.\n5. `StudyController.create()`를 작성합니다.\n6. 생성 API를 실행합니다.\n7. 잘못된 입력을 보내 현재 문제를 확인합니다.\n8. Validation을 추가합니다.\n9. `UpdateStudyRequest`와 `Entity.update()`를 작성합니다.\n10. 수정 Service와 Controller를 작성합니다.\n11. Dirty Checking을 확인합니다.\n12. 삭제 기능을 추가합니다.\n13. `PUT`과 `PATCH`의 의미를 비교합니다.\n14. 전체 CRUD를 실행합니다.\n한 번에 CRUD 전체를 복사하지 않습니다. 생성 기능이 정상 동작한 뒤 수정으로, 수정이 동작한 뒤 삭제로 넘어갑니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-011",
        "kind": "heading",
        "content": "## 스터디 생성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-012",
        "kind": "heading",
        "content": "## 생성 요청 계약부터 작성하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-013",
        "kind": "paragraph",
        "content": "요청:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-014",
        "kind": "code",
        "content": "[javascript]\nPOST /api/v1/studies\nContent-Type: application/json",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-015",
        "kind": "code",
        "content": "[json]\n{\n  \"title\": \"Spring Boot 스터디\",\n  \"content\": \"매주 월요일에 진행합니다.\"\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-016",
        "kind": "paragraph",
        "content": "요청 JSON은 `CreateStudyRequest`로 변환됩니다. Service가 이를 바탕으로 `StudyEntity`를 만들고 Repository에 저장하면 DB에 `INSERT`가 실행되며, Controller는 `201 Created`를 반환합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-017",
        "kind": "heading",
        "content": "## Spring MVC가 `@RequestBody`를 처리하는 과정",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-018",
        "kind": "paragraph",
        "content": "Controller 메서드는 다음 형태입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-019",
        "kind": "code",
        "content": "[java]\n@PostMapping\npublic ResponseEntity<Void> create(\n        @RequestBody CreateStudyRequest request\n) {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-020",
        "kind": "paragraph",
        "content": "`@RequestBody`가 붙은 요청은 다음 순서로 처리됩니다.\n1. `DispatcherServlet`이 POST 요청을 받습니다.\n2. 요청 매핑 정보로 `StudyController.create()`를 선택합니다.\n3. 메서드 매개변수의 `@RequestBody`를 확인합니다.\n4. `HttpMessageConverter`가 `Content-Type`을 확인합니다.\n5. Jackson이 JSON을 `CreateStudyRequest`로 역직렬화합니다.\n6. 완성된 객체가 Controller 매개변수로 전달됩니다.\n7. Controller 메서드가 실행됩니다.\n`@RequestBody`가 JSON을 직접 파싱하는 것은 아닙니다. Spring MVC가 애너테이션을 보고 적절한 `HttpMessageConverter`를 선택하고, 일반적인 Spring Boot JSON 구성에서는 Jackson이 실제 변환을 수행합니다.\nJSON을 Java 객체로 바꾸는 과정을 **역직렬화**라고 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-021",
        "kind": "heading",
        "content": "## CreateStudyRequest 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-022",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.study.dto.request;\n\nimport lombok.Getter;\nimport lombok.NoArgsConstructor;\n\n@Getter\n@NoArgsConstructor\npublic class CreateStudyRequest {\n\n    private String title;\n    private String content;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-023",
        "kind": "heading",
        "content": "### Request DTO의 책임",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-024",
        "kind": "paragraph",
        "content": "Request DTO는 클라이언트가 어떤 입력을 보내야 하는지 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-025",
        "kind": "table",
        "content": "객체\t책임\n`CreateStudyRequest`\tStudy 생성 API가 받을 입력 계약을 표현합니다.\n`StudyEntity`\tDB에 저장되는 상태와 JPA 매핑을 표현합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-02-block-026",
        "kind": "paragraph",
        "content": "둘을 분리하면 API에 `tagNames` 배열이 추가될 때는 Request DTO를 변경하고, DB에서 이를 별도 Tag 테이블로 저장할 때는 Entity 관계를 변경하는 식으로 두 구조를 독립적으로 다루기 쉬워집니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-027",
        "kind": "heading",
        "content": "### 기본 생성자에 대해 정확히 이해하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-028",
        "kind": "paragraph",
        "content": "현재 샘플은 class 기반 DTO에 기본 생성자를 제공합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-029",
        "kind": "code",
        "content": "[java]\n@NoArgsConstructor",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-030",
        "kind": "paragraph",
        "content": "Jackson은 설정과 DTO 형태에 따라 기본 생성자, 명시적 생성자, record 등 여러 방식으로 객체를 만들 수 있습니다. 이번 단계에서는 객체 생성 경로가 눈에 보이도록 기본 생성자를 둡니다. Chapter 06에서는 Java `record` DTO와 비교합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-031",
        "kind": "heading",
        "content": "## StudyEntity에 생성 경로 추가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-032",
        "kind": "code",
        "content": "[java]\npublic StudyEntity(CreateStudyRequest request) {\n    this.title = request.getTitle();\n    this.content = request.getContent();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-033",
        "kind": "paragraph",
        "content": "Service에서는 다음처럼 새 객체를 만듭니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-034",
        "kind": "code",
        "content": "[java]\nStudyEntity entity = new StudyEntity(request);",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-035",
        "kind": "paragraph",
        "content": "이 시점의 Entity는 Java 메모리에만 존재하며 아직 DB에 저장되지 않았습니다.\n`new StudyEntity(request)`를 호출한 직후에는 Java 메모리에 객체만 생성되어 `id`가 `null`입니다. `studyRepository.save(entity)`가 실행되면 DB에 `INSERT`되고 생성된 ID가 Entity에 반영됩니다.\n현재 입문 샘플에서는 변환 흐름을 직접 보기 위해 Entity 생성자가 Request DTO를 받습니다. 이후 계층 결합을 줄이고 싶다면 다음처럼 필요한 값만 받을 수도 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-036",
        "kind": "code",
        "content": "[java]\nnew StudyEntity(\n        request.getTitle(),\n        request.getContent()\n);",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-037",
        "kind": "paragraph",
        "content": "지금은 어느 방식이 절대적인 정답인지보다 **요청 데이터가 Entity 상태로 이동하는 경로**를 이해하는 것이 우선입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-038",
        "kind": "heading",
        "content": "## StudyService에 생성 메서드 추가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-039",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic Long save(CreateStudyRequest request) {\n    StudyEntity entity = new StudyEntity(request);\n    StudyEntity savedEntity = studyRepository.save(entity);\n    return savedEntity.getId();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-040",
        "kind": "heading",
        "content": "### `save()`가 새 Entity에서 수행하는 일",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-041",
        "kind": "paragraph",
        "content": "새로운 Entity를 `save()`에 전달하면 JPA가 이를 영속성 컨텍스트에서 관리하고 DB에 `INSERT`합니다. DB가 생성한 ID는 저장된 Entity에 다시 반영됩니다.\n`GenerationType.IDENTITY`에서는 INSERT가 실행되어야 DB가 ID를 생성할 수 있으므로 저장 후 ID를 확인할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-042",
        "kind": "heading",
        "content": "### 영속성 컨텍스트",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-043",
        "kind": "paragraph",
        "content": "영속성 컨텍스트는 JPA가 Entity를 관리하는 논리적인 공간입니다. Entity 상태를 추적하고 변경된 값을 감지하며, SQL 실행 시점을 조정하고 같은 Entity의 동일성을 관리합니다.\n세부 상태 전이와 1차 캐시는 뒤에서 더 깊게 학습합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-044",
        "kind": "heading",
        "content": "## Controller에 생성 Endpoint 연결",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-045",
        "kind": "code",
        "content": "[java]\n@PostMapping\npublic ResponseEntity<Void> create(\n        @RequestBody CreateStudyRequest request\n) {\n    studyService.save(request);\n    return ResponseEntity\n            .status(HttpStatus.CREATED)\n            .build();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-046",
        "kind": "paragraph",
        "content": "새 리소스가 만들어졌으므로 `201 Created`를 반환합니다.\n`ResponseEntity<Void>`는 응답 Body가 없다는 뜻이고, `201 Created`는 새 리소스 생성에 성공했다는 뜻입니다.\nService는 ID를 반환하지만 현재 Controller는 사용하지 않습니다. 이는 이후 공통 응답 Chapter에서 생성 ID를 응답 데이터에 넣기 위한 리팩터링 소재입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-047",
        "kind": "heading",
        "content": "## 생성 API 먼저 실행하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-048",
        "kind": "paragraph",
        "content": "다음 순서로 확인합니다.\n1. 서버 실행\n2. 생성 요청 전송\n3. Controller의 request 값 확인\n4. Service에서 Entity 생성 직후 `id == null` 확인\n5. `save()` 이후 ID 확인\n6. DB에서 INSERT 결과 확인\n7. 목록 조회로 새 Study 확인",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-049",
        "kind": "code",
        "content": "[javascript]\nPOST /api/v1/studies\nContent-Type: application/json",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-050",
        "kind": "code",
        "content": "[json]\n{\n  \"title\": \"Spring Boot 스터디\",\n  \"content\": \"매주 월요일에 진행합니다.\"\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-051",
        "kind": "heading",
        "content": "## 잘못된 요청 막기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-052",
        "kind": "heading",
        "content": "## 검증 없이 생기는 문제",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-053",
        "kind": "paragraph",
        "content": "다음 요청을 보내 봅니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-054",
        "kind": "code",
        "content": "[json]\n{\n  \"title\": \"   \",\n  \"content\": \"제목이 공백입니다.\"\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-055",
        "kind": "paragraph",
        "content": "현재 코드는 요청 형식이 JSON이라는 사실만 확인할 뿐, 제목이 의미 있는 값인지 검사하지 않습니다. DB의 `nullable = false`는 `null`을 제한하지만 빈 문자열이나 공백 문자열까지 막지 못합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-056",
        "kind": "table",
        "content": "검증 위치\t역할\nDB 제약\t저장 구조의 최소 무결성을 보장합니다.\nAPI Validation\t사용자가 보낸 값이 API 규칙에 맞는지 검사합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-02-block-057",
        "kind": "paragraph",
        "content": "두 검증은 목적이 다르며 함께 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-058",
        "kind": "heading",
        "content": "## Bean Validation 규칙 추가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-059",
        "kind": "code",
        "content": "[java]\n@Getter\n@NoArgsConstructor\npublic class CreateStudyRequest {\n\n    @NotBlank(message = \"제목은 필수입니다.\")\n    private String title;\n\n    private String content;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-060",
        "kind": "paragraph",
        "content": "`@NotBlank`는 다음 값을 허용하지 않습니다.\n- `null`\n- `\"\"`\n- `\"   \"`\nDTO에 제약 애너테이션만 붙여서는 Controller 요청 검증이 자동으로 시작되지 않습니다. Controller 매개변수에 `@Valid`를 추가합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-061",
        "kind": "code",
        "content": "[java]\npublic ResponseEntity<Void> create(\n        @RequestBody @Valid CreateStudyRequest request\n) {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-062",
        "kind": "heading",
        "content": "## Validation 실행 흐름",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-063",
        "kind": "paragraph",
        "content": "Validation은 JSON 역직렬화로 `CreateStudyRequest`가 만들어진 뒤 실행됩니다. 검증에 성공하면 Controller 메서드가 호출되고, 실패하면 `MethodArgumentNotValidException`이 발생해 Service까지 도달하지 않습니다.\n검증 실패는 Controller 메서드 본문 실행 전에 발생하므로 Service는 호출되지 않습니다.\n현재는 전역 예외 처리기가 없으므로 Spring의 기본 오류 응답을 확인합니다. Chapter 04에서 이 예외를 일관된 `ErrorResponse`로 바꿉니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-064",
        "kind": "heading",
        "content": "### 직접 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-065",
        "kind": "paragraph",
        "content": "Service `save()`에 중단점을 걸고 빈 제목 요청을 보냅니다.\n- **예상 결과**\n- Service 중단점에 도달하지 않음\n- `400 Bad Request`",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-066",
        "kind": "heading",
        "content": "## 스터디 수정",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-067",
        "kind": "heading",
        "content": "## UpdateStudyRequest 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-068",
        "kind": "code",
        "content": "[java]\n@Getter\n@NoArgsConstructor\npublic class UpdateStudyRequest {\n\n    private String title;\n    private String content;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-069",
        "kind": "paragraph",
        "content": "현재 샘플은 `null`인 필드는 변경하지 않는 부분 수정 방식입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-070",
        "kind": "code",
        "content": "[json]\n{\n  \"title\": \"Spring 심화 스터디\"\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-071",
        "kind": "paragraph",
        "content": "`content`가 빠져 있으면 기존 값을 유지합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-072",
        "kind": "heading",
        "content": "## Entity가 자신의 상태를 변경하게 하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-073",
        "kind": "code",
        "content": "[java]\npublic void update(UpdateStudyRequest request) {\n    if (request.getTitle() != null) {\n        this.title = request.getTitle();\n    }\n\n    if (request.getContent() != null) {\n        this.content = request.getContent();\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-074",
        "kind": "paragraph",
        "content": "Service에서 필드마다 Setter를 호출하지 않고 Entity가 변경 동작을 제공합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-075",
        "kind": "code",
        "content": "[plain text]\nstudy.setTitle(...)\nstudy.setContent(...)\n→ 단순 필드 조작\n\nstudy.update(request)\n→ Study 수정이라는 의도가 드러남",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-076",
        "kind": "paragraph",
        "content": "나중에 제목 길이, 상태별 수정 제한 같은 규칙이 생기면 Entity 메서드 안에서 일관되게 적용할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-077",
        "kind": "heading",
        "content": "## Service 수정 메서드",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-078",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic void update(\n        Long id,\n        UpdateStudyRequest request\n) {\n    Optional<StudyEntity> studyOptional =\n            studyRepository.findById(id);\n\n    if (studyOptional.isEmpty()) {\n        throw new IllegalArgumentException(\n                \"스터디가 존재하지 않습니다.\"\n        );\n    }\n\n    StudyEntity study = studyOptional.get();\n    study.update(request);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-079",
        "kind": "paragraph",
        "content": "여기에는 `studyRepository.save(study)`가 없습니다. 그런데 트랜잭션이 끝나면 UPDATE가 실행될 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-080",
        "kind": "heading",
        "content": "## JPA 변경 감지, Dirty Checking",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-081",
        "kind": "paragraph",
        "content": "트랜잭션 안에서 조회한 Entity는 영속성 컨텍스트가 관리합니다. Entity 필드가 변경되면 JPA는 트랜잭션이 끝나는 시점에 초기 상태와 현재 상태를 비교합니다.\n1. findById()로 Study 조회\n2. 영속성 컨텍스트가 Study 상태 관리\n3. study.update()로 필드 변경\n4. 트랜잭션 종료 직전 flush\n5. 이전 상태와 현재 상태 비교\n6. 변경된 컬럼에 대한 UPDATE 실행\n7. commit\n이 동작을 변경 감지 또는 Dirty Checking이라고 합니다.\n1. 관리 중인 Entity\n2. 트랜잭션 안에서 상태 변경\n3. 별도 save() 없이 UPDATE 가능\n모든 Java 객체 변경이 자동 저장되는 것은 아닙니다. JPA가 관리하는 영속 Entity여야 하고, 변경을 DB에 반영할 트랜잭션 경계가 필요합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-082",
        "kind": "heading",
        "content": "## `@Transactional`의 동작 원리 입문",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-083",
        "kind": "paragraph",
        "content": "Spring은 일반적으로 `@Transactional`이 붙은 Bean 메서드 호출 앞뒤에 트랜잭션 처리를 추가하는 프록시를 사용합니다.\n1. Controller가 StudyService Proxy 호출\n2. 트랜잭션 시작\n3. 실제 update() 실행\n4. 정상 종료: flush와 commit\n5. 예외 발생: rollback\n메서드 코드에는 트랜잭션 시작·커밋 코드가 보이지 않지만 Spring이 공통 처리로 감쌉니다.\n입문 단계에서는 다음 제한도 알아둡니다.\n1. 같은 클래스 내부에서 this.update()처럼 직접 호출\n2. 프록시를 거치지 않을 수 있음\n3. 기대한 트랜잭션 적용이 되지 않을 수 있음\n프록시 세부 구현은 나중에 학습하지만, 애너테이션이 단순 주석이 아니라 Spring이 메서드 호출을 감싸는 설정이라는 점은 이해해야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-084",
        "kind": "heading",
        "content": "## Controller 수정 Endpoint",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-085",
        "kind": "code",
        "content": "[java]\n@PutMapping(\"/{id}\")\npublic ResponseEntity<Void> update(\n        @PathVariable Long id,\n        @RequestBody UpdateStudyRequest request\n) {\n    studyService.update(id, request);\n    return ResponseEntity.noContent().build();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-086",
        "kind": "paragraph",
        "content": "수정 후 반환할 Body가 없으므로 `204 No Content`를 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-087",
        "kind": "heading",
        "content": "## PUT과 PATCH를 비교하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-088",
        "kind": "paragraph",
        "content": "HTTP 의미상 보통 다음처럼 구분합니다.\n- **PUT**\n- 대상 리소스의 전체 표현을 전달해 교체\n- **PATCH**\n- 일부 변경 사항만 전달\n현재 Entity 코드는 `null`이 아닌 값만 변경하므로 동작은 부분 수정에 가깝습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-089",
        "kind": "code",
        "content": "[java]\nif (request.getTitle() != null) { ... }",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-090",
        "kind": "paragraph",
        "content": "따라서 두 방향 중 하나를 선택할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-091",
        "kind": "heading",
        "content": "### PUT을 유지하는 경우",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-092",
        "kind": "paragraph",
        "content": "`title`, `content`를 모두 필수로 받고 전체 상태를 교체합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-093",
        "kind": "heading",
        "content": "### 부분 수정을 유지하는 경우",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-094",
        "kind": "paragraph",
        "content": "Controller를 `@PatchMapping`으로 변경합니다.\n샘플 브랜치는 기존 `PUT` 구조를 유지하지만, 학습자는 이 차이를 인지하고 API 계약과 실제 동작을 일치시키는 리팩터링을 수행할 수 있어야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-095",
        "kind": "heading",
        "content": "## 스터디 삭제",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-096",
        "kind": "heading",
        "content": "## Service 삭제 메서드",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-097",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic void delete(Long id) {\n    studyRepository.deleteById(id);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-098",
        "kind": "paragraph",
        "content": "Controller:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-099",
        "kind": "code",
        "content": "[java]\n@DeleteMapping(\"/{id}\")\npublic ResponseEntity<Void> delete(\n        @PathVariable Long id\n) {\n    studyService.delete(id);\n    return ResponseEntity.noContent().build();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-100",
        "kind": "paragraph",
        "content": "삭제는 성공했지만 반환할 데이터가 없으므로 `204 No Content`를 반환합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-101",
        "kind": "heading",
        "content": "## 삭제 대상 존재 여부 문제",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-102",
        "kind": "paragraph",
        "content": "현재 코드는 삭제 전에 Study 존재 여부를 명시적으로 확인하지 않습니다.\n- **`deleteById(id)`**\n- 해당 ID가 없을 때 어떤 응답을 줘야 하는가?\nAPI 정책상 존재하지 않는 리소스 삭제를 성공으로 볼 수도 있고 `404`로 볼 수도 있습니다. Study 상세·수정과 같은 정책으로 `404`를 주고 싶다면 먼저 조회한 뒤 삭제합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-103",
        "kind": "code",
        "content": "[java]\nStudyEntity study = findStudyOrThrow(id);\nstudyRepository.delete(study);",
        "type": "code"
      },
      {
        "id": "spring-chapter-02-block-104",
        "kind": "paragraph",
        "content": "도메인 예외와 공통 404 응답은 Chapter 04에서 정리합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-105",
        "kind": "heading",
        "content": "## 전체 쓰기 흐름 정리",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-106",
        "kind": "heading",
        "content": "### 생성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-107",
        "kind": "paragraph",
        "content": "1. POST JSON\n2. @RequestBody 역직렬화\n3. @Valid 검사\n4. `StudyService.save()`\n5. 새 StudyEntity\n6. `JpaRepository.save()`\n7. INSERT\n8. `201 Created`",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-108",
        "kind": "heading",
        "content": "### 수정",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-109",
        "kind": "paragraph",
        "content": "1. `PUT/PATCH JSON`\n2. `UpdateStudyRequest`\n3. Study 조회\n4. `Entity.update()`\n5. Dirty Checking\n6. UPDATE\n7. `204 No Content`",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-110",
        "kind": "heading",
        "content": "### 삭제",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-111",
        "kind": "paragraph",
        "content": "1. `DELETE /studies/{id}`\n2. `Service`\n3. Repository 삭제\n4. DELETE\n5. `204 No Content`",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-112",
        "kind": "heading",
        "content": "## 직접 확인하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-113",
        "kind": "heading",
        "content": "### `@RequestBody` 제거",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-114",
        "kind": "paragraph",
        "content": "JSON 요청을 보내고 DTO 값과 요청 처리 결과를 확인합니다.\n- `@RequestBody`를 제거하면 Spring MVC가 Body를 DTO로 변환하라는 정보를 잃습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-115",
        "kind": "heading",
        "content": "### `@Valid` 제거",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-116",
        "kind": "paragraph",
        "content": "공백 제목 요청이 Service와 DB까지 도달하는지 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-117",
        "kind": "heading",
        "content": "### `@Transactional` 제거",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-118",
        "kind": "paragraph",
        "content": "수정 메서드에서 `save()` 없이 Entity만 변경한 뒤 UPDATE 실행 여부를 확인합니다.\n- **예상 가능한 결과**\n- Repository 조회 트랜잭션이 끝난 뒤 Entity가 관리 범위를 벗어남\n- Service 메서드 종료 시 변경 감지가 일어나지 않음\n환경과 호출 구조에 따라 로그를 직접 확인하며 왜 Service 레벨 작업 경계가 필요한지 분석합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-119",
        "kind": "heading",
        "content": "### 예외와 Rollback",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-120",
        "kind": "paragraph",
        "content": "트랜잭션 메서드 안에서 Entity를 변경한 뒤 RuntimeException을 발생시키고 DB 반영 여부를 확인합니다.\n- **정상 종료**\n- commit\n- **예외 발생**\n- rollback",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-121",
        "kind": "heading",
        "content": "### PUT 부분 요청",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-122",
        "kind": "paragraph",
        "content": "`title`만 보낸 뒤 결과를 확인하고 현재 API가 전체 수정인지 부분 수정인지 설명합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-123",
        "kind": "heading",
        "content": "## 학습 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-124",
        "kind": "paragraph",
        "content": "- JSON이 Request DTO가 되는 Spring MVC 흐름을 설명할 수 있습니다.\n- DTO Validation이 Controller 메서드 호출 전에 일어나는 이유를 설명할 수 있습니다.\n- 새 Entity 저장과 ID 생성 흐름을 설명할 수 있습니다.\n- 영속성 컨텍스트와 변경 감지를 입문 수준에서 설명할 수 있습니다.\n- `@Transactional`이 작업 경계를 만든다는 사실을 설명할 수 있습니다.\n- PUT과 PATCH의 의미를 현재 코드와 비교할 수 있습니다.\n- 201과 204 상태 코드를 선택한 이유를 설명할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-125",
        "kind": "heading",
        "content": "## 다음 챕터",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-126",
        "kind": "paragraph",
        "content": "Chapter 03에서는 Study 하나에 Todo 여러 개를 연결합니다. 단일 테이블 CRUD에서 벗어나 Primary Key와 Foreign Key, 1:N 관계, `@ManyToOne`, `@OneToMany`, 연관관계의 주인과 Query Method를 학습합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-02-block-127",
        "kind": "heading",
        "content": "## 공식 참고 문서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-02-block-128",
        "kind": "paragraph",
        "content": "- [Spring MVC Request Body](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html)\n- [Spring MVC Validation](https://docs.spring.io/spring-framework/reference/core/validation/beanvalidation.html)\n- [Spring Transaction Annotation](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html)\n- [Spring Data JPA Transactionality](https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html)\n- [Jakarta Persistence Entity Operations](https://jakarta.ee/specifications/persistence/4.0/jakarta-persistence-spec-4.0)",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "3a26e559a65081929b36e14020bfd09d",
    "sourceFile": "notion/chapter-02.md",
    "chapterLabel": "Chapter 02",
    "objective": "Study 생성, 수정, 삭제와 입력 검증을 단계별로 구현합니다.",
    "readingMinutes": 38,
    "order": 30,
    "parentId": "spring-course-overview",
    "practiceUnitIds": [
      "spring-practice-05",
      "spring-practice-06",
      "spring-practice-07"
    ],
    "readOnly": true,
    "kind": "course",
    "searchText": "chapter 02. 스터디 생성·수정·삭제\nstudy 생성, 수정, 삭제와 입력 검증을 단계별로 구현합니다.\nchapter 01에서는 db에 저장된 스터디를 조회하는 기능을 만들었습니다. 하지만 조회만 가능한 서비스에서는 새로운 스터디를 만들거나, 잘못 작성한 내용을 수정할 수 없습니다.\n이번 챕터에서는 기존 조회 코드 위에 생성, 수정, 삭제 기능을 하나씩 추가해봅시다. 이 과정에서 json으로 전달된 값이 어떻게 java 객체가 되는지, 잘못된 요청을 어떻게 막는지, jpa가 변경된 entity를 어떻게 db에 반영하는지를 확인합니다.\n클라이언트가 json 요청을 보내면 spring mvc가 이를 request dto로 변환합니다. validation으로 요청값을 검사한 뒤 service가 entity를 생성하거나 변경하고, jpa가 필요한 `insert`, `update`, `delete`를 실행합니다.\n처음부터 crud 전체 코드를 복사하지 않습니다. 생성 api를 먼저 완성하고 실제로 데이터가 저장되는 것을 확인한 뒤 수정과 삭제를 이어서 작성합니다.\n> 완성 결과는 [`chapter/02-study-crud`](https://github.com/ducami-10th/studymate-sample/tree/chapter/02-study-crud) 브랜치에서 확인할 수 있습니다. 모든 기능을 직접 만든 뒤 비교해봅시다.\n## 이번 챕터에서 만들 기능\n기능\thttp 메서드\t경로\t정상 상태 코드\nstudy 생성\t`post`\t`/api/v1/studies`\t`201 created`\nstudy 수정\t`put`\t`/api/v1/studies/{id}`\t`204 no content`\nstudy 삭제\t`delete`\t`/api/v1/studies/{id}`\t`204 no content`\nchapter 01의 `get /api/v1/studies`, `get /api/v1/studies/{id}` 조회 api도 그대로 유지됩니다.\n## 조회 요청과 상태 변경 요청의 차이\n조회는 db 상태를 바꾸지 않습니다.\n`get` 요청은 일반적으로 `select`를 실행한 뒤 조회 결과를 반환하며 db 상태를 변경하지 않습니다.\n생성·수정·삭제는 db 상태를 바꿉니다.\nhttp 메서드\t일반적인 db 작업\n`post`\t새로운 데이터를 `insert`합니다.\n`put`·`patch`\t대상을 조회한 뒤 값을 `update`합니다.\n`delete`\t대상을 `delete`합니다.\n이번 chapter에는 요청 body, request dto, json 역직렬화, validation, 쓰기 트랜잭션과 jpa 변경 감지 개념이 새로 등장합니다.\n## 이번 챕터의 학습 순서\n1. 생성 api 계약을 작성합니다.\n2. `createstudyrequest`를 작성합니다.\n3. `studyentity`에 생성 경로를 추가합니다.\n4. `studyservice.save()`를 작성합니다.\n5. `studycontroller.create()`를 작성합니다.\n6. 생성 api를 실행합니다.\n7. 잘못된 입력을 보내 현재 문제를 확인합니다.\n8. validation을 추가합니다.\n9. `updatestudyrequest`와 `entity.update()`를 작성합니다.\n10. 수정 service와 controller를 작성합니다.\n11. dirty checking을 확인합니다.\n12. 삭제 기능을 추가합니다.\n13. `put`과 `patch`의 의미를 비교합니다.\n14. 전체 crud를 실행합니다.\n한 번에 crud 전체를 복사하지 않습니다. 생성 기능이 정상 동작한 뒤 수정으로, 수정이 동작한 뒤 삭제로 넘어갑니다.\n## 스터디 생성\n## 생성 요청 계약부터 작성하기\n요청:\n[javascript]\npost /api/v1/studies\ncontent-type: application/json\n[json]\n{\n  \"title\": \"spring boot 스터디\",\n  \"content\": \"매주 월요일에 진행합니다.\"\n}\n요청 json은 `createstudyrequest`로 변환됩니다. service가 이를 바탕으로 `studyentity`를 만들고 repository에 저장하면 db에 `insert`가 실행되며, controller는 `201 created`를 반환합니다.\n## spring mvc가 `@requestbody`를 처리하는 과정\ncontroller 메서드는 다음 형태입니다.\n[java]\n@postmapping\npublic responseentity<void> create(\n        @requestbody createstudyrequest request\n) {\n}\n`@requestbody`가 붙은 요청은 다음 순서로 처리됩니다.\n1. `dispatcherservlet`이 post 요청을 받습니다.\n2. 요청 매핑 정보로 `studycontroller.create()`를 선택합니다.\n3. 메서드 매개변수의 `@requestbody`를 확인합니다.\n4. `httpmessageconverter`가 `content-type`을 확인합니다.\n5. jackson이 json을 `createstudyrequest`로 역직렬화합니다.\n6. 완성된 객체가 controller 매개변수로 전달됩니다.\n7. controller 메서드가 실행됩니다.\n`@requestbody`가 json을 직접 파싱하는 것은 아닙니다. spring mvc가 애너테이션을 보고 적절한 `httpmessageconverter`를 선택하고, 일반적인 spring boot json 구성에서는 jackson이 실제 변환을 수행합니다.\njson을 java 객체로 바꾸는 과정을 **역직렬화**라고 합니다.\n## createstudyrequest 작성\n[java]\npackage com.ducami.studymate.domain.study.dto.request;\n\nimport lombok.getter;\nimport lombok.noargsconstructor;\n\n@getter\n@noargsconstructor\npublic class createstudyrequest {\n\n    private string title;\n    private string content;\n}\n### request dto의 책임\nrequest dto는 클라이언트가 어떤 입력을 보내야 하는지 표현합니다.\n객체\t책임\n`createstudyrequest`\tstudy 생성 api가 받을 입력 계약을 표현합니다.\n`studyentity`\tdb에 저장되는 상태와 jpa 매핑을 표현합니다.\n둘을 분리하면 api에 `tagnames` 배열이 추가될 때는 request dto를 변경하고, db에서 이를 별도 tag 테이블로 저장할 때는 entity 관계를 변경하는 식으로 두 구조를 독립적으로 다루기 쉬워집니다.\n### 기본 생성자에 대해 정확히 이해하기\n현재 샘플은 class 기반 dto에 기본 생성자를 제공합니다.\n[java]\n@noargsconstructor\njackson은 설정과 dto 형태에 따라 기본 생성자, 명시적 생성자, record 등 여러 방식으로 객체를 만들 수 있습니다. 이번 단계에서는 객체 생성 경로가 눈에 보이도록 기본 생성자를 둡니다. chapter 06에서는 java `record` dto와 비교합니다.\n## studyentity에 생성 경로 추가\n[java]\npublic studyentity(createstudyrequest request) {\n    this.title = request.gettitle();\n    this.content = request.getcontent();\n}\nservice에서는 다음처럼 새 객체를 만듭니다.\n[java]\nstudyentity entity = new studyentity(request);\n이 시점의 entity는 java 메모리에만 존재하며 아직 db에 저장되지 않았습니다.\n`new studyentity(request)`를 호출한 직후에는 java 메모리에 객체만 생성되어 `id`가 `null`입니다. `studyrepository.save(entity)`가 실행되면 db에 `insert`되고 생성된 id가 entity에 반영됩니다.\n현재 입문 샘플에서는 변환 흐름을 직접 보기 위해 entity 생성자가 request dto를 받습니다. 이후 계층 결합을 줄이고 싶다면 다음처럼 필요한 값만 받을 수도 있습니다.\n[java]\nnew studyentity(\n        request.gettitle(),\n        request.getcontent()\n);\n지금은 어느 방식이 절대적인 정답인지보다 **요청 데이터가 entity 상태로 이동하는 경로**를 이해하는 것이 우선입니다.\n## studyservice에 생성 메서드 추가\n[java]\n@transactional\npublic long save(createstudyrequest request) {\n    studyentity entity = new studyentity(request);\n    studyentity savedentity = studyrepository.save(entity);\n    return savedentity.getid();\n}\n### `save()`가 새 entity에서 수행하는 일\n새로운 entity를 `save()`에 전달하면 jpa가 이를 영속성 컨텍스트에서 관리하고 db에 `insert`합니다. db가 생성한 id는 저장된 entity에 다시 반영됩니다.\n`generationtype.identity`에서는 insert가 실행되어야 db가 id를 생성할 수 있으므로 저장 후 id를 확인할 수 있습니다.\n### 영속성 컨텍스트\n영속성 컨텍스트는 jpa가 entity를 관리하는 논리적인 공간입니다. entity 상태를 추적하고 변경된 값을 감지하며, sql 실행 시점을 조정하고 같은 entity의 동일성을 관리합니다.\n세부 상태 전이와 1차 캐시는 뒤에서 더 깊게 학습합니다.\n## controller에 생성 endpoint 연결\n[java]\n@postmapping\npublic responseentity<void> create(\n        @requestbody createstudyrequest request\n) {\n    studyservice.save(request);\n    return responseentity\n            .status(httpstatus.created)\n            .build();\n}\n새 리소스가 만들어졌으므로 `201 created`를 반환합니다.\n`responseentity<void>`는 응답 body가 없다는 뜻이고, `201 created`는 새 리소스 생성에 성공했다는 뜻입니다.\nservice는 id를 반환하지만 현재 controller는 사용하지 않습니다. 이는 이후 공통 응답 chapter에서 생성 id를 응답 데이터에 넣기 위한 리팩터링 소재입니다.\n## 생성 api 먼저 실행하기\n다음 순서로 확인합니다.\n1. 서버 실행\n2. 생성 요청 전송\n3. controller의 request 값 확인\n4. service에서 entity 생성 직후 `id == null` 확인\n5. `save()` 이후 id 확인\n6. db에서 insert 결과 확인\n7. 목록 조회로 새 study 확인\n[javascript]\npost /api/v1/studies\ncontent-type: application/json\n[json]\n{\n  \"title\": \"spring boot 스터디\",\n  \"content\": \"매주 월요일에 진행합니다.\"\n}\n## 잘못된 요청 막기\n## 검증 없이 생기는 문제\n다음 요청을 보내 봅니다.\n[json]\n{\n  \"title\": \"   \",\n  \"content\": \"제목이 공백입니다.\"\n}\n현재 코드는 요청 형식이 json이라는 사실만 확인할 뿐, 제목이 의미 있는 값인지 검사하지 않습니다. db의 `nullable = false`는 `null`을 제한하지만 빈 문자열이나 공백 문자열까지 막지 못합니다.\n검증 위치\t역할\ndb 제약\t저장 구조의 최소 무결성을 보장합니다.\napi validation\t사용자가 보낸 값이 api 규칙에 맞는지 검사합니다.\n두 검증은 목적이 다르며 함께 사용합니다.\n## bean validation 규칙 추가\n[java]\n@getter\n@noargsconstructor\npublic class createstudyrequest {\n\n    @notblank(message = \"제목은 필수입니다.\")\n    private string title;\n\n    private string content;\n}\n`@notblank`는 다음 값을 허용하지 않습니다.\n- `null`\n- `\"\"`\n- `\"   \"`\ndto에 제약 애너테이션만 붙여서는 controller 요청 검증이 자동으로 시작되지 않습니다. controller 매개변수에 `@valid`를 추가합니다.\n[java]\npublic responseentity<void> create(\n        @requestbody @valid createstudyrequest request\n) {\n}\n## validation 실행 흐름\nvalidation은 json 역직렬화로 `createstudyrequest`가 만들어진 뒤 실행됩니다. 검증에 성공하면 controller 메서드가 호출되고, 실패하면 `methodargumentnotvalidexception`이 발생해 service까지 도달하지 않습니다.\n검증 실패는 controller 메서드 본문 실행 전에 발생하므로 service는 호출되지 않습니다.\n현재는 전역 예외 처리기가 없으므로 spring의 기본 오류 응답을 확인합니다. chapter 04에서 이 예외를 일관된 `errorresponse`로 바꿉니다.\n### 직접 확인\nservice `save()`에 중단점을 걸고 빈 제목 요청을 보냅니다.\n- **예상 결과**\n- service 중단점에 도달하지 않음\n- `400 bad request`\n## 스터디 수정\n## updatestudyrequest 작성\n[java]\n@getter\n@noargsconstructor\npublic class updatestudyrequest {\n\n    private string title;\n    private string content;\n}\n현재 샘플은 `null`인 필드는 변경하지 않는 부분 수정 방식입니다.\n[json]\n{\n  \"title\": \"spring 심화 스터디\"\n}\n`content`가 빠져 있으면 기존 값을 유지합니다.\n## entity가 자신의 상태를 변경하게 하기\n[java]\npublic void update(updatestudyrequest request) {\n    if (request.gettitle() != null) {\n        this.title = request.gettitle();\n    }\n\n    if (request.getcontent() != null) {\n        this.content = request.getcontent();\n    }\n}\nservice에서 필드마다 setter를 호출하지 않고 entity가 변경 동작을 제공합니다.\n[plain text]\nstudy.settitle(...)\nstudy.setcontent(...)\n→ 단순 필드 조작\n\nstudy.update(request)\n→ study 수정이라는 의도가 드러남\n나중에 제목 길이, 상태별 수정 제한 같은 규칙이 생기면 entity 메서드 안에서 일관되게 적용할 수 있습니다.\n## service 수정 메서드\n[java]\n@transactional\npublic void update(\n        long id,\n        updatestudyrequest request\n) {\n    optional<studyentity> studyoptional =\n            studyrepository.findbyid(id);\n\n    if (studyoptional.isempty()) {\n        throw new illegalargumentexception(\n                \"스터디가 존재하지 않습니다.\"\n        );\n    }\n\n    studyentity study = studyoptional.get();\n    study.update(request);\n}\n여기에는 `studyrepository.save(study)`가 없습니다. 그런데 트랜잭션이 끝나면 update가 실행될 수 있습니다.\n## jpa 변경 감지, dirty checking\n트랜잭션 안에서 조회한 entity는 영속성 컨텍스트가 관리합니다. entity 필드가 변경되면 jpa는 트랜잭션이 끝나는 시점에 초기 상태와 현재 상태를 비교합니다.\n1. findbyid()로 study 조회\n2. 영속성 컨텍스트가 study 상태 관리\n3. study.update()로 필드 변경\n4. 트랜잭션 종료 직전 flush\n5. 이전 상태와 현재 상태 비교\n6. 변경된 컬럼에 대한 update 실행\n7. commit\n이 동작을 변경 감지 또는 dirty checking이라고 합니다.\n1. 관리 중인 entity\n2. 트랜잭션 안에서 상태 변경\n3. 별도 save() 없이 update 가능\n모든 java 객체 변경이 자동 저장되는 것은 아닙니다. jpa가 관리하는 영속 entity여야 하고, 변경을 db에 반영할 트랜잭션 경계가 필요합니다.\n## `@transactional`의 동작 원리 입문\nspring은 일반적으로 `@transactional`이 붙은 bean 메서드 호출 앞뒤에 트랜잭션 처리를 추가하는 프록시를 사용합니다.\n1. controller가 studyservice proxy 호출\n2. 트랜잭션 시작\n3. 실제 update() 실행\n4. 정상 종료: flush와 commit\n5. 예외 발생: rollback\n메서드 코드에는 트랜잭션 시작·커밋 코드가 보이지 않지만 spring이 공통 처리로 감쌉니다.\n입문 단계에서는 다음 제한도 알아둡니다.\n1. 같은 클래스 내부에서 this.update()처럼 직접 호출\n2. 프록시를 거치지 않을 수 있음\n3. 기대한 트랜잭션 적용이 되지 않을 수 있음\n프록시 세부 구현은 나중에 학습하지만, 애너테이션이 단순 주석이 아니라 spring이 메서드 호출을 감싸는 설정이라는 점은 이해해야 합니다.\n## controller 수정 endpoint\n[java]\n@putmapping(\"/{id}\")\npublic responseentity<void> update(\n        @pathvariable long id,\n        @requestbody updatestudyrequest request\n) {\n    studyservice.update(id, request);\n    return responseentity.nocontent().build();\n}\n수정 후 반환할 body가 없으므로 `204 no content`를 사용합니다.\n## put과 patch를 비교하기\nhttp 의미상 보통 다음처럼 구분합니다.\n- **put**\n- 대상 리소스의 전체 표현을 전달해 교체\n- **patch**\n- 일부 변경 사항만 전달\n현재 entity 코드는 `null`이 아닌 값만 변경하므로 동작은 부분 수정에 가깝습니다.\n[java]\nif (request.gettitle() != null) { ... }\n따라서 두 방향 중 하나를 선택할 수 있습니다.\n### put을 유지하는 경우\n`title`, `content`를 모두 필수로 받고 전체 상태를 교체합니다.\n### 부분 수정을 유지하는 경우\ncontroller를 `@patchmapping`으로 변경합니다.\n샘플 브랜치는 기존 `put` 구조를 유지하지만, 학습자는 이 차이를 인지하고 api 계약과 실제 동작을 일치시키는 리팩터링을 수행할 수 있어야 합니다.\n## 스터디 삭제\n## service 삭제 메서드\n[java]\n@transactional\npublic void delete(long id) {\n    studyrepository.deletebyid(id);\n}\ncontroller:\n[java]\n@deletemapping(\"/{id}\")\npublic responseentity<void> delete(\n        @pathvariable long id\n) {\n    studyservice.delete(id);\n    return responseentity.nocontent().build();\n}\n삭제는 성공했지만 반환할 데이터가 없으므로 `204 no content`를 반환합니다.\n## 삭제 대상 존재 여부 문제\n현재 코드는 삭제 전에 study 존재 여부를 명시적으로 확인하지 않습니다.\n- **`deletebyid(id)`**\n- 해당 id가 없을 때 어떤 응답을 줘야 하는가?\napi 정책상 존재하지 않는 리소스 삭제를 성공으로 볼 수도 있고 `404`로 볼 수도 있습니다. study 상세·수정과 같은 정책으로 `404`를 주고 싶다면 먼저 조회한 뒤 삭제합니다.\n[java]\nstudyentity study = findstudyorthrow(id);\nstudyrepository.delete(study);\n도메인 예외와 공통 404 응답은 chapter 04에서 정리합니다.\n## 전체 쓰기 흐름 정리\n### 생성\n1. post json\n2. @requestbody 역직렬화\n3. @valid 검사\n4. `studyservice.save()`\n5. 새 studyentity\n6. `jparepository.save()`\n7. insert\n8. `201 created`\n### 수정\n1. `put/patch json`\n2. `updatestudyrequest`\n3. study 조회\n4. `entity.update()`\n5. dirty checking\n6. update\n7. `204 no content`\n### 삭제\n1. `delete /studies/{id}`\n2. `service`\n3. repository 삭제\n4. delete\n5. `204 no content`\n## 직접 확인하기\n### `@requestbody` 제거\njson 요청을 보내고 dto 값과 요청 처리 결과를 확인합니다.\n- `@requestbody`를 제거하면 spring mvc가 body를 dto로 변환하라는 정보를 잃습니다.\n### `@valid` 제거\n공백 제목 요청이 service와 db까지 도달하는지 확인합니다.\n### `@transactional` 제거\n수정 메서드에서 `save()` 없이 entity만 변경한 뒤 update 실행 여부를 확인합니다.\n- **예상 가능한 결과**\n- repository 조회 트랜잭션이 끝난 뒤 entity가 관리 범위를 벗어남\n- service 메서드 종료 시 변경 감지가 일어나지 않음\n환경과 호출 구조에 따라 로그를 직접 확인하며 왜 service 레벨 작업 경계가 필요한지 분석합니다.\n### 예외와 rollback\n트랜잭션 메서드 안에서 entity를 변경한 뒤 runtimeexception을 발생시키고 db 반영 여부를 확인합니다.\n- **정상 종료**\n- commit\n- **예외 발생**\n- rollback\n### put 부분 요청\n`title`만 보낸 뒤 결과를 확인하고 현재 api가 전체 수정인지 부분 수정인지 설명합니다.\n## 학습 확인\n- json이 request dto가 되는 spring mvc 흐름을 설명할 수 있습니다.\n- dto validation이 controller 메서드 호출 전에 일어나는 이유를 설명할 수 있습니다.\n- 새 entity 저장과 id 생성 흐름을 설명할 수 있습니다.\n- 영속성 컨텍스트와 변경 감지를 입문 수준에서 설명할 수 있습니다.\n- `@transactional`이 작업 경계를 만든다는 사실을 설명할 수 있습니다.\n- put과 patch의 의미를 현재 코드와 비교할 수 있습니다.\n- 201과 204 상태 코드를 선택한 이유를 설명할 수 있습니다.\n## 다음 챕터\nchapter 03에서는 study 하나에 todo 여러 개를 연결합니다. 단일 테이블 crud에서 벗어나 primary key와 foreign key, 1:n 관계, `@manytoone`, `@onetomany`, 연관관계의 주인과 query method를 학습합니다.\n## 공식 참고 문서\n- [spring mvc request body](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html)\n- [spring mvc validation](https://docs.spring.io/spring-framework/reference/core/validation/beanvalidation.html)\n- [spring transaction annotation](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html)\n- [spring data jpa transactionality](https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html)\n- [jakarta persistence entity operations](https://jakarta.ee/specifications/persistence/4.0/jakarta-persistence-spec-4.0)"
  },
  {
    "id": "spring-chapter-03",
    "bookId": "spring",
    "title": "Chapter 03. 스터디별 Todo와 Entity 연관관계",
    "blocks": [
      {
        "id": "spring-chapter-03-block-001",
        "kind": "paragraph",
        "content": "Chapter 02까지는 스터디 데이터 하나만 가지고 CRUD를 만들었습니다. 이제 사용자가 스터디 안에서 해야 할 일을 관리하려면 Todo라는 새로운 데이터가 필요합니다.\n그런데 Todo는 혼자 존재할 수 없습니다. 어떤 스터디에 속한 Todo인지 구분해야 하기 때문에 Study와 Todo 사이의 관계를 DB와 Java 코드에 함께 표현해야 합니다.\n예를 들어 Spring Boot 스터디 안에는 `Entity 작성하기`, `Repository 작성하기`, `API 테스트하기` 같은 여러 Todo가 들어갈 수 있습니다.\n위 구조를 DB에 저장하면 Todo 테이블에는 `study_id`가 필요하고, Java에서는 `TodoEntity`가 `StudyEntity`를 참조하게 됩니다. 이번 챕터에서는 이 흐름을 따라가면서 Foreign Key, `@ManyToOne`, `@OneToMany`를 이해해봅시다.\nDB의 관계가 아직 익숙하지 않다면 [DB 관계와 JPA 연관관계](study-builder://page/spring-chapter-03-relations)를 먼저 보고 시작하도록 합시다.\n> 완성 결과는 [`chapter/03-todo`](https://github.com/DUCAMI-10th/studymate-sample/tree/chapter/03-todo) 브랜치에서 확인할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-002",
        "kind": "heading",
        "content": "## 이번 챕터에서 만들 기능",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-003",
        "kind": "table",
        "content": "기능\t메서드\t경로\nStudy의 Todo 목록\t`GET`\t`/api/v1/studies/{studyId}/todos`\nTodo 상세\t`GET`\t`/api/v1/studies/{studyId}/todos/{todoId}`\nTodo 생성\t`POST`\t`/api/v1/studies/{studyId}/todos`\nTodo 내용 수정\t`PUT`\t`/api/v1/studies/{studyId}/todos/{todoId}`\nTodo 상태 변경\t`PATCH`\t`/api/v1/studies/{studyId}/todos/{todoId}/status`\nTodo 삭제\t`DELETE`\t`/api/v1/studies/{studyId}/todos/{todoId}`",
        "type": "table"
      },
      {
        "id": "spring-chapter-03-block-004",
        "kind": "paragraph",
        "content": "URL 자체가 Todo가 Study 아래에 속한다는 관계를 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-005",
        "kind": "table",
        "content": "요청 경로\t의미\n`/api/v1/studies/1/todos`\tStudy 1의 Todo 목록\n`/api/v1/studies/1/todos/10`\tStudy 1에 속한 Todo 10",
        "type": "table"
      },
      {
        "id": "spring-chapter-03-block-006",
        "kind": "heading",
        "content": "## DB 관계부터 설계하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-007",
        "kind": "heading",
        "content": "### Study 테이블",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-008",
        "kind": "table",
        "content": "id\ttitle\n1\tSpring Boot 스터디",
        "type": "table"
      },
      {
        "id": "spring-chapter-03-block-009",
        "kind": "heading",
        "content": "### Todo 테이블",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-010",
        "kind": "table",
        "content": "id\tstudy_id\tcontent\tstatus\n10\t1\tEntity 작성\t`PENDING`\n11\t1\tRepository 작성\t`DONE`",
        "type": "table"
      },
      {
        "id": "spring-chapter-03-block-011",
        "kind": "paragraph",
        "content": "`tb_todos.study_id`는 `tb_studies.id`를 참조합니다. 따라서 Todo 10의 `study_id`가 1이라면 해당 Todo는 Study 1에 속합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-012",
        "kind": "heading",
        "content": "### PK와 FK",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-013",
        "kind": "table",
        "content": "키\t역할\t현재 예시\nPrimary Key\t현재 테이블의 행을 고유하게 구분합니다.\t`tb_todos.id`\nForeign Key\t다른 테이블의 행을 참조합니다.\t`tb_todos.study_id → tb_studies.id`",
        "type": "table"
      },
      {
        "id": "spring-chapter-03-block-014",
        "kind": "paragraph",
        "content": "외래 키는 단순한 숫자가 아니라 테이블 사이 관계를 저장합니다. DB 제약 조건이 있다면 존재하지 않는 Study ID를 참조하는 Todo 저장을 막을 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-015",
        "kind": "heading",
        "content": "## 관계의 방향 읽기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-016",
        "kind": "paragraph",
        "content": "Study 한 개에는 Todo 여러 개가 속할 수 있습니다.\nStudy를 기준으로 보면 Study 한 개에 여러 Todo가 연결되므로 `1:N`, 즉 `OneToMany` 관계입니다.\nTodo 여러 개는 각각 하나의 Study를 참조합니다.\nTodo를 기준으로 보면 여러 Todo가 Study 한 개를 참조하므로 `N:1`, 즉 `ManyToOne` 관계입니다.\n두 관계는 별개가 아니라 같은 DB 관계를 서로 다른 방향에서 읽은 표현입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-017",
        "kind": "heading",
        "content": "## 이번 챕터의 학습 순서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-018",
        "kind": "paragraph",
        "content": "1. `TodoStatus` enum을 작성합니다.\n2. `TodoEntity`의 단순 필드를 작성합니다.\n3. Todo에서 Study를 참조하는 단방향 관계를 추가합니다.\n4. 애플리케이션을 실행해 Foreign Key를 확인합니다.\n5. 실제로 필요하다면 Study에서 Todo 목록을 보는 반대 방향을 추가합니다.\n6. `TodoRepository`를 작성합니다.\n7. Request·Response DTO를 작성합니다.\n8. Todo 생성과 목록 조회를 구현합니다.\n9. 상세 조회, 수정, 상태 변경과 삭제를 추가합니다.\n10. 반복된 조회 코드를 helper로 리팩터링합니다.\n11. LAZY와 cascade 동작을 실험합니다.\n처음부터 양방향 연관관계와 모든 옵션을 한 번에 입력하지 않습니다. Todo가 Study를 참조하는 최소 관계부터 만들고, 각 설정이 필요한 시점에 추가합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-019",
        "kind": "heading",
        "content": "## Todo 데이터 설계",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-020",
        "kind": "heading",
        "content": "## TodoStatus enum 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-021",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.todo.enums;\n\npublic enum TodoStatus {\n    PENDING,\n    DONE\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-022",
        "kind": "paragraph",
        "content": "Todo 상태를 자유로운 문자열로 두면 `\"DONE\"`, `\"done\"`, `\"finish\"`, `\"완료\"`처럼 같은 의미가 여러 표현으로 들어갈 수 있습니다.\nEnum은 가능한 값을 타입으로 제한합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-023",
        "kind": "code",
        "content": "[java]\nTodoStatus status = TodoStatus.PENDING;",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-024",
        "kind": "paragraph",
        "content": "컴파일러와 IDE가 가능한 값을 알 수 있고, 잘못된 문자열 사용을 줄일 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-025",
        "kind": "heading",
        "content": "## TodoEntity의 기본 필드 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-026",
        "kind": "code",
        "content": "[java]\n@Getter\n@Entity\n@Table(name = \"tb_todos\")\n@NoArgsConstructor(access = AccessLevel.PROTECTED)\npublic class TodoEntity {\n\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n\n    @Column(nullable = false, columnDefinition = \"TEXT\")\n    private String content;\n\n    @Enumerated(EnumType.STRING)\n    @Column(nullable = false, length = 20)\n    private TodoStatus status;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-027",
        "kind": "heading",
        "content": "### `@Enumerated(EnumType.STRING)`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-028",
        "kind": "paragraph",
        "content": "`STRING`을 사용하면 DB에 `PENDING`, `DONE`이라는 이름이 저장됩니다. 반대로 `ORDINAL`을 사용하면 선언 순서에 따라 `PENDING = 0`, `DONE = 1`처럼 숫자가 저장됩니다.\n나중에 enum 중간에 새로운 값을 추가하거나 순서를 바꾸면 기존 숫자의 의미가 달라질 수 있습니다. 상태처럼 의미가 중요한 값은 `STRING` 저장이 읽고 유지하기 쉽습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-029",
        "kind": "heading",
        "content": "## Todo와 스터디 연결",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-030",
        "kind": "heading",
        "content": "## Todo에서 Study 참조하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-031",
        "kind": "code",
        "content": "[java]\n@ManyToOne(fetch = FetchType.LAZY)\n@JoinColumn(name = \"study_id\", nullable = false)\nprivate StudyEntity study;",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-032",
        "kind": "heading",
        "content": "### `@ManyToOne`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-033",
        "kind": "paragraph",
        "content": "여러 Todo가 하나의 Study를 참조한다는 객체 관계를 JPA에 알려 줍니다.\nJava 객체에서는 `TodoEntity.study` 필드가 `StudyEntity` 객체를 참조합니다.\nDB에서는 객체 전체가 컬럼 하나에 들어가지 않습니다. `@JoinColumn`으로 지정한 외래 키가 저장됩니다.\n이 객체 참조는 DB에서 `tb_todos.study_id` Foreign Key로 저장됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-034",
        "kind": "heading",
        "content": "### `@JoinColumn`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-035",
        "kind": "code",
        "content": "[java]\n@JoinColumn(name = \"study_id\", nullable = false)",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-036",
        "kind": "paragraph",
        "content": "- `name`: Todo 테이블의 FK 컬럼명\n- `nullable = false`: Study 없이 Todo를 저장할 수 없음",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-037",
        "kind": "heading",
        "content": "## 왜 Todo가 연관관계의 주인인가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-038",
        "kind": "paragraph",
        "content": "JPA 양방향 관계에서는 DB의 FK 값을 실제로 관리하는 쪽을 연관관계의 주인이라고 부릅니다.\nForeign Key는 `tb_todos.study_id`에 있고, 이 값을 변경하는 Java 필드는 `TodoEntity.study`입니다. 따라서 Todo 쪽이 연관관계의 주인이 됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-039",
        "kind": "code",
        "content": "[java]\n@ManyToOne\n@JoinColumn(name = \"study_id\")\nprivate StudyEntity study;",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-040",
        "kind": "paragraph",
        "content": "연관관계의 주인은 더 중요한 객체라는 뜻이 아닙니다. **어느 필드의 변경이 DB 외래 키 값에 반영되는가**를 나타내는 JPA 매핑 개념입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-041",
        "kind": "heading",
        "content": "## `FetchType.LAZY`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-042",
        "kind": "code",
        "content": "[java]\n@ManyToOne(fetch = FetchType.LAZY)",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-043",
        "kind": "paragraph",
        "content": "Todo를 조회할 때 Study 정보가 항상 필요하지 않을 수 있습니다. LAZY는 연관된 Study를 실제로 접근할 때 조회하도록 요청하는 전략입니다.\nLAZY 관계에서는 Todo 목록을 조회할 때 우선 Todo 데이터를 가져오고, 코드에서 실제 Study 정보에 접근하는 시점에 Study 조회가 추가될 수 있습니다.\nJakarta Persistence에서 LAZY는 Provider에 대한 힌트입니다. 실제 SQL은 조회 방식, 트랜잭션과 영속성 컨텍스트 상태에 따라 달라질 수 있으므로 SQL 로그로 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-044",
        "kind": "heading",
        "content": "### 지연 로딩의 주의점",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-045",
        "kind": "paragraph",
        "content": "트랜잭션 밖에서 아직 로딩되지 않은 연관 객체에 접근하면 문제가 발생할 수 있습니다. 또한 목록의 각 Todo마다 Study를 따로 조회하면 N+1 문제가 생길 수 있습니다.\n이번 Chapter에서는 LAZY의 기본 동작을 확인하고, Fetch Join과 N+1 최적화는 이후 심화 주제로 남깁니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-046",
        "kind": "heading",
        "content": "## Study에서 Todo 목록 보기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-047",
        "kind": "paragraph",
        "content": "기능상 Study 객체에서도 Todo 목록이 필요하다면 반대 방향을 추가합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-048",
        "kind": "code",
        "content": "[java]\n@OneToMany(\n        mappedBy = \"study\",\n        cascade = CascadeType.ALL,\n        orphanRemoval = true\n)\nprivate List<TodoEntity> todos = new ArrayList<>();",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-049",
        "kind": "heading",
        "content": "### `mappedBy = \"study\"`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-050",
        "kind": "paragraph",
        "content": "`mappedBy`에는 DB 컬럼명인 `study_id`가 아니라 관계를 소유하는 **Java 필드명**을 작성합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-051",
        "kind": "code",
        "content": "[java]\n// TodoEntity\nprivate StudyEntity study;",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-052",
        "kind": "paragraph",
        "content": "`mappedBy = \"study\"`는 `TodoEntity.study` 필드가 Foreign Key 관계를 관리한다는 뜻입니다.\nStudy의 `todos` 컬렉션은 관계의 반대쪽이며, 자체적으로 별도의 FK를 만들지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-053",
        "kind": "heading",
        "content": "### 양방향 관계가 항상 필요한 것은 아니다",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-054",
        "kind": "paragraph",
        "content": "Todo에서 Study만 참조하는 **단방향 관계**만으로도 Foreign Key 저장과 Todo API 구현은 가능합니다.\nStudy에서 Todo 목록을 객체 그래프로 탐색해야 할 실제 요구가 있을 때 `@OneToMany`를 추가합니다. 양방향 관계는 편리하지만 양쪽 객체 상태를 맞춰야 하고 직렬화와 조회가 복잡해질 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-055",
        "kind": "heading",
        "content": "## Cascade와 orphanRemoval",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-056",
        "kind": "heading",
        "content": "### Cascade",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-057",
        "kind": "code",
        "content": "[java]\ncascade = CascadeType.ALL",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-058",
        "kind": "paragraph",
        "content": "부모 Entity에 수행한 영속성 작업을 연결된 자식에게 전파할 수 있습니다.\n1. Study 삭제\n2. 연결된 Todo 삭제 전파 가능\n`ALL`은 저장, 수정, 삭제 등 여러 작업을 모두 전파하므로 Study와 Todo의 생명주기가 실제로 함께 움직일 때 사용해야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-059",
        "kind": "heading",
        "content": "### orphanRemoval",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-060",
        "kind": "code",
        "content": "[java]\norphanRemoval = true",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-061",
        "kind": "paragraph",
        "content": "부모 컬렉션에서 제거되어 관계를 잃은 자식을 삭제 대상으로 처리합니다.\n1. study.todos에서 todo 제거\n2. 더 이상 부모와 연결되지 않음\n3. DELETE 대상\n두 설정은 같지 않습니다.\n- **cascade**\n- 부모에게 한 영속성 작업을 자식에게 전파\n- **`orphanRemoval`**\n- 관계에서 떨어진 자식을 삭제",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-062",
        "kind": "heading",
        "content": "## Todo 생성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-063",
        "kind": "heading",
        "content": "## CreateTodoRequest 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-064",
        "kind": "code",
        "content": "[java]\n@Getter\n@NoArgsConstructor\npublic class CreateTodoRequest {\n\n    @NotBlank(message = \"Todo 내용은 필수입니다.\")\n    private String content;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-065",
        "kind": "paragraph",
        "content": "요청:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-066",
        "kind": "code",
        "content": "[javascript]\nPOST /api/v1/studies/1/todos\nContent-Type: application/json",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-067",
        "kind": "code",
        "content": "[json]\n{\n  \"content\": \"JPA 연관관계 복습\"\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-068",
        "kind": "heading",
        "content": "## Todo 생성자",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-069",
        "kind": "code",
        "content": "[java]\npublic TodoEntity(\n        StudyEntity study,\n        CreateTodoRequest request\n) {\n    this.study = study;\n    this.content = request.getContent();\n    this.status = TodoStatus.PENDING;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-070",
        "kind": "paragraph",
        "content": "새 Todo의 초기 상태는 항상 `PENDING`이라는 생성 규칙을 Entity에 둡니다.\n- **클라이언트가 status를 임의로 전달**\n- 허용하지 않음\n- **서버의 생성 규칙**\n- PENDING으로 시작\n이는 단순 필드 복사보다 도메인 규칙이 포함된 생성입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-071",
        "kind": "heading",
        "content": "## TodoRepository 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-072",
        "kind": "code",
        "content": "[java]\npublic interface TodoRepository\n        extends JpaRepository<TodoEntity, Long> {\n\n    List<TodoEntity> findAllByStudyIdOrderByIdAsc(\n            Long studyId\n    );\n\n    Optional<TodoEntity> findByIdAndStudyId(\n            Long todoId,\n            Long studyId\n    );\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-073",
        "kind": "heading",
        "content": "## Query Method 이름 해석하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-074",
        "kind": "code",
        "content": "[java]\nfindAllByStudyIdOrderByIdAsc",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-075",
        "kind": "paragraph",
        "content": "의미 단위로 나눕니다.\n- **`findAll`**\n- 여러 건 조회\n- **`ByStudyId`**\n- `TodoEntity.study.id`가 전달값과 같음\n- **`OrderByIdAsc`**\n- Todo id 오름차순 정렬\nSpring Data JPA가 메서드 이름을 분석해 쿼리를 생성합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-076",
        "kind": "code",
        "content": "[java]\nfindByIdAndStudyId(todoId, studyId)",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-077",
        "kind": "paragraph",
        "content": "- `id = todoId`\n- `AND study.id = studyId`\n이 메서드는 Todo ID만 맞는 것이 아니라 요청 URL의 Study에도 실제로 속하는지 함께 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-078",
        "kind": "heading",
        "content": "## TodoService의 의존성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-079",
        "kind": "code",
        "content": "[java]\n@Service\n@RequiredArgsConstructor\n@Transactional(readOnly = true)\npublic class TodoService {\n\n    private final TodoRepository todoRepository;\n    private final StudyRepository studyRepository;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-080",
        "kind": "paragraph",
        "content": "Todo를 저장하려면 대상 Study가 실제로 존재해야 합니다. 따라서 TodoService는 두 Repository를 사용합니다.\n- **`StudyRepository`**\n- 부모 Study 존재 확인\n- **`TodoRepository`**\n- Todo 조회와 저장\n이 지점에서 Service가 단순 Repository 전달자가 아니라 여러 데이터 접근 작업을 하나의 기능 흐름으로 조합한다는 점을 확인할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-081",
        "kind": "heading",
        "content": "## Todo 저장 흐름",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-082",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic Long save(\n        Long studyId,\n        CreateTodoRequest request\n) {\n    Optional<StudyEntity> studyOptional =\n            studyRepository.findById(studyId);\n\n    if (studyOptional.isEmpty()) {\n        throw new IllegalArgumentException(\n                \"스터디가 존재하지 않습니다.\"\n        );\n    }\n\n    StudyEntity study = studyOptional.get();\n    TodoEntity todo = new TodoEntity(study, request);\n\n    return todoRepository.save(todo).getId();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-083",
        "kind": "paragraph",
        "content": "처리 순서:\n1. studyId로 Study 조회\n2. 존재하지 않으면 실패\n3. Study 객체를 Todo 생성자에 전달\n4. `Todo.study` 관계 설정\n5. `save()`\n6. tb_todos에 INSERT\n7. study_id에 Study PK 저장\nDB의 FK 제약이 마지막 방어선을 제공하지만, Service에서 먼저 부모 존재 여부를 확인하면 API 의미에 맞는 오류를 만들 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-084",
        "kind": "heading",
        "content": "## TodoController 생성 Endpoint",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-085",
        "kind": "code",
        "content": "[java]\n@RestController\n@RequestMapping(\"/api/v1/studies/{studyId}/todos\")\n@RequiredArgsConstructor\npublic class TodoController {\n\n    private final TodoService todoService;\n\n    @PostMapping\n    public ResponseEntity<Void> create(\n            @PathVariable Long studyId,\n            @RequestBody @Valid CreateTodoRequest request\n    ) {\n        todoService.save(studyId, request);\n        return ResponseEntity\n                .status(HttpStatus.CREATED)\n                .build();\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-086",
        "kind": "paragraph",
        "content": "클래스 경로의 `{studyId}`도 각 메서드에서 `@PathVariable`로 받을 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-087",
        "kind": "heading",
        "content": "## Todo 조회",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-088",
        "kind": "heading",
        "content": "## 목록 조회",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-089",
        "kind": "code",
        "content": "[java]\npublic List<TodoResponse> findAll(Long studyId) {\n    findStudyOrThrow(studyId);\n\n    List<TodoEntity> todos =\n            todoRepository.findAllByStudyIdOrderByIdAsc(\n                    studyId\n            );\n\n    List<TodoResponse> responses = new ArrayList<>();\n\n    for (TodoEntity todo : todos) {\n        responses.add(TodoResponse.from(todo));\n    }\n\n    return responses;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-090",
        "kind": "paragraph",
        "content": "부모 Study가 존재하지만 Todo가 하나도 없다면 정상 결과는 빈 배열입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-091",
        "kind": "code",
        "content": "[json]\n[]",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-092",
        "kind": "paragraph",
        "content": "존재하지 않는 Study와 Todo가 없는 Study를 구분할지 여부는 API 정책입니다. 현재 샘플은 Study 존재를 먼저 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-093",
        "kind": "heading",
        "content": "## 상세 조회",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-094",
        "kind": "code",
        "content": "[java]\npublic TodoResponse findById(\n        Long studyId,\n        Long todoId\n) {\n    TodoEntity todo = findTodoOrThrow(\n            studyId,\n            todoId\n    );\n\n    return TodoResponse.from(todo);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-095",
        "kind": "paragraph",
        "content": "Todo ID만 조회하지 않고 Study ID까지 함께 조건에 넣습니다.\n- `GET /studies/1/todos/10`\n- **확인 조건**\n- Todo 10이 존재하는가?\n- Todo 10이 Study 1에 속하는가?\n그렇지 않으면 다른 Study의 Todo를 잘못된 URL로 접근할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-096",
        "kind": "heading",
        "content": "## Todo 수정·상태 변경·삭제",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-097",
        "kind": "heading",
        "content": "## 내용 수정",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-098",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic void update(\n        Long studyId,\n        Long todoId,\n        UpdateTodoRequest request\n) {\n    TodoEntity todo = findTodoOrThrow(\n            studyId,\n            todoId\n    );\n\n    todo.update(request);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-099",
        "kind": "code",
        "content": "[java]\npublic void update(UpdateTodoRequest request) {\n    this.content = request.getContent();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-100",
        "kind": "paragraph",
        "content": "트랜잭션 안에서 관리 중인 Entity를 변경하므로 Dirty Checking으로 UPDATE가 실행됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-101",
        "kind": "heading",
        "content": "## 상태만 변경하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-102",
        "kind": "code",
        "content": "[java]\n@PatchMapping(\"/{todoId}/status\")",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-103",
        "kind": "paragraph",
        "content": "전체 Todo 표현이 아니라 `status` 한 필드만 바꾸므로 PATCH를 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-104",
        "kind": "code",
        "content": "[json]\n{\n  \"status\": \"DONE\"\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-105",
        "kind": "code",
        "content": "[java]\npublic void updateStatus(TodoStatus status) {\n    this.status = status;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-106",
        "kind": "paragraph",
        "content": "잘못된 enum 문자열이 들어오면 JSON 역직렬화 단계에서 실패할 수 있습니다. Chapter 04에서 이런 입력 오류도 공통 응답으로 다룰 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-107",
        "kind": "heading",
        "content": "## 삭제",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-108",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic void delete(\n        Long studyId,\n        Long todoId\n) {\n    TodoEntity todo = findTodoOrThrow(\n            studyId,\n            todoId\n    );\n\n    todoRepository.delete(todo);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-109",
        "kind": "paragraph",
        "content": "먼저 Study와 Todo의 관계를 확인한 뒤 실제 Entity를 삭제합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-110",
        "kind": "heading",
        "content": "## 반복되는 조회 로직 정리",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-111",
        "kind": "heading",
        "content": "## `findStudyOrThrow`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-112",
        "kind": "paragraph",
        "content": "상세 조회, 생성, 목록 조회 등에서 같은 존재 확인 코드가 반복된 뒤 helper로 분리합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-113",
        "kind": "code",
        "content": "[java]\nprivate StudyEntity findStudyOrThrow(Long studyId) {\n    Optional<StudyEntity> studyOptional =\n            studyRepository.findById(studyId);\n\n    if (studyOptional.isEmpty()) {\n        throw new IllegalArgumentException(\n                \"스터디가 존재하지 않습니다.\"\n        );\n    }\n\n    return studyOptional.get();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-114",
        "kind": "heading",
        "content": "## `findTodoOrThrow`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-115",
        "kind": "code",
        "content": "[java]\nprivate TodoEntity findTodoOrThrow(\n        Long studyId,\n        Long todoId\n) {\n    findStudyOrThrow(studyId);\n\n    Optional<TodoEntity> todoOptional =\n            todoRepository.findByIdAndStudyId(\n                    todoId,\n                    studyId\n            );\n\n    if (todoOptional.isEmpty()) {\n        throw new IllegalArgumentException(\n                \"Todo가 존재하지 않습니다.\"\n        );\n    }\n\n    return todoOptional.get();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-116",
        "kind": "paragraph",
        "content": "이름에 동작과 실패 조건이 드러납니다.\n- **`findStudyOrThrow`**\n- 찾고, 없으면 예외\n- **`resolveStudy`**\n- 무엇을 해결하는지 모호함\nhelper는 줄 수를 줄이기 위해 미리 만드는 것이 아니라, 같은 의미의 로직이 실제로 반복된 뒤 추출합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-117",
        "kind": "heading",
        "content": "## 전체 요청 흐름",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-118",
        "kind": "heading",
        "content": "### Todo 생성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-119",
        "kind": "paragraph",
        "content": "1. `POST /studies/1/todos`\n2. JSON을 CreateTodoRequest로 변환\n3. Validation\n4. Study 조회\n5. `TodoEntity(study, request)`\n6. Todo 저장\n7. `study_id = 1 INSERT`\n8. `201 Created`",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-120",
        "kind": "heading",
        "content": "### 상태 변경",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-121",
        "kind": "paragraph",
        "content": "1. `PATCH /studies/1/todos/10/status`\n2. studyId와 todoId 확인\n3. Todo 조회\n4. enum 상태 변경\n5. Dirty Checking\n6. UPDATE\n7. `204 No Content`",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-122",
        "kind": "heading",
        "content": "## 직접 확인하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-123",
        "kind": "heading",
        "content": "### 존재하지 않는 Study에 Todo 생성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-124",
        "kind": "code",
        "content": "[javascript]\nPOST /api/v1/studies/999999/todos",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-125",
        "kind": "paragraph",
        "content": "Service 검증과 DB FK 중 어느 단계에서 실패하는지 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-126",
        "kind": "heading",
        "content": "### 다른 Study의 Todo 접근",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-127",
        "kind": "paragraph",
        "content": "Todo 10이 Study 1에 속한다고 가정합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-128",
        "kind": "code",
        "content": "[javascript]\nGET /api/v1/studies/2/todos/10",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-129",
        "kind": "paragraph",
        "content": "`findById(todoId)`만 사용할 때와 `findByIdAndStudyId()`를 사용할 때 결과를 비교합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-130",
        "kind": "heading",
        "content": "### `mappedBy`에 컬럼명 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-131",
        "kind": "code",
        "content": "[java]\nmappedBy = \"study_id\"",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-block-132",
        "kind": "paragraph",
        "content": "애플리케이션 시작 오류를 확인한 뒤 Java 필드명 `study`로 되돌립니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-133",
        "kind": "heading",
        "content": "### LAZY SQL 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-134",
        "kind": "paragraph",
        "content": "Todo만 조회할 때와 `todo.getStudy().getTitle()`에 접근할 때 SQL 로그를 비교합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-135",
        "kind": "heading",
        "content": "### Enum ORDINAL 위험 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-136",
        "kind": "paragraph",
        "content": "테스트 DB에서 enum 순서를 바꿨을 때 숫자 저장 데이터의 의미가 어떻게 달라질 수 있는지 분석합니다. 실습 후 `STRING`으로 되돌립니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-137",
        "kind": "heading",
        "content": "### Study 삭제와 Cascade",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-138",
        "kind": "paragraph",
        "content": "연결된 Todo가 있는 Study를 삭제하고 실행되는 DELETE SQL과 DB 결과를 확인합니다. `cascade = ALL`, `orphanRemoval`, DB FK의 삭제 정책이 각각 어떤 역할을 하는지 구분합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-139",
        "kind": "heading",
        "content": "## 학습 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-140",
        "kind": "paragraph",
        "content": "- Study와 Todo 테이블의 PK/FK를 직접 그릴 수 있습니다.\n- `@ManyToOne`과 `@OneToMany`를 DB 관계 방향으로 설명할 수 있습니다.\n- 연관관계의 주인이 FK 관리 주체라는 사실을 설명할 수 있습니다.\n- `mappedBy`에 Java 필드명을 쓰는 이유를 설명할 수 있습니다.\n- LAZY, cascade, orphanRemoval을 같은 개념으로 혼동하지 않습니다.\n- Query Method 이름을 조건과 정렬로 분해할 수 있습니다.\n- `studyId`와 `todoId`를 함께 조회해야 하는 이유를 설명할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-141",
        "kind": "heading",
        "content": "## 다음 챕터",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-142",
        "kind": "paragraph",
        "content": "현재는 존재하지 않는 Study와 Todo에 `IllegalArgumentException`을 사용하고, Controller마다 서로 다른 형식으로 응답합니다. Chapter 04에서는 Java 제네릭과 예외 상속을 바탕으로 공통 성공 응답, 도메인 예외와 전역 예외 처리를 만듭니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-143",
        "kind": "heading",
        "content": "## 공식 참고 문서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-block-144",
        "kind": "paragraph",
        "content": "- [Jakarta Persistence ManyToOne](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/manytoone)\n- [Jakarta Persistence OneToMany](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/onetomany)\n- [Jakarta Persistence JoinColumn](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/joincolumn)\n- [Jakarta Persistence Enumerated](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/enumerated)\n- [Spring Data Query Methods](https://docs.spring.io/spring-data/commons/reference/repositories/query-methods.html)",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-block-145",
        "kind": "paragraph",
        "content": "[DB 관계와 JPA 연관관계](study-builder://page/spring-chapter-03-relations)",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "3a26e559a650819bab6bf0b61c5dbe46",
    "sourceFile": "notion/chapter-03.md",
    "chapterLabel": "Chapter 03",
    "objective": "Study와 Todo의 관계를 설계하고 Todo API를 완성합니다.",
    "readingMinutes": 45,
    "order": 40,
    "parentId": "spring-course-overview",
    "practiceUnitIds": [
      "spring-practice-08",
      "spring-practice-09",
      "spring-practice-10"
    ],
    "readOnly": true,
    "kind": "course",
    "searchText": "chapter 03. 스터디별 todo와 entity 연관관계\nstudy와 todo의 관계를 설계하고 todo api를 완성합니다.\nchapter 02까지는 스터디 데이터 하나만 가지고 crud를 만들었습니다. 이제 사용자가 스터디 안에서 해야 할 일을 관리하려면 todo라는 새로운 데이터가 필요합니다.\n그런데 todo는 혼자 존재할 수 없습니다. 어떤 스터디에 속한 todo인지 구분해야 하기 때문에 study와 todo 사이의 관계를 db와 java 코드에 함께 표현해야 합니다.\n예를 들어 spring boot 스터디 안에는 `entity 작성하기`, `repository 작성하기`, `api 테스트하기` 같은 여러 todo가 들어갈 수 있습니다.\n위 구조를 db에 저장하면 todo 테이블에는 `study_id`가 필요하고, java에서는 `todoentity`가 `studyentity`를 참조하게 됩니다. 이번 챕터에서는 이 흐름을 따라가면서 foreign key, `@manytoone`, `@onetomany`를 이해해봅시다.\ndb의 관계가 아직 익숙하지 않다면 [db 관계와 jpa 연관관계](study-builder://page/spring-chapter-03-relations)를 먼저 보고 시작하도록 합시다.\n> 완성 결과는 [`chapter/03-todo`](https://github.com/ducami-10th/studymate-sample/tree/chapter/03-todo) 브랜치에서 확인할 수 있습니다.\n## 이번 챕터에서 만들 기능\n기능\t메서드\t경로\nstudy의 todo 목록\t`get`\t`/api/v1/studies/{studyid}/todos`\ntodo 상세\t`get`\t`/api/v1/studies/{studyid}/todos/{todoid}`\ntodo 생성\t`post`\t`/api/v1/studies/{studyid}/todos`\ntodo 내용 수정\t`put`\t`/api/v1/studies/{studyid}/todos/{todoid}`\ntodo 상태 변경\t`patch`\t`/api/v1/studies/{studyid}/todos/{todoid}/status`\ntodo 삭제\t`delete`\t`/api/v1/studies/{studyid}/todos/{todoid}`\nurl 자체가 todo가 study 아래에 속한다는 관계를 표현합니다.\n요청 경로\t의미\n`/api/v1/studies/1/todos`\tstudy 1의 todo 목록\n`/api/v1/studies/1/todos/10`\tstudy 1에 속한 todo 10\n## db 관계부터 설계하기\n### study 테이블\nid\ttitle\n1\tspring boot 스터디\n### todo 테이블\nid\tstudy_id\tcontent\tstatus\n10\t1\tentity 작성\t`pending`\n11\t1\trepository 작성\t`done`\n`tb_todos.study_id`는 `tb_studies.id`를 참조합니다. 따라서 todo 10의 `study_id`가 1이라면 해당 todo는 study 1에 속합니다.\n### pk와 fk\n키\t역할\t현재 예시\nprimary key\t현재 테이블의 행을 고유하게 구분합니다.\t`tb_todos.id`\nforeign key\t다른 테이블의 행을 참조합니다.\t`tb_todos.study_id → tb_studies.id`\n외래 키는 단순한 숫자가 아니라 테이블 사이 관계를 저장합니다. db 제약 조건이 있다면 존재하지 않는 study id를 참조하는 todo 저장을 막을 수 있습니다.\n## 관계의 방향 읽기\nstudy 한 개에는 todo 여러 개가 속할 수 있습니다.\nstudy를 기준으로 보면 study 한 개에 여러 todo가 연결되므로 `1:n`, 즉 `onetomany` 관계입니다.\ntodo 여러 개는 각각 하나의 study를 참조합니다.\ntodo를 기준으로 보면 여러 todo가 study 한 개를 참조하므로 `n:1`, 즉 `manytoone` 관계입니다.\n두 관계는 별개가 아니라 같은 db 관계를 서로 다른 방향에서 읽은 표현입니다.\n## 이번 챕터의 학습 순서\n1. `todostatus` enum을 작성합니다.\n2. `todoentity`의 단순 필드를 작성합니다.\n3. todo에서 study를 참조하는 단방향 관계를 추가합니다.\n4. 애플리케이션을 실행해 foreign key를 확인합니다.\n5. 실제로 필요하다면 study에서 todo 목록을 보는 반대 방향을 추가합니다.\n6. `todorepository`를 작성합니다.\n7. request·response dto를 작성합니다.\n8. todo 생성과 목록 조회를 구현합니다.\n9. 상세 조회, 수정, 상태 변경과 삭제를 추가합니다.\n10. 반복된 조회 코드를 helper로 리팩터링합니다.\n11. lazy와 cascade 동작을 실험합니다.\n처음부터 양방향 연관관계와 모든 옵션을 한 번에 입력하지 않습니다. todo가 study를 참조하는 최소 관계부터 만들고, 각 설정이 필요한 시점에 추가합니다.\n## todo 데이터 설계\n## todostatus enum 작성\n[java]\npackage com.ducami.studymate.domain.todo.enums;\n\npublic enum todostatus {\n    pending,\n    done\n}\ntodo 상태를 자유로운 문자열로 두면 `\"done\"`, `\"done\"`, `\"finish\"`, `\"완료\"`처럼 같은 의미가 여러 표현으로 들어갈 수 있습니다.\nenum은 가능한 값을 타입으로 제한합니다.\n[java]\ntodostatus status = todostatus.pending;\n컴파일러와 ide가 가능한 값을 알 수 있고, 잘못된 문자열 사용을 줄일 수 있습니다.\n## todoentity의 기본 필드 작성\n[java]\n@getter\n@entity\n@table(name = \"tb_todos\")\n@noargsconstructor(access = accesslevel.protected)\npublic class todoentity {\n\n    @id\n    @generatedvalue(strategy = generationtype.identity)\n    private long id;\n\n    @column(nullable = false, columndefinition = \"text\")\n    private string content;\n\n    @enumerated(enumtype.string)\n    @column(nullable = false, length = 20)\n    private todostatus status;\n}\n### `@enumerated(enumtype.string)`\n`string`을 사용하면 db에 `pending`, `done`이라는 이름이 저장됩니다. 반대로 `ordinal`을 사용하면 선언 순서에 따라 `pending = 0`, `done = 1`처럼 숫자가 저장됩니다.\n나중에 enum 중간에 새로운 값을 추가하거나 순서를 바꾸면 기존 숫자의 의미가 달라질 수 있습니다. 상태처럼 의미가 중요한 값은 `string` 저장이 읽고 유지하기 쉽습니다.\n## todo와 스터디 연결\n## todo에서 study 참조하기\n[java]\n@manytoone(fetch = fetchtype.lazy)\n@joincolumn(name = \"study_id\", nullable = false)\nprivate studyentity study;\n### `@manytoone`\n여러 todo가 하나의 study를 참조한다는 객체 관계를 jpa에 알려 줍니다.\njava 객체에서는 `todoentity.study` 필드가 `studyentity` 객체를 참조합니다.\ndb에서는 객체 전체가 컬럼 하나에 들어가지 않습니다. `@joincolumn`으로 지정한 외래 키가 저장됩니다.\n이 객체 참조는 db에서 `tb_todos.study_id` foreign key로 저장됩니다.\n### `@joincolumn`\n[java]\n@joincolumn(name = \"study_id\", nullable = false)\n- `name`: todo 테이블의 fk 컬럼명\n- `nullable = false`: study 없이 todo를 저장할 수 없음\n## 왜 todo가 연관관계의 주인인가\njpa 양방향 관계에서는 db의 fk 값을 실제로 관리하는 쪽을 연관관계의 주인이라고 부릅니다.\nforeign key는 `tb_todos.study_id`에 있고, 이 값을 변경하는 java 필드는 `todoentity.study`입니다. 따라서 todo 쪽이 연관관계의 주인이 됩니다.\n[java]\n@manytoone\n@joincolumn(name = \"study_id\")\nprivate studyentity study;\n연관관계의 주인은 더 중요한 객체라는 뜻이 아닙니다. **어느 필드의 변경이 db 외래 키 값에 반영되는가**를 나타내는 jpa 매핑 개념입니다.\n## `fetchtype.lazy`\n[java]\n@manytoone(fetch = fetchtype.lazy)\ntodo를 조회할 때 study 정보가 항상 필요하지 않을 수 있습니다. lazy는 연관된 study를 실제로 접근할 때 조회하도록 요청하는 전략입니다.\nlazy 관계에서는 todo 목록을 조회할 때 우선 todo 데이터를 가져오고, 코드에서 실제 study 정보에 접근하는 시점에 study 조회가 추가될 수 있습니다.\njakarta persistence에서 lazy는 provider에 대한 힌트입니다. 실제 sql은 조회 방식, 트랜잭션과 영속성 컨텍스트 상태에 따라 달라질 수 있으므로 sql 로그로 확인합니다.\n### 지연 로딩의 주의점\n트랜잭션 밖에서 아직 로딩되지 않은 연관 객체에 접근하면 문제가 발생할 수 있습니다. 또한 목록의 각 todo마다 study를 따로 조회하면 n+1 문제가 생길 수 있습니다.\n이번 chapter에서는 lazy의 기본 동작을 확인하고, fetch join과 n+1 최적화는 이후 심화 주제로 남깁니다.\n## study에서 todo 목록 보기\n기능상 study 객체에서도 todo 목록이 필요하다면 반대 방향을 추가합니다.\n[java]\n@onetomany(\n        mappedby = \"study\",\n        cascade = cascadetype.all,\n        orphanremoval = true\n)\nprivate list<todoentity> todos = new arraylist<>();\n### `mappedby = \"study\"`\n`mappedby`에는 db 컬럼명인 `study_id`가 아니라 관계를 소유하는 **java 필드명**을 작성합니다.\n[java]\n// todoentity\nprivate studyentity study;\n`mappedby = \"study\"`는 `todoentity.study` 필드가 foreign key 관계를 관리한다는 뜻입니다.\nstudy의 `todos` 컬렉션은 관계의 반대쪽이며, 자체적으로 별도의 fk를 만들지 않습니다.\n### 양방향 관계가 항상 필요한 것은 아니다\ntodo에서 study만 참조하는 **단방향 관계**만으로도 foreign key 저장과 todo api 구현은 가능합니다.\nstudy에서 todo 목록을 객체 그래프로 탐색해야 할 실제 요구가 있을 때 `@onetomany`를 추가합니다. 양방향 관계는 편리하지만 양쪽 객체 상태를 맞춰야 하고 직렬화와 조회가 복잡해질 수 있습니다.\n## cascade와 orphanremoval\n### cascade\n[java]\ncascade = cascadetype.all\n부모 entity에 수행한 영속성 작업을 연결된 자식에게 전파할 수 있습니다.\n1. study 삭제\n2. 연결된 todo 삭제 전파 가능\n`all`은 저장, 수정, 삭제 등 여러 작업을 모두 전파하므로 study와 todo의 생명주기가 실제로 함께 움직일 때 사용해야 합니다.\n### orphanremoval\n[java]\norphanremoval = true\n부모 컬렉션에서 제거되어 관계를 잃은 자식을 삭제 대상으로 처리합니다.\n1. study.todos에서 todo 제거\n2. 더 이상 부모와 연결되지 않음\n3. delete 대상\n두 설정은 같지 않습니다.\n- **cascade**\n- 부모에게 한 영속성 작업을 자식에게 전파\n- **`orphanremoval`**\n- 관계에서 떨어진 자식을 삭제\n## todo 생성\n## createtodorequest 작성\n[java]\n@getter\n@noargsconstructor\npublic class createtodorequest {\n\n    @notblank(message = \"todo 내용은 필수입니다.\")\n    private string content;\n}\n요청:\n[javascript]\npost /api/v1/studies/1/todos\ncontent-type: application/json\n[json]\n{\n  \"content\": \"jpa 연관관계 복습\"\n}\n## todo 생성자\n[java]\npublic todoentity(\n        studyentity study,\n        createtodorequest request\n) {\n    this.study = study;\n    this.content = request.getcontent();\n    this.status = todostatus.pending;\n}\n새 todo의 초기 상태는 항상 `pending`이라는 생성 규칙을 entity에 둡니다.\n- **클라이언트가 status를 임의로 전달**\n- 허용하지 않음\n- **서버의 생성 규칙**\n- pending으로 시작\n이는 단순 필드 복사보다 도메인 규칙이 포함된 생성입니다.\n## todorepository 작성\n[java]\npublic interface todorepository\n        extends jparepository<todoentity, long> {\n\n    list<todoentity> findallbystudyidorderbyidasc(\n            long studyid\n    );\n\n    optional<todoentity> findbyidandstudyid(\n            long todoid,\n            long studyid\n    );\n}\n## query method 이름 해석하기\n[java]\nfindallbystudyidorderbyidasc\n의미 단위로 나눕니다.\n- **`findall`**\n- 여러 건 조회\n- **`bystudyid`**\n- `todoentity.study.id`가 전달값과 같음\n- **`orderbyidasc`**\n- todo id 오름차순 정렬\nspring data jpa가 메서드 이름을 분석해 쿼리를 생성합니다.\n[java]\nfindbyidandstudyid(todoid, studyid)\n- `id = todoid`\n- `and study.id = studyid`\n이 메서드는 todo id만 맞는 것이 아니라 요청 url의 study에도 실제로 속하는지 함께 확인합니다.\n## todoservice의 의존성\n[java]\n@service\n@requiredargsconstructor\n@transactional(readonly = true)\npublic class todoservice {\n\n    private final todorepository todorepository;\n    private final studyrepository studyrepository;\n}\ntodo를 저장하려면 대상 study가 실제로 존재해야 합니다. 따라서 todoservice는 두 repository를 사용합니다.\n- **`studyrepository`**\n- 부모 study 존재 확인\n- **`todorepository`**\n- todo 조회와 저장\n이 지점에서 service가 단순 repository 전달자가 아니라 여러 데이터 접근 작업을 하나의 기능 흐름으로 조합한다는 점을 확인할 수 있습니다.\n## todo 저장 흐름\n[java]\n@transactional\npublic long save(\n        long studyid,\n        createtodorequest request\n) {\n    optional<studyentity> studyoptional =\n            studyrepository.findbyid(studyid);\n\n    if (studyoptional.isempty()) {\n        throw new illegalargumentexception(\n                \"스터디가 존재하지 않습니다.\"\n        );\n    }\n\n    studyentity study = studyoptional.get();\n    todoentity todo = new todoentity(study, request);\n\n    return todorepository.save(todo).getid();\n}\n처리 순서:\n1. studyid로 study 조회\n2. 존재하지 않으면 실패\n3. study 객체를 todo 생성자에 전달\n4. `todo.study` 관계 설정\n5. `save()`\n6. tb_todos에 insert\n7. study_id에 study pk 저장\ndb의 fk 제약이 마지막 방어선을 제공하지만, service에서 먼저 부모 존재 여부를 확인하면 api 의미에 맞는 오류를 만들 수 있습니다.\n## todocontroller 생성 endpoint\n[java]\n@restcontroller\n@requestmapping(\"/api/v1/studies/{studyid}/todos\")\n@requiredargsconstructor\npublic class todocontroller {\n\n    private final todoservice todoservice;\n\n    @postmapping\n    public responseentity<void> create(\n            @pathvariable long studyid,\n            @requestbody @valid createtodorequest request\n    ) {\n        todoservice.save(studyid, request);\n        return responseentity\n                .status(httpstatus.created)\n                .build();\n    }\n}\n클래스 경로의 `{studyid}`도 각 메서드에서 `@pathvariable`로 받을 수 있습니다.\n## todo 조회\n## 목록 조회\n[java]\npublic list<todoresponse> findall(long studyid) {\n    findstudyorthrow(studyid);\n\n    list<todoentity> todos =\n            todorepository.findallbystudyidorderbyidasc(\n                    studyid\n            );\n\n    list<todoresponse> responses = new arraylist<>();\n\n    for (todoentity todo : todos) {\n        responses.add(todoresponse.from(todo));\n    }\n\n    return responses;\n}\n부모 study가 존재하지만 todo가 하나도 없다면 정상 결과는 빈 배열입니다.\n[json]\n[]\n존재하지 않는 study와 todo가 없는 study를 구분할지 여부는 api 정책입니다. 현재 샘플은 study 존재를 먼저 확인합니다.\n## 상세 조회\n[java]\npublic todoresponse findbyid(\n        long studyid,\n        long todoid\n) {\n    todoentity todo = findtodoorthrow(\n            studyid,\n            todoid\n    );\n\n    return todoresponse.from(todo);\n}\ntodo id만 조회하지 않고 study id까지 함께 조건에 넣습니다.\n- `get /studies/1/todos/10`\n- **확인 조건**\n- todo 10이 존재하는가?\n- todo 10이 study 1에 속하는가?\n그렇지 않으면 다른 study의 todo를 잘못된 url로 접근할 수 있습니다.\n## todo 수정·상태 변경·삭제\n## 내용 수정\n[java]\n@transactional\npublic void update(\n        long studyid,\n        long todoid,\n        updatetodorequest request\n) {\n    todoentity todo = findtodoorthrow(\n            studyid,\n            todoid\n    );\n\n    todo.update(request);\n}\n[java]\npublic void update(updatetodorequest request) {\n    this.content = request.getcontent();\n}\n트랜잭션 안에서 관리 중인 entity를 변경하므로 dirty checking으로 update가 실행됩니다.\n## 상태만 변경하기\n[java]\n@patchmapping(\"/{todoid}/status\")\n전체 todo 표현이 아니라 `status` 한 필드만 바꾸므로 patch를 사용합니다.\n[json]\n{\n  \"status\": \"done\"\n}\n[java]\npublic void updatestatus(todostatus status) {\n    this.status = status;\n}\n잘못된 enum 문자열이 들어오면 json 역직렬화 단계에서 실패할 수 있습니다. chapter 04에서 이런 입력 오류도 공통 응답으로 다룰 수 있습니다.\n## 삭제\n[java]\n@transactional\npublic void delete(\n        long studyid,\n        long todoid\n) {\n    todoentity todo = findtodoorthrow(\n            studyid,\n            todoid\n    );\n\n    todorepository.delete(todo);\n}\n먼저 study와 todo의 관계를 확인한 뒤 실제 entity를 삭제합니다.\n## 반복되는 조회 로직 정리\n## `findstudyorthrow`\n상세 조회, 생성, 목록 조회 등에서 같은 존재 확인 코드가 반복된 뒤 helper로 분리합니다.\n[java]\nprivate studyentity findstudyorthrow(long studyid) {\n    optional<studyentity> studyoptional =\n            studyrepository.findbyid(studyid);\n\n    if (studyoptional.isempty()) {\n        throw new illegalargumentexception(\n                \"스터디가 존재하지 않습니다.\"\n        );\n    }\n\n    return studyoptional.get();\n}\n## `findtodoorthrow`\n[java]\nprivate todoentity findtodoorthrow(\n        long studyid,\n        long todoid\n) {\n    findstudyorthrow(studyid);\n\n    optional<todoentity> todooptional =\n            todorepository.findbyidandstudyid(\n                    todoid,\n                    studyid\n            );\n\n    if (todooptional.isempty()) {\n        throw new illegalargumentexception(\n                \"todo가 존재하지 않습니다.\"\n        );\n    }\n\n    return todooptional.get();\n}\n이름에 동작과 실패 조건이 드러납니다.\n- **`findstudyorthrow`**\n- 찾고, 없으면 예외\n- **`resolvestudy`**\n- 무엇을 해결하는지 모호함\nhelper는 줄 수를 줄이기 위해 미리 만드는 것이 아니라, 같은 의미의 로직이 실제로 반복된 뒤 추출합니다.\n## 전체 요청 흐름\n### todo 생성\n1. `post /studies/1/todos`\n2. json을 createtodorequest로 변환\n3. validation\n4. study 조회\n5. `todoentity(study, request)`\n6. todo 저장\n7. `study_id = 1 insert`\n8. `201 created`\n### 상태 변경\n1. `patch /studies/1/todos/10/status`\n2. studyid와 todoid 확인\n3. todo 조회\n4. enum 상태 변경\n5. dirty checking\n6. update\n7. `204 no content`\n## 직접 확인하기\n### 존재하지 않는 study에 todo 생성\n[javascript]\npost /api/v1/studies/999999/todos\nservice 검증과 db fk 중 어느 단계에서 실패하는지 확인합니다.\n### 다른 study의 todo 접근\ntodo 10이 study 1에 속한다고 가정합니다.\n[javascript]\nget /api/v1/studies/2/todos/10\n`findbyid(todoid)`만 사용할 때와 `findbyidandstudyid()`를 사용할 때 결과를 비교합니다.\n### `mappedby`에 컬럼명 작성\n[java]\nmappedby = \"study_id\"\n애플리케이션 시작 오류를 확인한 뒤 java 필드명 `study`로 되돌립니다.\n### lazy sql 확인\ntodo만 조회할 때와 `todo.getstudy().gettitle()`에 접근할 때 sql 로그를 비교합니다.\n### enum ordinal 위험 확인\n테스트 db에서 enum 순서를 바꿨을 때 숫자 저장 데이터의 의미가 어떻게 달라질 수 있는지 분석합니다. 실습 후 `string`으로 되돌립니다.\n### study 삭제와 cascade\n연결된 todo가 있는 study를 삭제하고 실행되는 delete sql과 db 결과를 확인합니다. `cascade = all`, `orphanremoval`, db fk의 삭제 정책이 각각 어떤 역할을 하는지 구분합니다.\n## 학습 확인\n- study와 todo 테이블의 pk/fk를 직접 그릴 수 있습니다.\n- `@manytoone`과 `@onetomany`를 db 관계 방향으로 설명할 수 있습니다.\n- 연관관계의 주인이 fk 관리 주체라는 사실을 설명할 수 있습니다.\n- `mappedby`에 java 필드명을 쓰는 이유를 설명할 수 있습니다.\n- lazy, cascade, orphanremoval을 같은 개념으로 혼동하지 않습니다.\n- query method 이름을 조건과 정렬로 분해할 수 있습니다.\n- `studyid`와 `todoid`를 함께 조회해야 하는 이유를 설명할 수 있습니다.\n## 다음 챕터\n현재는 존재하지 않는 study와 todo에 `illegalargumentexception`을 사용하고, controller마다 서로 다른 형식으로 응답합니다. chapter 04에서는 java 제네릭과 예외 상속을 바탕으로 공통 성공 응답, 도메인 예외와 전역 예외 처리를 만듭니다.\n## 공식 참고 문서\n- [jakarta persistence manytoone](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/manytoone)\n- [jakarta persistence onetomany](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/onetomany)\n- [jakarta persistence joincolumn](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/joincolumn)\n- [jakarta persistence enumerated](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/enumerated)\n- [spring data query methods](https://docs.spring.io/spring-data/commons/reference/repositories/query-methods.html)\n[db 관계와 jpa 연관관계](study-builder://page/spring-chapter-03-relations)"
  },
  {
    "id": "spring-chapter-03-relations",
    "bookId": "spring",
    "title": "DB 관계와 JPA 연관관계",
    "blocks": [
      {
        "id": "spring-chapter-03-relations-block-001",
        "kind": "paragraph",
        "content": "Chapter 03에서는 `@ManyToOne`, `@OneToMany` 같은 처음 보는 애너테이션이 등장합니다. DB의 관계를 이해하지 않은 상태에서 이 코드부터 외우면 어느 쪽에 무엇을 붙여야 하는지 계속 헷갈릴 수 있습니다.\n먼저 Study 한 개에 Todo 여러 개가 들어가는 상황을 테이블로 표현해봅시다. Todo 테이블의 `study_id`가 무엇을 가리키는지 이해한 뒤 같은 관계를 Java Entity로 옮깁니다.\n먼저 DB의 Foreign Key를 이해하고, 같은 관계를 Study 기준의 `1:N`과 Todo 기준의 `N:1`로 읽습니다. 그다음 `TodoEntity`에서 Study를 참조하도록 `@ManyToOne`과 `@JoinColumn`을 적용하고, 실제 기능에서 필요할 때 `StudyEntity`에 `@OneToMany`를 추가합니다.\n애너테이션 자체보다 **외래 키가 어느 테이블에 존재하는가**를 먼저 확인하는 것이 중요합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-002",
        "kind": "heading",
        "content": "## 학습 목표",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-003",
        "kind": "paragraph",
        "content": "다음 질문에 답할 수 있어야 합니다.\n> Todo 테이블에 `study_id`가 필요한 이유는 무엇이며, 왜 `TodoEntity.study`에 `@ManyToOne`과 `@JoinColumn`을 작성하는가?",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-004",
        "kind": "heading",
        "content": "## 1. 데이터 사이의 관계",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-005",
        "kind": "paragraph",
        "content": "Study 한 개에는 Todo가 여러 개 들어갈 수 있습니다.\n예를 들어 Study 한 개에 Todo 1, Todo 2, Todo 3이 모두 속할 수 있습니다.\n이 관계를 1:N 관계라고 부릅니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-006",
        "kind": "table",
        "content": "관계를 읽는 기준\t관계 이름\nStudy 한 개에서 여러 Todo를 바라봄\t`OneToMany`, 1:N\n여러 Todo에서 Study 한 개를 바라봄\t`ManyToOne`, N:1",
        "type": "table"
      },
      {
        "id": "spring-chapter-03-relations-block-007",
        "kind": "paragraph",
        "content": "같은 관계를 어느 방향에서 읽는지에 따라 이름이 달라집니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-008",
        "kind": "heading",
        "content": "## 2. 두 테이블로 저장하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-009",
        "kind": "paragraph",
        "content": "Study와 Todo를 각각 테이블로 저장합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-010",
        "kind": "table",
        "content": "id\ttitle\t\n---:\t---\t\n1\tSpring 스터디\t\nid\tstudy_id\tcontent\n---:\t---:\t---\n10\t1\tEntity 작성\n11\t1\tRepository 작성",
        "type": "table"
      },
      {
        "id": "spring-chapter-03-relations-block-011",
        "kind": "paragraph",
        "content": "`tb_todos.study_id = 1`은 이 Todo가 `tb_studies.id = 1`인 Study에 속한다는 뜻입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-012",
        "kind": "heading",
        "content": "## 3. Foreign Key",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-013",
        "kind": "paragraph",
        "content": "Foreign Key, 외래 키는 다른 테이블의 행을 참조하는 컬럼입니다.\n`tb_todos.study_id`는 `tb_studies.id`를 참조합니다.\n외래 키 제약 조건을 사용하면 존재하지 않는 Study ID를 참조하는 Todo가 저장되지 않도록 데이터의 일관성을 지킬 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-014",
        "kind": "table",
        "content": "전달한 `study_id`\t결과\n실제 존재하는 `1`\tTodo를 저장할 수 있습니다.\n존재하지 않는 `999`\tForeign Key 제약 조건을 위반합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-03-relations-block-015",
        "kind": "heading",
        "content": "## 4. Todo에서 Study를 표현하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-016",
        "kind": "code",
        "content": "[java]\n@ManyToOne(fetch = FetchType.LAZY)\n@JoinColumn(name = \"study_id\", nullable = false)\nprivate StudyEntity study;",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-relations-block-017",
        "kind": "heading",
        "content": "### `@ManyToOne`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-018",
        "kind": "paragraph",
        "content": "여러 Todo가 하나의 Study를 참조한다는 관계를 표현합니다.\n`@ManyToOne`은 여러 Todo가 Study 한 개를 참조하는 관계를 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-019",
        "kind": "heading",
        "content": "### `@JoinColumn`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-020",
        "kind": "paragraph",
        "content": "관계를 저장할 외래 키 컬럼을 지정합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-021",
        "kind": "code",
        "content": "[java]\n@JoinColumn(name = \"study_id\")",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-relations-block-022",
        "kind": "paragraph",
        "content": "Java의 `TodoEntity.study` 필드는 DB의 `tb_todos.study_id` 컬럼과 연결됩니다.\n`nullable = false`는 Study가 없는 Todo를 저장하지 않겠다는 뜻입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-023",
        "kind": "heading",
        "content": "## 5. 연관관계의 주인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-024",
        "kind": "paragraph",
        "content": "JPA에서 양방향 관계에는 DB 관계 변경을 실제로 반영하는 쪽이 필요합니다. 이를 연관관계의 주인이라고 부릅니다.\nStudy-Todo 관계에서는 외래 키 `study_id`가 Todo 테이블에 있습니다.\n외래 키가 `tb_todos.study_id`에 존재하므로 이 값을 관리하는 `TodoEntity.study`가 관계를 저장하는 쪽입니다.\nTodo 쪽이 연관관계의 주인입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-025",
        "kind": "code",
        "content": "[java]\n@ManyToOne\n@JoinColumn(name = \"study_id\")\nprivate StudyEntity study;",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-relations-block-026",
        "kind": "heading",
        "content": "## 6. Study에서 Todo 목록 보기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-027",
        "kind": "code",
        "content": "[java]\n@OneToMany(\n        mappedBy = \"study\",\n        cascade = CascadeType.ALL,\n        orphanRemoval = true\n)\nprivate List<TodoEntity> todos = new ArrayList<>();",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-relations-block-028",
        "kind": "heading",
        "content": "### `@OneToMany`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-029",
        "kind": "paragraph",
        "content": "Study 한 개에 Todo 여러 개가 연결된다는 방향을 표현합니다.\n`@OneToMany`는 Study 한 개에서 연결된 Todo 여러 개를 바라보는 방향을 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-030",
        "kind": "heading",
        "content": "### `mappedBy = \"study\"`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-031",
        "kind": "paragraph",
        "content": "TodoEntity 안에서 관계를 소유하는 필드 이름이 `study`라는 뜻입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-032",
        "kind": "code",
        "content": "[java]\nprivate StudyEntity study;",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-relations-block-033",
        "kind": "paragraph",
        "content": "`mappedBy`에는 DB 컬럼명인 `study_id`가 아니라 **Java 필드명 ****`study`**를 작성합니다.\nStudy 쪽은 외래 키를 직접 관리하지 않는 반대편입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-034",
        "kind": "heading",
        "content": "## 7. 단방향과 양방향",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-035",
        "kind": "paragraph",
        "content": "Todo에서 Study만 참조해도 DB 관계는 저장할 수 있습니다.\nTodo에서 Study만 참조하는 형태를 단방향 관계라고 합니다.\nStudy에서도 Todo 목록에 접근하고 싶다면 양방향으로 구성할 수 있습니다.\nStudy에서도 Todo 목록을 참조하게 만들면 양쪽 객체가 서로를 탐색할 수 있는 양방향 관계가 됩니다.\n양방향 관계가 항상 필요한 것은 아닙니다. 두 방향 모두 실제 기능에서 필요할 때만 추가합니다. 관계가 많아질수록 객체 상태를 양쪽에서 맞춰야 하고 조회 동작도 복잡해질 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-036",
        "kind": "heading",
        "content": "## 8. `FetchType.LAZY`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-037",
        "kind": "code",
        "content": "[java]\n@ManyToOne(fetch = FetchType.LAZY)",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-relations-block-038",
        "kind": "paragraph",
        "content": "LAZY는 Todo를 조회할 때 연관된 Study 데이터를 즉시 모두 가져오기보다, 실제로 Study가 필요할 때 조회하도록 요청하는 방식입니다.\n입문 단계에서는 다음처럼 이해하면 됩니다.\nLAZY 관계에서는 우선 Todo만 조회하고, 이후 `todo.getStudy()`의 실제 정보가 필요해지는 시점에 Study 조회가 추가될 수 있습니다.\nLAZY는 JPA 구현체에 대한 힌트이며 실제 SQL은 영속성 컨텍스트와 조회 방식에 따라 달라질 수 있습니다. N+1과 Fetch Join은 뒤에서 별도 주제로 다룹니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-039",
        "kind": "heading",
        "content": "## 9. Cascade",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-040",
        "kind": "code",
        "content": "[java]\ncascade = CascadeType.ALL",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-relations-block-041",
        "kind": "paragraph",
        "content": "부모 Entity에 수행한 영속성 작업을 연결된 자식 Entity에도 전파하는 설정입니다.\n예를 들어 Study 삭제가 Todo 삭제로 이어질 수 있습니다.\n하지만 `ALL`은 저장·수정·삭제 등 여러 작업을 모두 전파하므로 관계의 생명주기가 정말 함께 움직일 때만 사용해야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-042",
        "kind": "heading",
        "content": "## 10. `orphanRemoval`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-043",
        "kind": "code",
        "content": "[java]\norphanRemoval = true",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-relations-block-044",
        "kind": "paragraph",
        "content": "부모의 컬렉션에서 제거되어 더 이상 부모와 연결되지 않은 자식 Entity를 삭제 대상으로 처리합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-045",
        "kind": "code",
        "content": "[java]\nstudy.getTodos().remove(todo);",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-relations-block-046",
        "kind": "paragraph",
        "content": "입문 단계에서는 다음처럼 구분합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-047",
        "kind": "table",
        "content": "설정\t역할\n`cascade`\t부모에게 수행한 영속성 작업을 자식에게 전파합니다.\n`orphanRemoval`\t부모와의 관계에서 떨어진 자식을 삭제 대상으로 처리합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-03-relations-block-048",
        "kind": "heading",
        "content": "## 11. 연관관계 편의 메서드",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-049",
        "kind": "paragraph",
        "content": "양방향 관계에서는 두 객체의 Java 상태도 함께 맞추는 편이 안전합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-050",
        "kind": "code",
        "content": "[java]\npublic void addTodo(TodoEntity todo) {\n    todos.add(todo);\n    todo.assignStudy(this);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-relations-block-051",
        "kind": "paragraph",
        "content": "현재 샘플이 생성자에서 Study를 전달하는 단순한 구조라면 처음부터 복잡한 편의 메서드를 추가하지 않아도 됩니다. 양쪽 상태가 실제로 어긋나는 문제가 발생할 때 도입합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-052",
        "kind": "heading",
        "content": "## 12. Enum 저장",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-053",
        "kind": "paragraph",
        "content": "Todo 상태는 정해진 값 중 하나입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-054",
        "kind": "code",
        "content": "[java]\npublic enum TodoStatus {\n    PENDING,\n    DONE\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-relations-block-055",
        "kind": "code",
        "content": "[java]\n@Enumerated(EnumType.STRING)\nprivate TodoStatus status;",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-relations-block-056",
        "kind": "paragraph",
        "content": "`EnumType.STRING`은 DB에 `PENDING`, `DONE` 같은 이름을 저장합니다.\n`ORDINAL`은 선언 순서인 0, 1처럼 저장하기 때문에 enum 순서를 바꾸면 기존 데이터의 의미가 달라질 위험이 있습니다. 교육자료에서는 `STRING`을 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-057",
        "kind": "heading",
        "content": "## 13. Query Method",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-058",
        "kind": "code",
        "content": "[java]\nList<TodoEntity> findAllByStudyIdOrderByIdAsc(Long studyId);",
        "type": "code"
      },
      {
        "id": "spring-chapter-03-relations-block-059",
        "kind": "paragraph",
        "content": "Spring Data는 메서드 이름을 분석해 Query를 만들 수 있습니다.\n`findAllByStudyIdOrderByIdAsc`는 `findAll`에서 여러 건 조회, `ByStudyId`에서 Study ID 조건 적용, `OrderByIdAsc`에서 ID 오름차순 정렬이라는 의미로 나누어 읽습니다.\n처음에는 이름을 길게 외우지 말고 오른쪽에서 의미 단위로 나누어 읽습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-060",
        "kind": "heading",
        "content": "## 14. 직접 실습 순서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-061",
        "kind": "paragraph",
        "content": "1. Study와 Todo 테이블 구조를 종이에 그립니다.\n2. `tb_todos.study_id`가 어떤 값을 참조하는지 화살표로 표시합니다.\n3. TodoEntity에 `@ManyToOne`과 `@JoinColumn`을 작성합니다.\n4. 애플리케이션을 실행해 생성된 외래 키 컬럼을 확인합니다.\n5. 존재하는 Study에 Todo를 저장합니다.\n6. 존재하지 않는 Study ID로 Todo 생성을 시도합니다.\n7. 필요할 때만 StudyEntity에 `@OneToMany(mappedBy = \"study\")`를 추가합니다.\n8. SQL 로그로 Todo 조회와 Study 접근 시점을 비교합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-062",
        "kind": "heading",
        "content": "## 이 단계에서 알아야 하는 범위",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-063",
        "kind": "heading",
        "content": "### 반드시 이해",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-064",
        "kind": "paragraph",
        "content": "- 1:N과 N:1은 같은 관계를 반대 방향에서 읽은 것\n- PK와 FK의 차이\n- 외래 키가 있는 Todo 쪽이 관계를 저장하는 쪽이라는 점\n- `@ManyToOne`, `@JoinColumn`, `@OneToMany`, `mappedBy`\n- `mappedBy`에는 Java 필드명을 작성한다는 점\n- `EnumType.STRING`",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-065",
        "kind": "heading",
        "content": "### 코드에서 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-066",
        "kind": "paragraph",
        "content": "- LAZY 조회 시점\n- cascade와 orphanRemoval\n- Query Method 이름 해석",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-067",
        "kind": "heading",
        "content": "### 나중에 학습",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-068",
        "kind": "paragraph",
        "content": "- N+1 문제와 Fetch Join\n- EntityGraph\n- 복합 연관관계\n- 연관관계 변경 감지 세부 동작\n- 고아 객체 삭제의 모든 제약 조건",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-03-relations-block-069",
        "kind": "heading",
        "content": "## 공식 참고 문서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-03-relations-block-070",
        "kind": "paragraph",
        "content": "- [MySQL Foreign Keys](https://dev.mysql.com/doc/refman/8.4/en/example-foreign-keys.html)\n- [Jakarta Persistence ManyToOne](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/manytoone)\n- [Jakarta Persistence OneToMany](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/onetomany)\n- [Jakarta Persistence Enumerated](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/enumerated)\n- [Spring Data Query Methods](https://docs.spring.io/spring-data/commons/reference/repositories/query-methods.html)",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "3a26e559a6508110aa08db06cbff0987",
    "sourceFile": "notion/chapter-03-jpa-relations.md",
    "chapterLabel": "Chapter 03 · 보충 개념",
    "objective": "Primary Key, Foreign Key와 JPA 연관관계의 차이를 예제로 이해합니다.",
    "readingMinutes": 20,
    "order": 41,
    "parentId": "spring-chapter-03",
    "practiceUnitIds": [],
    "readOnly": true,
    "kind": "course",
    "searchText": "db 관계와 jpa 연관관계\nprimary key, foreign key와 jpa 연관관계의 차이를 예제로 이해합니다.\nchapter 03에서는 `@manytoone`, `@onetomany` 같은 처음 보는 애너테이션이 등장합니다. db의 관계를 이해하지 않은 상태에서 이 코드부터 외우면 어느 쪽에 무엇을 붙여야 하는지 계속 헷갈릴 수 있습니다.\n먼저 study 한 개에 todo 여러 개가 들어가는 상황을 테이블로 표현해봅시다. todo 테이블의 `study_id`가 무엇을 가리키는지 이해한 뒤 같은 관계를 java entity로 옮깁니다.\n먼저 db의 foreign key를 이해하고, 같은 관계를 study 기준의 `1:n`과 todo 기준의 `n:1`로 읽습니다. 그다음 `todoentity`에서 study를 참조하도록 `@manytoone`과 `@joincolumn`을 적용하고, 실제 기능에서 필요할 때 `studyentity`에 `@onetomany`를 추가합니다.\n애너테이션 자체보다 **외래 키가 어느 테이블에 존재하는가**를 먼저 확인하는 것이 중요합니다.\n## 학습 목표\n다음 질문에 답할 수 있어야 합니다.\n> todo 테이블에 `study_id`가 필요한 이유는 무엇이며, 왜 `todoentity.study`에 `@manytoone`과 `@joincolumn`을 작성하는가?\n## 1. 데이터 사이의 관계\nstudy 한 개에는 todo가 여러 개 들어갈 수 있습니다.\n예를 들어 study 한 개에 todo 1, todo 2, todo 3이 모두 속할 수 있습니다.\n이 관계를 1:n 관계라고 부릅니다.\n관계를 읽는 기준\t관계 이름\nstudy 한 개에서 여러 todo를 바라봄\t`onetomany`, 1:n\n여러 todo에서 study 한 개를 바라봄\t`manytoone`, n:1\n같은 관계를 어느 방향에서 읽는지에 따라 이름이 달라집니다.\n## 2. 두 테이블로 저장하기\nstudy와 todo를 각각 테이블로 저장합니다.\nid\ttitle\t\n---:\t---\t\n1\tspring 스터디\t\nid\tstudy_id\tcontent\n---:\t---:\t---\n10\t1\tentity 작성\n11\t1\trepository 작성\n`tb_todos.study_id = 1`은 이 todo가 `tb_studies.id = 1`인 study에 속한다는 뜻입니다.\n## 3. foreign key\nforeign key, 외래 키는 다른 테이블의 행을 참조하는 컬럼입니다.\n`tb_todos.study_id`는 `tb_studies.id`를 참조합니다.\n외래 키 제약 조건을 사용하면 존재하지 않는 study id를 참조하는 todo가 저장되지 않도록 데이터의 일관성을 지킬 수 있습니다.\n전달한 `study_id`\t결과\n실제 존재하는 `1`\ttodo를 저장할 수 있습니다.\n존재하지 않는 `999`\tforeign key 제약 조건을 위반합니다.\n## 4. todo에서 study를 표현하기\n[java]\n@manytoone(fetch = fetchtype.lazy)\n@joincolumn(name = \"study_id\", nullable = false)\nprivate studyentity study;\n### `@manytoone`\n여러 todo가 하나의 study를 참조한다는 관계를 표현합니다.\n`@manytoone`은 여러 todo가 study 한 개를 참조하는 관계를 표현합니다.\n### `@joincolumn`\n관계를 저장할 외래 키 컬럼을 지정합니다.\n[java]\n@joincolumn(name = \"study_id\")\njava의 `todoentity.study` 필드는 db의 `tb_todos.study_id` 컬럼과 연결됩니다.\n`nullable = false`는 study가 없는 todo를 저장하지 않겠다는 뜻입니다.\n## 5. 연관관계의 주인\njpa에서 양방향 관계에는 db 관계 변경을 실제로 반영하는 쪽이 필요합니다. 이를 연관관계의 주인이라고 부릅니다.\nstudy-todo 관계에서는 외래 키 `study_id`가 todo 테이블에 있습니다.\n외래 키가 `tb_todos.study_id`에 존재하므로 이 값을 관리하는 `todoentity.study`가 관계를 저장하는 쪽입니다.\ntodo 쪽이 연관관계의 주인입니다.\n[java]\n@manytoone\n@joincolumn(name = \"study_id\")\nprivate studyentity study;\n## 6. study에서 todo 목록 보기\n[java]\n@onetomany(\n        mappedby = \"study\",\n        cascade = cascadetype.all,\n        orphanremoval = true\n)\nprivate list<todoentity> todos = new arraylist<>();\n### `@onetomany`\nstudy 한 개에 todo 여러 개가 연결된다는 방향을 표현합니다.\n`@onetomany`는 study 한 개에서 연결된 todo 여러 개를 바라보는 방향을 표현합니다.\n### `mappedby = \"study\"`\ntodoentity 안에서 관계를 소유하는 필드 이름이 `study`라는 뜻입니다.\n[java]\nprivate studyentity study;\n`mappedby`에는 db 컬럼명인 `study_id`가 아니라 **java 필드명 ****`study`**를 작성합니다.\nstudy 쪽은 외래 키를 직접 관리하지 않는 반대편입니다.\n## 7. 단방향과 양방향\ntodo에서 study만 참조해도 db 관계는 저장할 수 있습니다.\ntodo에서 study만 참조하는 형태를 단방향 관계라고 합니다.\nstudy에서도 todo 목록에 접근하고 싶다면 양방향으로 구성할 수 있습니다.\nstudy에서도 todo 목록을 참조하게 만들면 양쪽 객체가 서로를 탐색할 수 있는 양방향 관계가 됩니다.\n양방향 관계가 항상 필요한 것은 아닙니다. 두 방향 모두 실제 기능에서 필요할 때만 추가합니다. 관계가 많아질수록 객체 상태를 양쪽에서 맞춰야 하고 조회 동작도 복잡해질 수 있습니다.\n## 8. `fetchtype.lazy`\n[java]\n@manytoone(fetch = fetchtype.lazy)\nlazy는 todo를 조회할 때 연관된 study 데이터를 즉시 모두 가져오기보다, 실제로 study가 필요할 때 조회하도록 요청하는 방식입니다.\n입문 단계에서는 다음처럼 이해하면 됩니다.\nlazy 관계에서는 우선 todo만 조회하고, 이후 `todo.getstudy()`의 실제 정보가 필요해지는 시점에 study 조회가 추가될 수 있습니다.\nlazy는 jpa 구현체에 대한 힌트이며 실제 sql은 영속성 컨텍스트와 조회 방식에 따라 달라질 수 있습니다. n+1과 fetch join은 뒤에서 별도 주제로 다룹니다.\n## 9. cascade\n[java]\ncascade = cascadetype.all\n부모 entity에 수행한 영속성 작업을 연결된 자식 entity에도 전파하는 설정입니다.\n예를 들어 study 삭제가 todo 삭제로 이어질 수 있습니다.\n하지만 `all`은 저장·수정·삭제 등 여러 작업을 모두 전파하므로 관계의 생명주기가 정말 함께 움직일 때만 사용해야 합니다.\n## 10. `orphanremoval`\n[java]\norphanremoval = true\n부모의 컬렉션에서 제거되어 더 이상 부모와 연결되지 않은 자식 entity를 삭제 대상으로 처리합니다.\n[java]\nstudy.gettodos().remove(todo);\n입문 단계에서는 다음처럼 구분합니다.\n설정\t역할\n`cascade`\t부모에게 수행한 영속성 작업을 자식에게 전파합니다.\n`orphanremoval`\t부모와의 관계에서 떨어진 자식을 삭제 대상으로 처리합니다.\n## 11. 연관관계 편의 메서드\n양방향 관계에서는 두 객체의 java 상태도 함께 맞추는 편이 안전합니다.\n[java]\npublic void addtodo(todoentity todo) {\n    todos.add(todo);\n    todo.assignstudy(this);\n}\n현재 샘플이 생성자에서 study를 전달하는 단순한 구조라면 처음부터 복잡한 편의 메서드를 추가하지 않아도 됩니다. 양쪽 상태가 실제로 어긋나는 문제가 발생할 때 도입합니다.\n## 12. enum 저장\ntodo 상태는 정해진 값 중 하나입니다.\n[java]\npublic enum todostatus {\n    pending,\n    done\n}\n[java]\n@enumerated(enumtype.string)\nprivate todostatus status;\n`enumtype.string`은 db에 `pending`, `done` 같은 이름을 저장합니다.\n`ordinal`은 선언 순서인 0, 1처럼 저장하기 때문에 enum 순서를 바꾸면 기존 데이터의 의미가 달라질 위험이 있습니다. 교육자료에서는 `string`을 사용합니다.\n## 13. query method\n[java]\nlist<todoentity> findallbystudyidorderbyidasc(long studyid);\nspring data는 메서드 이름을 분석해 query를 만들 수 있습니다.\n`findallbystudyidorderbyidasc`는 `findall`에서 여러 건 조회, `bystudyid`에서 study id 조건 적용, `orderbyidasc`에서 id 오름차순 정렬이라는 의미로 나누어 읽습니다.\n처음에는 이름을 길게 외우지 말고 오른쪽에서 의미 단위로 나누어 읽습니다.\n## 14. 직접 실습 순서\n1. study와 todo 테이블 구조를 종이에 그립니다.\n2. `tb_todos.study_id`가 어떤 값을 참조하는지 화살표로 표시합니다.\n3. todoentity에 `@manytoone`과 `@joincolumn`을 작성합니다.\n4. 애플리케이션을 실행해 생성된 외래 키 컬럼을 확인합니다.\n5. 존재하는 study에 todo를 저장합니다.\n6. 존재하지 않는 study id로 todo 생성을 시도합니다.\n7. 필요할 때만 studyentity에 `@onetomany(mappedby = \"study\")`를 추가합니다.\n8. sql 로그로 todo 조회와 study 접근 시점을 비교합니다.\n## 이 단계에서 알아야 하는 범위\n### 반드시 이해\n- 1:n과 n:1은 같은 관계를 반대 방향에서 읽은 것\n- pk와 fk의 차이\n- 외래 키가 있는 todo 쪽이 관계를 저장하는 쪽이라는 점\n- `@manytoone`, `@joincolumn`, `@onetomany`, `mappedby`\n- `mappedby`에는 java 필드명을 작성한다는 점\n- `enumtype.string`\n### 코드에서 확인\n- lazy 조회 시점\n- cascade와 orphanremoval\n- query method 이름 해석\n### 나중에 학습\n- n+1 문제와 fetch join\n- entitygraph\n- 복합 연관관계\n- 연관관계 변경 감지 세부 동작\n- 고아 객체 삭제의 모든 제약 조건\n## 공식 참고 문서\n- [mysql foreign keys](https://dev.mysql.com/doc/refman/8.4/en/example-foreign-keys.html)\n- [jakarta persistence manytoone](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/manytoone)\n- [jakarta persistence onetomany](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/onetomany)\n- [jakarta persistence enumerated](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/enumerated)\n- [spring data query methods](https://docs.spring.io/spring-data/commons/reference/repositories/query-methods.html)"
  },
  {
    "id": "spring-chapter-04",
    "bookId": "spring",
    "title": "Chapter 04. 공통 응답과 전역 예외 처리",
    "blocks": [
      {
        "id": "spring-chapter-04-block-001",
        "kind": "paragraph",
        "content": "Chapter 03까지 진행하면서 기능은 많이 늘어났습니다. 그런데 존재하지 않는 스터디를 조회해보면 `IllegalArgumentException`이 발생하고, API마다 성공 응답의 형태도 제각각입니다.\n현재 목록 조회는 데이터 배열을 반환하고, 생성은 Body 없이 `201 Created`를 반환합니다. 반면 존재하지 않는 스터디를 조회하면 정리되지 않은 예외 응답이 발생합니다.\n기능 자체는 동작하지만 클라이언트 입장에서는 성공과 실패 응답을 매번 다른 방식으로 처리해야 합니다. Controller마다 `try-catch`를 작성하기 시작하면 정상적인 요청 처리 코드와 오류 처리 코드가 한곳에 섞이게 됩니다.\n이번 챕터에서는 이러한 문제를 직접 확인한 뒤 공통 응답과 전역 예외 처리를 추가해봅시다. 이 과정에서 Java의 Interface, 상속, 제네릭이 Spring 코드 안에서 실제로 어떻게 사용되는지도 함께 확인합니다.\n제네릭과 예외 상속이 아직 익숙하지 않다면 [제네릭·예외·enum 읽기](study-builder://page/spring-chapter-04-types)를 먼저 보고 시작하도록 합시다.\n> 완성 결과는 [`chapter/04-response-exception`](https://github.com/DUCAMI-10th/studymate-sample/tree/chapter/04-response-exception) 브랜치에서 확인할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-002",
        "kind": "heading",
        "content": "## 현재 코드의 문제부터 확인하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-003",
        "kind": "heading",
        "content": "### 문제 A — 성공 응답 모양이 서로 다르다",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-004",
        "kind": "table",
        "content": "API 종류\t현재 응답 형태\n목록 조회\tDTO 배열을 반환합니다.\n상세 조회\tDTO 객체를 반환합니다.\n생성\tBody 없이 `201 Created`를 반환합니다.\n수정·삭제\tBody 없이 `204 No Content`를 반환합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-04-block-005",
        "kind": "paragraph",
        "content": "HTTP 관점에서는 모두 가능한 설계입니다. 다만 이 프로젝트에서는 프론트엔드가 상태·메시지·데이터를 같은 구조로 읽도록 공통 응답을 도입합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-006",
        "kind": "heading",
        "content": "### 문제 B — 예외 의미가 약하다",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-007",
        "kind": "code",
        "content": "[java]\nthrow new IllegalArgumentException(\n        \"스터디가 존재하지 않습니다.\"\n);",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-008",
        "kind": "paragraph",
        "content": "문자열을 읽기 전에는 어떤 도메인의 어떤 실패인지 분명하지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-009",
        "kind": "code",
        "content": "[java]\nthrow new StudyNotFoundException();",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-010",
        "kind": "paragraph",
        "content": "사용자 정의 타입은 예외 이름 자체로 실패 상황을 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-011",
        "kind": "heading",
        "content": "### 문제 C — 예외와 HTTP 상태 코드가 연결되지 않는다",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-012",
        "kind": "paragraph",
        "content": "`IllegalArgumentException`을 던졌다고 자동으로 `404 Not Found`가 되지 않습니다.\n현재는 Service에서 예외가 발생해도 이를 어떤 HTTP 상태와 응답으로 표현할지 별도 규칙이 없습니다. 따라서 기본 `500` 또는 프레임워크의 기본 오류 응답으로 처리될 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-013",
        "kind": "heading",
        "content": "### 문제 D — Controller마다 try-catch를 쓰고 싶어진다",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-014",
        "kind": "paragraph",
        "content": "다음 코드를 모든 Controller에 반복하면 HTTP 처리와 비즈니스 호출 코드가 섞입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-015",
        "kind": "code",
        "content": "[java]\ntry {\n    return ...;\n} catch (StudyNotFoundException exception) {\n    return ...;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-016",
        "kind": "paragraph",
        "content": "Spring MVC는 공통 예외 처리 기능을 제공하므로 이 반복을 제거할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-017",
        "kind": "heading",
        "content": "## 이번 챕터의 학습 순서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-018",
        "kind": "paragraph",
        "content": "1. 기존 실패 응답을 기록합니다.\n2. `StatusCode` Interface를 작성합니다.\n3. 도메인별 `StatusCode` enum을 작성합니다.\n4. `ApplicationException`을 작성합니다.\n5. Study·Todo 도메인 예외를 작성합니다.\n6. Service의 `IllegalArgumentException`을 교체합니다.\n7. `ErrorResponse`를 작성합니다.\n8. `GlobalExceptionHandler`를 작성합니다.\n9. Validation 오류 처리를 추가합니다.\n10. `ApiResponse<T>`를 작성합니다.\n11. Controller의 성공 응답을 변경합니다.\n12. 모든 정상·실패 API를 다시 실행합니다.\n예외 클래스, Handler와 공통 응답을 한꺼번에 복사하지 않습니다. 각 단계에서 무엇이 달라졌는지 응답을 비교합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-019",
        "kind": "heading",
        "content": "## 오류를 Java 타입으로 표현하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-020",
        "kind": "heading",
        "content": "## 상태 정보의 공통 계약",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-021",
        "kind": "code",
        "content": "[java]\npublic interface StatusCode {\n\n    HttpStatus getHttpStatus();\n\n    String getCode();\n\n    String getMessage();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-022",
        "kind": "paragraph",
        "content": "Study, Todo, User 오류가 서로 다른 enum에 있어도 Handler는 `StatusCode` 타입으로 동일하게 읽을 수 있습니다.\n`StudyStatusCode`, `TodoStatusCode`, `GlobalStatusCode`가 모두 `StatusCode` Interface를 구현하도록 만들어 Handler가 동일한 방식으로 상태 정보를 읽게 합니다.\nInterface는 “각 상태 코드 타입이 이 세 정보를 제공해야 한다”는 계약입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-023",
        "kind": "heading",
        "content": "## StudyStatusCode 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-024",
        "kind": "code",
        "content": "[java]\n@Getter\n@RequiredArgsConstructor\npublic enum StudyStatusCode implements StatusCode {\n\n    STUDY_NOT_FOUND(\n            HttpStatus.NOT_FOUND,\n            \"STUDY_404\",\n            \"스터디를 찾을 수 없습니다.\"\n    );\n\n    private final HttpStatus httpStatus;\n    private final String code;\n    private final String message;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-025",
        "kind": "paragraph",
        "content": "하나의 오류에 필요한 정보를 한곳에 모읍니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-026",
        "kind": "table",
        "content": "정보\t값\nHTTP 상태\t`404 Not Found`\n애플리케이션 오류 코드\t`STUDY_404`\n사용자 메시지\t`스터디를 찾을 수 없습니다.`",
        "type": "table"
      },
      {
        "id": "spring-chapter-04-block-027",
        "kind": "paragraph",
        "content": "`STUDY_404`는 HTTP 표준 코드가 아니라 이 프로젝트가 정의한 애플리케이션 오류 식별자입니다. 프론트엔드는 메시지 문자열보다 안정적인 코드를 기준으로 분기할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-028",
        "kind": "heading",
        "content": "## ApplicationException 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-029",
        "kind": "code",
        "content": "[java]\n@Getter\npublic class ApplicationException\n        extends RuntimeException {\n\n    private final StatusCode statusCode;\n\n    public ApplicationException(StatusCode statusCode) {\n        super(statusCode.getMessage());\n        this.statusCode = statusCode;\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-030",
        "kind": "paragraph",
        "content": "모든 도메인 예외가 공통 상태 정보를 갖게 합니다.\n`ApplicationException`은 `RuntimeException`을 상속하고, `StudyNotFoundException`, `TodoNotFoundException`, `EmailAlreadyExistsException` 같은 도메인 예외가 다시 `ApplicationException`을 상속합니다.\nSpring의 기본 트랜잭션 규칙에서는 일반적으로 `RuntimeException` 계열이 메서드 밖으로 전파되면 rollback 대상이 됩니다. 예외 처리와 트랜잭션은 별개 기능이지만, 실패를 나타내는 예외가 트랜잭션 결과에도 영향을 줄 수 있음을 기억합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-031",
        "kind": "heading",
        "content": "## 도메인 예외 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-032",
        "kind": "code",
        "content": "[java]\npublic class StudyNotFoundException\n        extends ApplicationException {\n\n    public StudyNotFoundException() {\n        super(StudyStatusCode.STUDY_NOT_FOUND);\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-033",
        "kind": "code",
        "content": "[java]\npublic class TodoNotFoundException\n        extends ApplicationException {\n\n    public TodoNotFoundException() {\n        super(TodoStatusCode.TODO_NOT_FOUND);\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-034",
        "kind": "paragraph",
        "content": "Service 코드를 바꿉니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-035",
        "kind": "code",
        "content": "[java]\nif (studyOptional.isEmpty()) {\n    throw new StudyNotFoundException();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-036",
        "kind": "paragraph",
        "content": "예외 타입이 도메인 언어가 됩니다.\nStudy를 찾지 못한 상황은 `StudyNotFoundException`, Todo를 찾지 못한 상황은 `TodoNotFoundException`으로 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-037",
        "kind": "heading",
        "content": "## 실패 응답 설계",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-038",
        "kind": "heading",
        "content": "## ErrorResponse 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-039",
        "kind": "code",
        "content": "[java]\n@Getter\npublic class ErrorResponse {\n\n    private final String code;\n    private final String message;\n    private final Map<String, String> details;\n    private final LocalDateTime timestamp;\n\n    public ErrorResponse(\n            String code,\n            String message,\n            Map<String, String> details,\n            LocalDateTime timestamp\n    ) {\n        this.code = code;\n        this.message = message;\n        this.details = details;\n        this.timestamp = timestamp;\n    }\n\n    public static ErrorResponse from(\n            StatusCode statusCode\n    ) {\n        return new ErrorResponse(\n                statusCode.getCode(),\n                statusCode.getMessage(),\n                null,\n                LocalDateTime.now()\n        );\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-040",
        "kind": "paragraph",
        "content": "예시:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-041",
        "kind": "code",
        "content": "[json]\n{\n  \"code\": \"STUDY_404\",\n  \"message\": \"스터디를 찾을 수 없습니다.\",\n  \"details\": null,\n  \"timestamp\": \"2026-07-22T13:30:00\"\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-042",
        "kind": "paragraph",
        "content": "각 필드의 책임은 다음과 같습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-043",
        "kind": "table",
        "content": "필드\t역할\n`code`\t프로그램이 오류 종류를 구분하는 코드\n`message`\t사람이 읽는 설명\n`details`\tValidation처럼 추가 정보가 필요한 오류\n`timestamp`\t응답 생성 시각",
        "type": "table"
      },
      {
        "id": "spring-chapter-04-block-044",
        "kind": "paragraph",
        "content": "`details == null`을 JSON에서 숨길지 그대로 보여 줄지는 응답 정책입니다. 숨기려면 Jackson의 `@JsonInclude` 같은 설정을 사용할 수 있지만, 이번 단계에서는 실제 응답이 문서 예시와 일치하는지 먼저 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-045",
        "kind": "heading",
        "content": "## Handler 없이 예외를 던져 보기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-046",
        "kind": "paragraph",
        "content": "도메인 예외로 교체했지만 Handler를 아직 만들지 않은 상태에서 `GET /api/v1/studies/999999` 요청을 보내봅니다.\n예외 이름은 명확해졌지만 HTTP 404 JSON 응답으로 자동 변환되지는 않습니다. Java에서 오류를 의미 있게 표현하는 것과 HTTP 응답 처리를 완성하는 것은 서로 다른 단계입니다.\n이 차이를 확인한 뒤 Handler를 추가합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-047",
        "kind": "heading",
        "content": "## 전역 예외 처리",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-048",
        "kind": "heading",
        "content": "## Spring MVC의 예외 처리 흐름",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-049",
        "kind": "paragraph",
        "content": "Controller 호출 과정에서 예외가 밖으로 전달되면 `DispatcherServlet` 수준의 예외 해결 과정이 시작됩니다.\nSpring MVC의 예외 처리는 다음 순서로 진행됩니다.\n1. Controller 또는 Service에서 예외가 발생합니다.\n2. 예외가 `DispatcherServlet`까지 전달됩니다.\n3. `HandlerExceptionResolver` 계열이 처리기를 탐색합니다.\n4. 알맞은 `@ExceptionHandler` 메서드를 선택합니다.\n5. Handler가 `ResponseEntity`를 반환합니다.\n6. 반환값이 JSON으로 직렬화됩니다.\n세부 Resolver 구현 이름을 외울 필요는 없지만, 예외 Handler도 Spring MVC 요청 처리 과정의 일부라는 점을 이해해야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-050",
        "kind": "heading",
        "content": "## `@RestControllerAdvice`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-051",
        "kind": "code",
        "content": "[java]\n@RestControllerAdvice\npublic class GlobalExceptionHandler {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-052",
        "kind": "paragraph",
        "content": "`@RestControllerAdvice`는 여러 Controller에 공통 적용되는 `@ControllerAdvice`와 Handler 반환값을 HTTP Body로 직렬화하는 `@ResponseBody`의 역할을 함께 가집니다.\n또한 Component 계열이므로 Component Scan을 통해 Spring Bean으로 등록됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-053",
        "kind": "heading",
        "content": "## ApplicationException 처리",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-054",
        "kind": "code",
        "content": "[java]\n@RestControllerAdvice\npublic class GlobalExceptionHandler {\n\n    @ExceptionHandler(ApplicationException.class)\n    public ResponseEntity<ErrorResponse>\n    handleApplicationException(\n            ApplicationException exception\n    ) {\n        StatusCode statusCode =\n                exception.getStatusCode();\n\n        ErrorResponse response =\n                ErrorResponse.from(statusCode);\n\n        return ResponseEntity\n                .status(statusCode.getHttpStatus())\n                .body(response);\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-055",
        "kind": "paragraph",
        "content": "처리 흐름:\n`StudyNotFoundException`이 발생하면 `ApplicationException` 처리 메서드가 선택됩니다. Handler는 `StudyStatusCode`를 읽어 `ErrorResponse`를 만들고 `404 Not Found`로 반환합니다.\nHandler는 구체적인 Service를 알지 않습니다. 예외가 가진 `StatusCode` 계약만 읽습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-056",
        "kind": "heading",
        "content": "## 왜 Controller마다 try-catch가 필요 없는가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-057",
        "kind": "table",
        "content": "구성 요소\t책임\nController\t요청을 받고 Service를 호출합니다.\nService\t기능을 처리하며 실패하면 의미 있는 예외를 발생시킵니다.\n`GlobalExceptionHandler`\t발생한 예외를 HTTP 오류 응답으로 변환합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-04-block-058",
        "kind": "paragraph",
        "content": "역할이 나뉘기 때문에 Controller의 정상 흐름이 간결하게 유지됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-059",
        "kind": "code",
        "content": "[java]\n@GetMapping(\"/{id}\")\npublic ResponseEntity<StudyResponse> findById(\n        @PathVariable Long id\n) {\n    return ResponseEntity.ok(\n            studyService.findById(id)\n    );\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-060",
        "kind": "heading",
        "content": "## Validation 실패 처리",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-061",
        "kind": "heading",
        "content": "## Validation 실패는 어떤 예외인가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-062",
        "kind": "paragraph",
        "content": "다음 요청은 `@NotBlank`를 통과하지 못합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-063",
        "kind": "code",
        "content": "[json]\n{\n  \"title\": \"   \",\n  \"content\": \"빈 제목\"\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-064",
        "kind": "paragraph",
        "content": "`@Valid @RequestBody` 검증이 실패하면 기본적으로 `MethodArgumentNotValidException`이 발생합니다.\n1. JSON 역직렬화\n2. Bean Validation\n3. 실패\n4. Controller 메서드 본문 실행 안 됨\n5. `MethodArgumentNotValidException`\n이 예외는 우리가 만든 `ApplicationException`의 하위 타입이 아니므로 별도 Handler가 필요합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-065",
        "kind": "heading",
        "content": "## 필드별 오류 수집",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-066",
        "kind": "code",
        "content": "[java]\n@ExceptionHandler(\n        MethodArgumentNotValidException.class\n)\npublic ResponseEntity<ErrorResponse>\nhandleValidationException(\n        MethodArgumentNotValidException exception\n) {\n    Map<String, String> details =\n            new LinkedHashMap<>();\n\n    for (FieldError fieldError\n            : exception.getBindingResult()\n                    .getFieldErrors()) {\n        details.put(\n                fieldError.getField(),\n                fieldError.getDefaultMessage()\n        );\n    }\n\n    ErrorResponse response = ErrorResponse.from(\n            GlobalStatusCode.INVALID_INPUT_VALUE,\n            details\n    );\n\n    return ResponseEntity\n            .badRequest()\n            .body(response);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-067",
        "kind": "paragraph",
        "content": "예시:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-068",
        "kind": "code",
        "content": "[json]\n{\n  \"code\": \"GLOBAL_400\",\n  \"message\": \"입력값이 올바르지 않습니다.\",\n  \"details\": {\n    \"title\": \"제목은 필수입니다.\"\n  },\n  \"timestamp\": \"2026-07-22T13:30:00\"\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-069",
        "kind": "paragraph",
        "content": "`LinkedHashMap`은 필드 오류를 입력 순서대로 유지하는 데 사용할 수 있습니다. 한 필드에 여러 제약이 실패하면 현재 Map 구조에서는 마지막 메시지가 남을 수 있습니다. 모든 메시지를 보존하려면 `Map<String, List<String>>` 구조를 고려할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-070",
        "kind": "heading",
        "content": "## 공통 성공 응답",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-071",
        "kind": "heading",
        "content": "## 공통 응답이 반드시 필요한가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-072",
        "kind": "paragraph",
        "content": "다음 두 설계는 모두 가능합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-073",
        "kind": "heading",
        "content": "### 직접 데이터 반환",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-074",
        "kind": "code",
        "content": "[json]\n{\n  \"id\": 1,\n  \"title\": \"Spring Boot 스터디\"\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-075",
        "kind": "heading",
        "content": "### 공통 Envelope 사용",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-076",
        "kind": "code",
        "content": "[json]\n{\n  \"status\": 200,\n  \"message\": \"스터디를 조회했습니다.\",\n  \"data\": {\n    \"id\": 1,\n    \"title\": \"Spring Boot 스터디\"\n  }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-077",
        "kind": "paragraph",
        "content": "공통 Envelope는 프로젝트 정책입니다. 모든 API가 반드시 사용해야 하는 Spring 규칙은 아닙니다. StudyMate에서는 프론트엔드와 테스트가 같은 구조로 응답을 읽도록 선택합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-078",
        "kind": "heading",
        "content": "## `ApiResponse<T>` 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-079",
        "kind": "code",
        "content": "[java]\npublic class ApiResponse<T> {\n\n    private final int status;\n    private final String message;\n    private final T data;\n\n    public ApiResponse(\n            int status,\n            String message,\n            T data\n    ) {\n        this.status = status;\n        this.message = message;\n        this.data = data;\n    }\n\n    public int getStatus() {\n        return status;\n    }\n\n    public String getMessage() {\n        return message;\n    }\n\n    public T getData() {\n        return data;\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-080",
        "kind": "paragraph",
        "content": "`T`는 API마다 다른 data 타입입니다.\n- **`ApiResponse<StudyResponse>`**\n- data가 StudyResponse\n- **`ApiResponse<List<StudySummaryResponse>>`**\n- data가 Study 목록\n- **`ApiResponse<Long>`**\n- data가 생성된 ID\n- **`ApiResponse<Void>`**\n- data가 없음",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-081",
        "kind": "heading",
        "content": "## 중첩 제네릭 읽기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-082",
        "kind": "code",
        "content": "[java]\nResponseEntity<\n        ApiResponse<\n                List<StudySummaryResponse>\n        >\n>",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-083",
        "kind": "paragraph",
        "content": "안쪽부터 읽습니다.\n- **`List<StudySummaryResponse>`**\n- Study 요약 목록\n- **`ApiResponse<List<...>>`**\n- 목록을 data로 가진 공통 응답\n- **`ResponseEntity<ApiResponse<...>>`**\n- 공통 응답을 HTTP Body로 가진 응답",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-084",
        "kind": "heading",
        "content": "## 정적 Factory Method",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-085",
        "kind": "code",
        "content": "[java]\npublic static <T>\nResponseEntity<ApiResponse<T>> ok(\n        String message,\n        T data\n) {\n    return of(\n            HttpStatus.OK,\n            message,\n            data\n    );\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-086",
        "kind": "code",
        "content": "[java]\npublic static <T>\nResponseEntity<ApiResponse<T>> created(\n        String message,\n        T data\n) {\n    return of(\n            HttpStatus.CREATED,\n            message,\n            data\n    );\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-087",
        "kind": "code",
        "content": "[java]\nprivate static <T>\nResponseEntity<ApiResponse<T>> of(\n        HttpStatus status,\n        String message,\n        T data\n) {\n    ApiResponse<T> response = new ApiResponse<>(\n            status.value(),\n            message,\n            data\n    );\n\n    return ResponseEntity\n            .status(status)\n            .body(response);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-088",
        "kind": "paragraph",
        "content": "Controller는 응답 생성의 세부 과정보다 의미를 읽기 쉽게 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-089",
        "kind": "code",
        "content": "[java]\nreturn ApiResponse.ok(\n        \"스터디 목록을 조회했습니다.\",\n        studyService.findAll()\n);",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-090",
        "kind": "heading",
        "content": "## HTTP 상태 코드와 Body의 status",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-091",
        "kind": "paragraph",
        "content": "공통 응답의 `status` 필드는 실제 HTTP 상태 코드를 대체하지 않습니다.\n- **HTTP Status Line**\n- 클라이언트와 프록시가 표준으로 해석\n- **JSON의 status 필드**\n- 애플리케이션 응답 데이터\n두 값은 일치해야 합니다.\n- HTTP 404\n- `Body status = 404`\nHTTP는 200인데 Body에만 404를 쓰는 설계는 피합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-092",
        "kind": "heading",
        "content": "## Controller 성공 응답 변경",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-093",
        "kind": "paragraph",
        "content": "목록:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-094",
        "kind": "code",
        "content": "[java]\n@GetMapping\npublic ResponseEntity<\n        ApiResponse<List<StudySummaryResponse>>\n> findAll() {\n    return ApiResponse.ok(\n            \"스터디 목록을 조회했습니다.\",\n            studyService.findAll()\n    );\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-095",
        "kind": "paragraph",
        "content": "생성:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-096",
        "kind": "code",
        "content": "[java]\n@PostMapping\npublic ResponseEntity<ApiResponse<Long>> create(\n        @RequestBody @Valid\n        CreateStudyRequest request\n) {\n    Long studyId = studyService.save(request);\n\n    return ApiResponse.created(\n            \"스터디를 등록했습니다.\",\n            studyId\n    );\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-097",
        "kind": "paragraph",
        "content": "Chapter 02에서 사용하지 않던 생성 ID를 이제 응답 데이터에 포함합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-098",
        "kind": "heading",
        "content": "## 204에서 200으로 바뀌는 이유",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-099",
        "kind": "paragraph",
        "content": "기존 수정·삭제는 Body가 없어서 204를 사용했습니다.\n- **`204 No Content`**\n- Body가 없어야 함\n공통 응답에 성공 메시지를 담으면 Body가 생기므로 200을 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-100",
        "kind": "code",
        "content": "[java]\nreturn ApiResponse.ok(\n        \"스터디를 수정했습니다.\"\n);",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-101",
        "kind": "code",
        "content": "[json]\n{\n  \"status\": 200,\n  \"message\": \"스터디를 수정했습니다.\",\n  \"data\": null\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-102",
        "kind": "paragraph",
        "content": "두 정책 중 하나를 일관되게 선택해야 합니다.\n- 204 + Body 없음\n- 또는\n- 200 + 공통 응답 Body",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-103",
        "kind": "heading",
        "content": "## 생성 메서드 애너테이션 점검",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-104",
        "kind": "paragraph",
        "content": "완성 브랜치와 비교할 때 다음 애너테이션이 빠지지 않았는지 반드시 확인합니다.\nStudy 생성:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-105",
        "kind": "code",
        "content": "[java]\n@RequestBody @Valid CreateStudyRequest request",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-106",
        "kind": "paragraph",
        "content": "Todo 생성:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-107",
        "kind": "code",
        "content": "[java]\n@PathVariable Long studyId,\n@RequestBody @Valid CreateTodoRequest request",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-108",
        "kind": "paragraph",
        "content": "- `@RequestBody`가 없으면 JSON Body 변환 흐름이 깨집니다.\n- `@Valid`가 없으면 DTO 제약이 실행되지 않습니다.\n- `@PathVariable`이 없으면 URL의 Study ID를 명시적으로 연결하지 못합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-109",
        "kind": "heading",
        "content": "## 직접 확인하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-110",
        "kind": "heading",
        "content": "### Handler 전후 비교",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-111",
        "kind": "paragraph",
        "content": "같은 존재하지 않는 ID 요청을 세 시점에 실행합니다.\n1. IllegalArgumentException 상태\n2. 사용자 정의 예외만 만든 상태\n3. GlobalExceptionHandler까지 연결한 상태\nJava 코드 의미와 HTTP 응답이 각각 언제 개선되는지 기록합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-112",
        "kind": "heading",
        "content": "### 구체적인 Handler와 넓은 Handler",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-113",
        "kind": "code",
        "content": "[java]\n@ExceptionHandler(Exception.class)",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-block-114",
        "kind": "paragraph",
        "content": "모든 예외를 한 메서드에서 잡는 경우와 도메인 예외·Validation 예외를 구분하는 경우를 비교합니다. 넓은 Handler는 예상하지 못한 버그까지 정상적인 도메인 오류처럼 숨길 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-115",
        "kind": "heading",
        "content": "### HTTP와 Body status 불일치",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-116",
        "kind": "paragraph",
        "content": "임시로 HTTP 200과 Body 404를 만들어 API 도구에서 어떻게 보이는지 확인한 뒤 되돌립니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-117",
        "kind": "heading",
        "content": "### 필드 오류 여러 개",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-118",
        "kind": "paragraph",
        "content": "이름과 내용에 여러 제약을 추가하고 동시에 실패시켜 `details`가 어떻게 구성되는지 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-119",
        "kind": "heading",
        "content": "### Controller try-catch",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-120",
        "kind": "paragraph",
        "content": "한 API에만 try-catch를 작성해 본 뒤 Global Handler와 중복되는 책임을 비교하고 제거합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-121",
        "kind": "heading",
        "content": "## 학습 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-122",
        "kind": "paragraph",
        "content": "- 공통 응답이 Spring 필수 규칙이 아니라 프로젝트 정책임을 설명할 수 있습니다.\n- `ApiResponse<T>`의 타입을 안쪽부터 읽을 수 있습니다.\n- 사용자 정의 예외와 상태 코드 enum의 역할을 구분할 수 있습니다.\n- 예외 상속을 이용해 공통 처리하는 원리를 설명할 수 있습니다.\n- `@RestControllerAdvice`가 Bean으로 등록되고 여러 Controller에 적용되는 흐름을 설명할 수 있습니다.\n- Validation 실패와 도메인 실패를 서로 다른 Handler에서 처리할 수 있습니다.\n- 실제 HTTP 상태 코드와 JSON 상태를 일치시킬 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-123",
        "kind": "heading",
        "content": "## 다음 챕터",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-124",
        "kind": "paragraph",
        "content": "Chapter 05에서는 User 도메인을 만들고 회원가입과 로그인을 구현합니다. 이 과정에서 `@Configuration`과 `@Bean`으로 외부 객체를 등록하고, Spring Security의 `PasswordEncoder`를 이용해 비밀번호를 단방향 변환한 뒤 검증합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-125",
        "kind": "heading",
        "content": "## 공식 참고 문서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-block-126",
        "kind": "paragraph",
        "content": "- [Spring MVC Exception Handling](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html)\n- [Spring MVC Controller Advice](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-advice.html)\n- [Spring MVC Request Body와 Validation](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html)\n- [Spring Framework Bean Validation](https://docs.spring.io/spring-framework/reference/core/validation/beanvalidation.html)\n- [Spring Transaction Rollback](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html)",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-block-127",
        "kind": "paragraph",
        "content": "[제네릭·예외·enum 읽기](study-builder://page/spring-chapter-04-types)",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "3a26e559a650816da3c9cd1aef6dea6f",
    "sourceFile": "notion/chapter-04.md",
    "chapterLabel": "Chapter 04",
    "objective": "도메인 예외를 일관된 HTTP 오류 응답으로 바꾸고 공통 성공 응답을 적용합니다.",
    "readingMinutes": 42,
    "order": 50,
    "parentId": "spring-course-overview",
    "practiceUnitIds": [
      "spring-practice-11",
      "spring-practice-12",
      "spring-practice-13"
    ],
    "readOnly": true,
    "kind": "course",
    "searchText": "chapter 04. 공통 응답과 전역 예외 처리\n도메인 예외를 일관된 http 오류 응답으로 바꾸고 공통 성공 응답을 적용합니다.\nchapter 03까지 진행하면서 기능은 많이 늘어났습니다. 그런데 존재하지 않는 스터디를 조회해보면 `illegalargumentexception`이 발생하고, api마다 성공 응답의 형태도 제각각입니다.\n현재 목록 조회는 데이터 배열을 반환하고, 생성은 body 없이 `201 created`를 반환합니다. 반면 존재하지 않는 스터디를 조회하면 정리되지 않은 예외 응답이 발생합니다.\n기능 자체는 동작하지만 클라이언트 입장에서는 성공과 실패 응답을 매번 다른 방식으로 처리해야 합니다. controller마다 `try-catch`를 작성하기 시작하면 정상적인 요청 처리 코드와 오류 처리 코드가 한곳에 섞이게 됩니다.\n이번 챕터에서는 이러한 문제를 직접 확인한 뒤 공통 응답과 전역 예외 처리를 추가해봅시다. 이 과정에서 java의 interface, 상속, 제네릭이 spring 코드 안에서 실제로 어떻게 사용되는지도 함께 확인합니다.\n제네릭과 예외 상속이 아직 익숙하지 않다면 [제네릭·예외·enum 읽기](study-builder://page/spring-chapter-04-types)를 먼저 보고 시작하도록 합시다.\n> 완성 결과는 [`chapter/04-response-exception`](https://github.com/ducami-10th/studymate-sample/tree/chapter/04-response-exception) 브랜치에서 확인할 수 있습니다.\n## 현재 코드의 문제부터 확인하기\n### 문제 a — 성공 응답 모양이 서로 다르다\napi 종류\t현재 응답 형태\n목록 조회\tdto 배열을 반환합니다.\n상세 조회\tdto 객체를 반환합니다.\n생성\tbody 없이 `201 created`를 반환합니다.\n수정·삭제\tbody 없이 `204 no content`를 반환합니다.\nhttp 관점에서는 모두 가능한 설계입니다. 다만 이 프로젝트에서는 프론트엔드가 상태·메시지·데이터를 같은 구조로 읽도록 공통 응답을 도입합니다.\n### 문제 b — 예외 의미가 약하다\n[java]\nthrow new illegalargumentexception(\n        \"스터디가 존재하지 않습니다.\"\n);\n문자열을 읽기 전에는 어떤 도메인의 어떤 실패인지 분명하지 않습니다.\n[java]\nthrow new studynotfoundexception();\n사용자 정의 타입은 예외 이름 자체로 실패 상황을 표현합니다.\n### 문제 c — 예외와 http 상태 코드가 연결되지 않는다\n`illegalargumentexception`을 던졌다고 자동으로 `404 not found`가 되지 않습니다.\n현재는 service에서 예외가 발생해도 이를 어떤 http 상태와 응답으로 표현할지 별도 규칙이 없습니다. 따라서 기본 `500` 또는 프레임워크의 기본 오류 응답으로 처리될 수 있습니다.\n### 문제 d — controller마다 try-catch를 쓰고 싶어진다\n다음 코드를 모든 controller에 반복하면 http 처리와 비즈니스 호출 코드가 섞입니다.\n[java]\ntry {\n    return ...;\n} catch (studynotfoundexception exception) {\n    return ...;\n}\nspring mvc는 공통 예외 처리 기능을 제공하므로 이 반복을 제거할 수 있습니다.\n## 이번 챕터의 학습 순서\n1. 기존 실패 응답을 기록합니다.\n2. `statuscode` interface를 작성합니다.\n3. 도메인별 `statuscode` enum을 작성합니다.\n4. `applicationexception`을 작성합니다.\n5. study·todo 도메인 예외를 작성합니다.\n6. service의 `illegalargumentexception`을 교체합니다.\n7. `errorresponse`를 작성합니다.\n8. `globalexceptionhandler`를 작성합니다.\n9. validation 오류 처리를 추가합니다.\n10. `apiresponse<t>`를 작성합니다.\n11. controller의 성공 응답을 변경합니다.\n12. 모든 정상·실패 api를 다시 실행합니다.\n예외 클래스, handler와 공통 응답을 한꺼번에 복사하지 않습니다. 각 단계에서 무엇이 달라졌는지 응답을 비교합니다.\n## 오류를 java 타입으로 표현하기\n## 상태 정보의 공통 계약\n[java]\npublic interface statuscode {\n\n    httpstatus gethttpstatus();\n\n    string getcode();\n\n    string getmessage();\n}\nstudy, todo, user 오류가 서로 다른 enum에 있어도 handler는 `statuscode` 타입으로 동일하게 읽을 수 있습니다.\n`studystatuscode`, `todostatuscode`, `globalstatuscode`가 모두 `statuscode` interface를 구현하도록 만들어 handler가 동일한 방식으로 상태 정보를 읽게 합니다.\ninterface는 “각 상태 코드 타입이 이 세 정보를 제공해야 한다”는 계약입니다.\n## studystatuscode 작성\n[java]\n@getter\n@requiredargsconstructor\npublic enum studystatuscode implements statuscode {\n\n    study_not_found(\n            httpstatus.not_found,\n            \"study_404\",\n            \"스터디를 찾을 수 없습니다.\"\n    );\n\n    private final httpstatus httpstatus;\n    private final string code;\n    private final string message;\n}\n하나의 오류에 필요한 정보를 한곳에 모읍니다.\n정보\t값\nhttp 상태\t`404 not found`\n애플리케이션 오류 코드\t`study_404`\n사용자 메시지\t`스터디를 찾을 수 없습니다.`\n`study_404`는 http 표준 코드가 아니라 이 프로젝트가 정의한 애플리케이션 오류 식별자입니다. 프론트엔드는 메시지 문자열보다 안정적인 코드를 기준으로 분기할 수 있습니다.\n## applicationexception 작성\n[java]\n@getter\npublic class applicationexception\n        extends runtimeexception {\n\n    private final statuscode statuscode;\n\n    public applicationexception(statuscode statuscode) {\n        super(statuscode.getmessage());\n        this.statuscode = statuscode;\n    }\n}\n모든 도메인 예외가 공통 상태 정보를 갖게 합니다.\n`applicationexception`은 `runtimeexception`을 상속하고, `studynotfoundexception`, `todonotfoundexception`, `emailalreadyexistsexception` 같은 도메인 예외가 다시 `applicationexception`을 상속합니다.\nspring의 기본 트랜잭션 규칙에서는 일반적으로 `runtimeexception` 계열이 메서드 밖으로 전파되면 rollback 대상이 됩니다. 예외 처리와 트랜잭션은 별개 기능이지만, 실패를 나타내는 예외가 트랜잭션 결과에도 영향을 줄 수 있음을 기억합니다.\n## 도메인 예외 작성\n[java]\npublic class studynotfoundexception\n        extends applicationexception {\n\n    public studynotfoundexception() {\n        super(studystatuscode.study_not_found);\n    }\n}\n[java]\npublic class todonotfoundexception\n        extends applicationexception {\n\n    public todonotfoundexception() {\n        super(todostatuscode.todo_not_found);\n    }\n}\nservice 코드를 바꿉니다.\n[java]\nif (studyoptional.isempty()) {\n    throw new studynotfoundexception();\n}\n예외 타입이 도메인 언어가 됩니다.\nstudy를 찾지 못한 상황은 `studynotfoundexception`, todo를 찾지 못한 상황은 `todonotfoundexception`으로 표현합니다.\n## 실패 응답 설계\n## errorresponse 작성\n[java]\n@getter\npublic class errorresponse {\n\n    private final string code;\n    private final string message;\n    private final map<string, string> details;\n    private final localdatetime timestamp;\n\n    public errorresponse(\n            string code,\n            string message,\n            map<string, string> details,\n            localdatetime timestamp\n    ) {\n        this.code = code;\n        this.message = message;\n        this.details = details;\n        this.timestamp = timestamp;\n    }\n\n    public static errorresponse from(\n            statuscode statuscode\n    ) {\n        return new errorresponse(\n                statuscode.getcode(),\n                statuscode.getmessage(),\n                null,\n                localdatetime.now()\n        );\n    }\n}\n예시:\n[json]\n{\n  \"code\": \"study_404\",\n  \"message\": \"스터디를 찾을 수 없습니다.\",\n  \"details\": null,\n  \"timestamp\": \"2026-07-22t13:30:00\"\n}\n각 필드의 책임은 다음과 같습니다.\n필드\t역할\n`code`\t프로그램이 오류 종류를 구분하는 코드\n`message`\t사람이 읽는 설명\n`details`\tvalidation처럼 추가 정보가 필요한 오류\n`timestamp`\t응답 생성 시각\n`details == null`을 json에서 숨길지 그대로 보여 줄지는 응답 정책입니다. 숨기려면 jackson의 `@jsoninclude` 같은 설정을 사용할 수 있지만, 이번 단계에서는 실제 응답이 문서 예시와 일치하는지 먼저 확인합니다.\n## handler 없이 예외를 던져 보기\n도메인 예외로 교체했지만 handler를 아직 만들지 않은 상태에서 `get /api/v1/studies/999999` 요청을 보내봅니다.\n예외 이름은 명확해졌지만 http 404 json 응답으로 자동 변환되지는 않습니다. java에서 오류를 의미 있게 표현하는 것과 http 응답 처리를 완성하는 것은 서로 다른 단계입니다.\n이 차이를 확인한 뒤 handler를 추가합니다.\n## 전역 예외 처리\n## spring mvc의 예외 처리 흐름\ncontroller 호출 과정에서 예외가 밖으로 전달되면 `dispatcherservlet` 수준의 예외 해결 과정이 시작됩니다.\nspring mvc의 예외 처리는 다음 순서로 진행됩니다.\n1. controller 또는 service에서 예외가 발생합니다.\n2. 예외가 `dispatcherservlet`까지 전달됩니다.\n3. `handlerexceptionresolver` 계열이 처리기를 탐색합니다.\n4. 알맞은 `@exceptionhandler` 메서드를 선택합니다.\n5. handler가 `responseentity`를 반환합니다.\n6. 반환값이 json으로 직렬화됩니다.\n세부 resolver 구현 이름을 외울 필요는 없지만, 예외 handler도 spring mvc 요청 처리 과정의 일부라는 점을 이해해야 합니다.\n## `@restcontrolleradvice`\n[java]\n@restcontrolleradvice\npublic class globalexceptionhandler {\n}\n`@restcontrolleradvice`는 여러 controller에 공통 적용되는 `@controlleradvice`와 handler 반환값을 http body로 직렬화하는 `@responsebody`의 역할을 함께 가집니다.\n또한 component 계열이므로 component scan을 통해 spring bean으로 등록됩니다.\n## applicationexception 처리\n[java]\n@restcontrolleradvice\npublic class globalexceptionhandler {\n\n    @exceptionhandler(applicationexception.class)\n    public responseentity<errorresponse>\n    handleapplicationexception(\n            applicationexception exception\n    ) {\n        statuscode statuscode =\n                exception.getstatuscode();\n\n        errorresponse response =\n                errorresponse.from(statuscode);\n\n        return responseentity\n                .status(statuscode.gethttpstatus())\n                .body(response);\n    }\n}\n처리 흐름:\n`studynotfoundexception`이 발생하면 `applicationexception` 처리 메서드가 선택됩니다. handler는 `studystatuscode`를 읽어 `errorresponse`를 만들고 `404 not found`로 반환합니다.\nhandler는 구체적인 service를 알지 않습니다. 예외가 가진 `statuscode` 계약만 읽습니다.\n## 왜 controller마다 try-catch가 필요 없는가\n구성 요소\t책임\ncontroller\t요청을 받고 service를 호출합니다.\nservice\t기능을 처리하며 실패하면 의미 있는 예외를 발생시킵니다.\n`globalexceptionhandler`\t발생한 예외를 http 오류 응답으로 변환합니다.\n역할이 나뉘기 때문에 controller의 정상 흐름이 간결하게 유지됩니다.\n[java]\n@getmapping(\"/{id}\")\npublic responseentity<studyresponse> findbyid(\n        @pathvariable long id\n) {\n    return responseentity.ok(\n            studyservice.findbyid(id)\n    );\n}\n## validation 실패 처리\n## validation 실패는 어떤 예외인가\n다음 요청은 `@notblank`를 통과하지 못합니다.\n[json]\n{\n  \"title\": \"   \",\n  \"content\": \"빈 제목\"\n}\n`@valid @requestbody` 검증이 실패하면 기본적으로 `methodargumentnotvalidexception`이 발생합니다.\n1. json 역직렬화\n2. bean validation\n3. 실패\n4. controller 메서드 본문 실행 안 됨\n5. `methodargumentnotvalidexception`\n이 예외는 우리가 만든 `applicationexception`의 하위 타입이 아니므로 별도 handler가 필요합니다.\n## 필드별 오류 수집\n[java]\n@exceptionhandler(\n        methodargumentnotvalidexception.class\n)\npublic responseentity<errorresponse>\nhandlevalidationexception(\n        methodargumentnotvalidexception exception\n) {\n    map<string, string> details =\n            new linkedhashmap<>();\n\n    for (fielderror fielderror\n            : exception.getbindingresult()\n                    .getfielderrors()) {\n        details.put(\n                fielderror.getfield(),\n                fielderror.getdefaultmessage()\n        );\n    }\n\n    errorresponse response = errorresponse.from(\n            globalstatuscode.invalid_input_value,\n            details\n    );\n\n    return responseentity\n            .badrequest()\n            .body(response);\n}\n예시:\n[json]\n{\n  \"code\": \"global_400\",\n  \"message\": \"입력값이 올바르지 않습니다.\",\n  \"details\": {\n    \"title\": \"제목은 필수입니다.\"\n  },\n  \"timestamp\": \"2026-07-22t13:30:00\"\n}\n`linkedhashmap`은 필드 오류를 입력 순서대로 유지하는 데 사용할 수 있습니다. 한 필드에 여러 제약이 실패하면 현재 map 구조에서는 마지막 메시지가 남을 수 있습니다. 모든 메시지를 보존하려면 `map<string, list<string>>` 구조를 고려할 수 있습니다.\n## 공통 성공 응답\n## 공통 응답이 반드시 필요한가\n다음 두 설계는 모두 가능합니다.\n### 직접 데이터 반환\n[json]\n{\n  \"id\": 1,\n  \"title\": \"spring boot 스터디\"\n}\n### 공통 envelope 사용\n[json]\n{\n  \"status\": 200,\n  \"message\": \"스터디를 조회했습니다.\",\n  \"data\": {\n    \"id\": 1,\n    \"title\": \"spring boot 스터디\"\n  }\n}\n공통 envelope는 프로젝트 정책입니다. 모든 api가 반드시 사용해야 하는 spring 규칙은 아닙니다. studymate에서는 프론트엔드와 테스트가 같은 구조로 응답을 읽도록 선택합니다.\n## `apiresponse<t>` 작성\n[java]\npublic class apiresponse<t> {\n\n    private final int status;\n    private final string message;\n    private final t data;\n\n    public apiresponse(\n            int status,\n            string message,\n            t data\n    ) {\n        this.status = status;\n        this.message = message;\n        this.data = data;\n    }\n\n    public int getstatus() {\n        return status;\n    }\n\n    public string getmessage() {\n        return message;\n    }\n\n    public t getdata() {\n        return data;\n    }\n}\n`t`는 api마다 다른 data 타입입니다.\n- **`apiresponse<studyresponse>`**\n- data가 studyresponse\n- **`apiresponse<list<studysummaryresponse>>`**\n- data가 study 목록\n- **`apiresponse<long>`**\n- data가 생성된 id\n- **`apiresponse<void>`**\n- data가 없음\n## 중첩 제네릭 읽기\n[java]\nresponseentity<\n        apiresponse<\n                list<studysummaryresponse>\n        >\n>\n안쪽부터 읽습니다.\n- **`list<studysummaryresponse>`**\n- study 요약 목록\n- **`apiresponse<list<...>>`**\n- 목록을 data로 가진 공통 응답\n- **`responseentity<apiresponse<...>>`**\n- 공통 응답을 http body로 가진 응답\n## 정적 factory method\n[java]\npublic static <t>\nresponseentity<apiresponse<t>> ok(\n        string message,\n        t data\n) {\n    return of(\n            httpstatus.ok,\n            message,\n            data\n    );\n}\n[java]\npublic static <t>\nresponseentity<apiresponse<t>> created(\n        string message,\n        t data\n) {\n    return of(\n            httpstatus.created,\n            message,\n            data\n    );\n}\n[java]\nprivate static <t>\nresponseentity<apiresponse<t>> of(\n        httpstatus status,\n        string message,\n        t data\n) {\n    apiresponse<t> response = new apiresponse<>(\n            status.value(),\n            message,\n            data\n    );\n\n    return responseentity\n            .status(status)\n            .body(response);\n}\ncontroller는 응답 생성의 세부 과정보다 의미를 읽기 쉽게 표현합니다.\n[java]\nreturn apiresponse.ok(\n        \"스터디 목록을 조회했습니다.\",\n        studyservice.findall()\n);\n## http 상태 코드와 body의 status\n공통 응답의 `status` 필드는 실제 http 상태 코드를 대체하지 않습니다.\n- **http status line**\n- 클라이언트와 프록시가 표준으로 해석\n- **json의 status 필드**\n- 애플리케이션 응답 데이터\n두 값은 일치해야 합니다.\n- http 404\n- `body status = 404`\nhttp는 200인데 body에만 404를 쓰는 설계는 피합니다.\n## controller 성공 응답 변경\n목록:\n[java]\n@getmapping\npublic responseentity<\n        apiresponse<list<studysummaryresponse>>\n> findall() {\n    return apiresponse.ok(\n            \"스터디 목록을 조회했습니다.\",\n            studyservice.findall()\n    );\n}\n생성:\n[java]\n@postmapping\npublic responseentity<apiresponse<long>> create(\n        @requestbody @valid\n        createstudyrequest request\n) {\n    long studyid = studyservice.save(request);\n\n    return apiresponse.created(\n            \"스터디를 등록했습니다.\",\n            studyid\n    );\n}\nchapter 02에서 사용하지 않던 생성 id를 이제 응답 데이터에 포함합니다.\n## 204에서 200으로 바뀌는 이유\n기존 수정·삭제는 body가 없어서 204를 사용했습니다.\n- **`204 no content`**\n- body가 없어야 함\n공통 응답에 성공 메시지를 담으면 body가 생기므로 200을 사용합니다.\n[java]\nreturn apiresponse.ok(\n        \"스터디를 수정했습니다.\"\n);\n[json]\n{\n  \"status\": 200,\n  \"message\": \"스터디를 수정했습니다.\",\n  \"data\": null\n}\n두 정책 중 하나를 일관되게 선택해야 합니다.\n- 204 + body 없음\n- 또는\n- 200 + 공통 응답 body\n## 생성 메서드 애너테이션 점검\n완성 브랜치와 비교할 때 다음 애너테이션이 빠지지 않았는지 반드시 확인합니다.\nstudy 생성:\n[java]\n@requestbody @valid createstudyrequest request\ntodo 생성:\n[java]\n@pathvariable long studyid,\n@requestbody @valid createtodorequest request\n- `@requestbody`가 없으면 json body 변환 흐름이 깨집니다.\n- `@valid`가 없으면 dto 제약이 실행되지 않습니다.\n- `@pathvariable`이 없으면 url의 study id를 명시적으로 연결하지 못합니다.\n## 직접 확인하기\n### handler 전후 비교\n같은 존재하지 않는 id 요청을 세 시점에 실행합니다.\n1. illegalargumentexception 상태\n2. 사용자 정의 예외만 만든 상태\n3. globalexceptionhandler까지 연결한 상태\njava 코드 의미와 http 응답이 각각 언제 개선되는지 기록합니다.\n### 구체적인 handler와 넓은 handler\n[java]\n@exceptionhandler(exception.class)\n모든 예외를 한 메서드에서 잡는 경우와 도메인 예외·validation 예외를 구분하는 경우를 비교합니다. 넓은 handler는 예상하지 못한 버그까지 정상적인 도메인 오류처럼 숨길 수 있습니다.\n### http와 body status 불일치\n임시로 http 200과 body 404를 만들어 api 도구에서 어떻게 보이는지 확인한 뒤 되돌립니다.\n### 필드 오류 여러 개\n이름과 내용에 여러 제약을 추가하고 동시에 실패시켜 `details`가 어떻게 구성되는지 확인합니다.\n### controller try-catch\n한 api에만 try-catch를 작성해 본 뒤 global handler와 중복되는 책임을 비교하고 제거합니다.\n## 학습 확인\n- 공통 응답이 spring 필수 규칙이 아니라 프로젝트 정책임을 설명할 수 있습니다.\n- `apiresponse<t>`의 타입을 안쪽부터 읽을 수 있습니다.\n- 사용자 정의 예외와 상태 코드 enum의 역할을 구분할 수 있습니다.\n- 예외 상속을 이용해 공통 처리하는 원리를 설명할 수 있습니다.\n- `@restcontrolleradvice`가 bean으로 등록되고 여러 controller에 적용되는 흐름을 설명할 수 있습니다.\n- validation 실패와 도메인 실패를 서로 다른 handler에서 처리할 수 있습니다.\n- 실제 http 상태 코드와 json 상태를 일치시킬 수 있습니다.\n## 다음 챕터\nchapter 05에서는 user 도메인을 만들고 회원가입과 로그인을 구현합니다. 이 과정에서 `@configuration`과 `@bean`으로 외부 객체를 등록하고, spring security의 `passwordencoder`를 이용해 비밀번호를 단방향 변환한 뒤 검증합니다.\n## 공식 참고 문서\n- [spring mvc exception handling](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html)\n- [spring mvc controller advice](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-advice.html)\n- [spring mvc request body와 validation](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html)\n- [spring framework bean validation](https://docs.spring.io/spring-framework/reference/core/validation/beanvalidation.html)\n- [spring transaction rollback](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html)\n[제네릭·예외·enum 읽기](study-builder://page/spring-chapter-04-types)"
  },
  {
    "id": "spring-chapter-04-types",
    "bookId": "spring",
    "title": "제네릭·예외·enum 읽기",
    "blocks": [
      {
        "id": "spring-chapter-04-types-block-001",
        "kind": "paragraph",
        "content": "Chapter 04의 코드를 보면 다음과 같이 `< >`가 여러 번 겹친 타입이 등장합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-002",
        "kind": "code",
        "content": "[java]\nResponseEntity<ApiResponse<List<StudySummaryResponse>>>",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-003",
        "kind": "paragraph",
        "content": "또한 예외 클래스에서는 `extends`, 상태 코드에서는 `implements`가 사용됩니다. Java 문법을 모른 채 Spring 예외 처리 코드만 따라가면 각 클래스가 왜 연결되는지 이해하기 어렵습니다.\n이번에는 `Box<T>`처럼 간단한 예제부터 시작해 제네릭을 읽는 방법을 확인하고, 예외 상속과 Interface가 `GlobalExceptionHandler`에서 어떻게 사용되는지 연결해봅시다.\n이번 페이지에서는 제네릭 `T`를 `ApiResponse<T>`에 연결하고, Interface와 enum을 `StatusCode`로 연결합니다. 이어서 `ApplicationException`과 `StudyNotFoundException`의 상속 관계를 이해한 뒤, Spring MVC의 `@RestControllerAdvice`가 이를 공통 처리하는 과정을 확인합니다.\n현재는 Java 제네릭 전체를 배우는 것이 아니라 Chapter 04 코드를 직접 읽고 작성할 수 있는 범위까지 이해하면 됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-004",
        "kind": "heading",
        "content": "## 학습 목표",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-005",
        "kind": "paragraph",
        "content": "다음 타입을 읽을 수 있어야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-006",
        "kind": "code",
        "content": "[java]\nApiResponse<StudyResponse>\nApiResponse<List<StudySummaryResponse>>\nResponseEntity<ApiResponse<ErrorResponse>>",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-007",
        "kind": "paragraph",
        "content": "그리고 다음 상속 구조의 흐름을 설명할 수 있어야 합니다.\n`StudyNotFoundException`은 `ApplicationException`을 상속하고, `ApplicationException`은 다시 `RuntimeException`을 상속합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-008",
        "kind": "heading",
        "content": "## 1. 제네릭이 필요한 이유",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-009",
        "kind": "paragraph",
        "content": "데이터를 담는 상자를 만든다고 가정합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-010",
        "kind": "code",
        "content": "[java]\npublic class Box {\n    private Object data;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-011",
        "kind": "paragraph",
        "content": "`Object`를 사용하면 어떤 타입이 들어 있는지 컴파일 단계에서 명확하게 확인하기 어렵고 꺼낼 때 형 변환이 필요할 수 있습니다.\n제네릭을 사용하면 상자에 들어갈 타입을 함께 지정할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-012",
        "kind": "code",
        "content": "[java]\npublic class Box<T> {\n    private T data;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-013",
        "kind": "code",
        "content": "[java]\nBox<String>\nBox<Long>",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-014",
        "kind": "paragraph",
        "content": "`T`는 실제 사용할 때 구체적인 타입으로 바뀌는 타입 매개변수입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-015",
        "kind": "heading",
        "content": "## 2. `ApiResponse<T>`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-016",
        "kind": "code",
        "content": "[java]\npublic class ApiResponse<T> {\n    private final int status;\n    private final String message;\n    private final T data;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-017",
        "kind": "paragraph",
        "content": "`status`와 `message`는 모든 응답에서 같은 타입이고 `data`만 API마다 달라집니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-018",
        "kind": "table",
        "content": "타입\t`data`에 들어가는 값\n`ApiResponse<StudyResponse>`\t`StudyResponse`\n`ApiResponse<List<StudySummaryResponse>>`\t`StudySummaryResponse` 목록\n`ApiResponse<ErrorResponse>`\t`ErrorResponse`",
        "type": "table"
      },
      {
        "id": "spring-chapter-04-types-block-019",
        "kind": "paragraph",
        "content": "공통 응답 껍데기는 재사용하면서 data 타입을 안전하게 유지할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-020",
        "kind": "heading",
        "content": "## 3. 중첩 제네릭 읽기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-021",
        "kind": "paragraph",
        "content": "안쪽부터 읽습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-022",
        "kind": "code",
        "content": "[java]\nResponseEntity<ApiResponse<List<StudySummaryResponse>>>",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-023",
        "kind": "paragraph",
        "content": "중첩 제네릭은 가장 안쪽부터 읽습니다. 먼저 `List<StudySummaryResponse>`는 Study 요약 응답의 목록입니다. `ApiResponse<...>`는 그 목록을 `data`로 가지는 공통 응답이고, 바깥의 `ResponseEntity<...>`는 그 공통 응답을 HTTP Body에 담습니다.\n한 번에 전체를 읽지 말고 `< >`의 가장 안쪽부터 바깥쪽으로 이동합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-024",
        "kind": "heading",
        "content": "## 4. 제네릭 메서드",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-025",
        "kind": "code",
        "content": "[java]\npublic static <T> ResponseEntity<ApiResponse<T>> ok(\n        String message,\n        T data\n) {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-026",
        "kind": "paragraph",
        "content": "반환 타입 앞의 `<T>`는 이 메서드가 타입 매개변수를 직접 선언한다는 뜻입니다.\n호출할 때는 Java 컴파일러가 전달된 `data` 타입을 보고 T를 추론합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-027",
        "kind": "code",
        "content": "[java]\nApiResponse.ok(\"조회 성공\", studyResponse);",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-028",
        "kind": "paragraph",
        "content": "`studyResponse`의 타입이 `StudyResponse`이므로 이 호출에서 컴파일러는 `T`를 `StudyResponse`로 추론합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-029",
        "kind": "heading",
        "content": "## 5. Interface",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-030",
        "kind": "paragraph",
        "content": "Interface는 클래스가 제공해야 할 동작의 약속을 표현할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-031",
        "kind": "code",
        "content": "[java]\npublic interface StatusCode {\n    HttpStatus getHttpStatus();\n    String getCode();\n    String getMessage();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-032",
        "kind": "paragraph",
        "content": "Study와 Todo의 상태 코드 enum이 같은 메서드를 제공하도록 만들 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-033",
        "kind": "code",
        "content": "[java]\npublic enum StudyStatusCode implements StatusCode {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-034",
        "kind": "paragraph",
        "content": "`implements`는 해당 Interface의 약속을 구현한다는 뜻입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-035",
        "kind": "heading",
        "content": "## 6. Enum",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-036",
        "kind": "paragraph",
        "content": "Enum은 정해진 상수 집합을 타입으로 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-037",
        "kind": "code",
        "content": "[java]\npublic enum TodoStatus {\n    PENDING,\n    DONE\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-038",
        "kind": "paragraph",
        "content": "문자열을 자유롭게 받는 것보다 가능한 값이 제한되고 오타를 컴파일 단계에서 줄일 수 있습니다.\nChapter 04에서는 상태 코드와 메시지를 함께 가지는 enum도 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-039",
        "kind": "code",
        "content": "[java]\npublic enum StudyStatusCode implements StatusCode {\n    STUDY_NOT_FOUND(\n            HttpStatus.NOT_FOUND,\n            \"STUDY_404\",\n            \"스터디를 찾을 수 없습니다.\"\n    );\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-040",
        "kind": "heading",
        "content": "## 7. 상속",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-041",
        "kind": "code",
        "content": "[java]\npublic class ApplicationException extends RuntimeException {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-042",
        "kind": "paragraph",
        "content": "`extends`는 기존 클래스의 특성과 동작을 이어받는 상속입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-043",
        "kind": "code",
        "content": "[java]\npublic class StudyNotFoundException\n        extends ApplicationException {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-044",
        "kind": "paragraph",
        "content": "구조는 다음과 같습니다.\n`ApplicationException`은 `RuntimeException`의 하위 클래스이며, `StudyNotFoundException`과 `TodoNotFoundException`은 다시 `ApplicationException`의 하위 클래스입니다.\n`GlobalExceptionHandler`가 `ApplicationException`을 처리하면 그 하위 예외들도 같은 처리 흐름으로 들어올 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-045",
        "kind": "heading",
        "content": "## 8. 사용자 정의 예외",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-046",
        "kind": "paragraph",
        "content": "다음 코드는 오류의 의미를 Java 타입으로 표현합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-047",
        "kind": "code",
        "content": "[java]\nthrow new StudyNotFoundException();",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-048",
        "kind": "code",
        "content": "[java]\nthrow new IllegalArgumentException(\n        \"스터디가 존재하지 않습니다.\"\n);",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-049",
        "kind": "paragraph",
        "content": "두 코드 모두 예외를 발생시키지만 사용자 정의 예외는 이름만으로 상황을 더 정확하게 전달합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-050",
        "kind": "table",
        "content": "예외 타입\t코드에서 드러나는 의미\n`IllegalArgumentException`\t어떤 도메인의 어떤 문제인지 추가 코드를 확인해야 합니다.\n`StudyNotFoundException`\tStudy를 찾지 못한 상황이라는 의미가 타입 이름에 드러납니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-04-types-block-051",
        "kind": "heading",
        "content": "## 9. Checked Exception과 Runtime Exception",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-052",
        "kind": "paragraph",
        "content": "Java 예외는 크게 컴파일러가 처리를 강제하는 Checked Exception과, 실행 중 발생할 수 있는 Runtime Exception 계열로 구분할 수 있습니다.\nStudyMate의 도메인 예외는 `RuntimeException`을 상속하는 `ApplicationException` 아래에 둡니다.\n입문 단계에서는 다음 정도로 이해합니다.\n예상 가능한 API 실패가 발생하면 의미 있는 사용자 정의 예외를 던지고, 전역 예외 처리기가 이를 HTTP 오류 응답으로 변환합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-053",
        "kind": "heading",
        "content": "## 10. `Map`과 `LinkedHashMap`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-054",
        "kind": "paragraph",
        "content": "Validation 실패에서는 필드별 오류를 이름과 메시지 쌍으로 모읍니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-055",
        "kind": "code",
        "content": "[java]\nMap<String, String> details = new LinkedHashMap<>();",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-056",
        "kind": "paragraph",
        "content": "Validation 오류를 저장하는 Map에서는 key가 필드 이름이고 value가 해당 필드의 오류 메시지입니다.\n예시:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-057",
        "kind": "code",
        "content": "[json]\n{\n  \"title\": \"제목은 필수입니다.\",\n  \"email\": \"올바른 이메일 형식이 아닙니다.\"\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-058",
        "kind": "paragraph",
        "content": "`LinkedHashMap`은 입력한 순서를 유지하는 Map 구현체입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-059",
        "kind": "heading",
        "content": "## 11. `@RestControllerAdvice`와 `@ExceptionHandler`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-060",
        "kind": "paragraph",
        "content": "Java의 예외 상속 구조를 만든 뒤 Spring이 예외를 HTTP 응답으로 연결합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-061",
        "kind": "code",
        "content": "[java]\n@RestControllerAdvice\npublic class GlobalExceptionHandler {\n    @ExceptionHandler(ApplicationException.class)\n    public ResponseEntity<ApiResponse<ErrorResponse>> handle(\n            ApplicationException exception\n    ) {\n        return ApiResponse.error(exception.getStatusCode());\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-062",
        "kind": "paragraph",
        "content": "Service에서 `StudyNotFoundException`이 발생하면 예외가 Controller 호출 흐름 밖으로 전달됩니다. `GlobalExceptionHandler`는 이를 `ApplicationException` 계열로 처리하고 `ErrorResponse`를 만들어 `404` JSON 응답을 반환합니다.\n`@RestControllerAdvice`는 여러 Controller에 공통으로 적용되는 예외 처리 메서드를 둘 수 있게 합니다. `@ExceptionHandler`는 어떤 예외 타입을 처리할지 지정합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-063",
        "kind": "heading",
        "content": "## 12. 직접 실습",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-064",
        "kind": "heading",
        "content": "### 실습 A: 제네릭 상자",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-065",
        "kind": "code",
        "content": "[java]\npublic class Box<T> {\n    private final T data;\n\n    public Box(T data) {\n        this.data = data;\n    }\n\n    public T getData() {\n        return data;\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-066",
        "kind": "code",
        "content": "[java]\nBox<String> stringBox = new Box<>(\"hello\");\nBox<Long> longBox = new Box<>(1L);",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-067",
        "kind": "heading",
        "content": "### 실습 B: 예외 상속",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-068",
        "kind": "code",
        "content": "[java]\npublic class ApplicationException extends RuntimeException {\n}\n\npublic class StudyNotFoundException\n        extends ApplicationException {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-04-types-block-069",
        "kind": "paragraph",
        "content": "`ApplicationException.class`를 대상으로 처리했을 때 하위 예외가 같은 흐름으로 들어오는 이유를 상속 그림으로 설명합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-070",
        "kind": "heading",
        "content": "## 이 단계에서 알아야 하는 범위",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-071",
        "kind": "heading",
        "content": "### 반드시 이해",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-072",
        "kind": "paragraph",
        "content": "- `T`가 실제 사용할 타입을 대신하는 타입 매개변수라는 점\n- 중첩 제네릭을 안쪽부터 읽는 방법\n- `implements`와 `extends`의 기본 차이\n- 사용자 정의 예외 이름이 상황을 표현한다는 점\n- 예외 상속을 이용해 공통 처리할 수 있다는 점",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-073",
        "kind": "heading",
        "content": "### 나중에 학습",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-074",
        "kind": "paragraph",
        "content": "- Wildcard와 bounded type\n- Type Erasure\n- Checked Exception 설계 논쟁\n- 예외 처리기 우선순위\n- Problem Details 표준",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-04-types-block-075",
        "kind": "heading",
        "content": "## 공식 참고 문서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-04-types-block-076",
        "kind": "paragraph",
        "content": "- [Oracle Generic Types](https://docs.oracle.com/javase/tutorial/java/generics/types.html)\n- [Oracle Generic Methods](https://docs.oracle.com/javase/tutorial/java/generics/methods.html)\n- [Spring MVC Controller Advice](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-advice.html)\n- [Spring MVC Exception Handler](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html)",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "3a26e559a650816fbcb3f1223b0872f2",
    "sourceFile": "notion/chapter-04-java-types.md",
    "chapterLabel": "Chapter 04 · 보충 개념",
    "objective": "공통 응답과 예외 처리 코드에 사용되는 Java 타입 표현을 읽습니다.",
    "readingMinutes": 18,
    "order": 51,
    "parentId": "spring-chapter-04",
    "practiceUnitIds": [],
    "readOnly": true,
    "kind": "course",
    "searchText": "제네릭·예외·enum 읽기\n공통 응답과 예외 처리 코드에 사용되는 java 타입 표현을 읽습니다.\nchapter 04의 코드를 보면 다음과 같이 `< >`가 여러 번 겹친 타입이 등장합니다.\n[java]\nresponseentity<apiresponse<list<studysummaryresponse>>>\n또한 예외 클래스에서는 `extends`, 상태 코드에서는 `implements`가 사용됩니다. java 문법을 모른 채 spring 예외 처리 코드만 따라가면 각 클래스가 왜 연결되는지 이해하기 어렵습니다.\n이번에는 `box<t>`처럼 간단한 예제부터 시작해 제네릭을 읽는 방법을 확인하고, 예외 상속과 interface가 `globalexceptionhandler`에서 어떻게 사용되는지 연결해봅시다.\n이번 페이지에서는 제네릭 `t`를 `apiresponse<t>`에 연결하고, interface와 enum을 `statuscode`로 연결합니다. 이어서 `applicationexception`과 `studynotfoundexception`의 상속 관계를 이해한 뒤, spring mvc의 `@restcontrolleradvice`가 이를 공통 처리하는 과정을 확인합니다.\n현재는 java 제네릭 전체를 배우는 것이 아니라 chapter 04 코드를 직접 읽고 작성할 수 있는 범위까지 이해하면 됩니다.\n## 학습 목표\n다음 타입을 읽을 수 있어야 합니다.\n[java]\napiresponse<studyresponse>\napiresponse<list<studysummaryresponse>>\nresponseentity<apiresponse<errorresponse>>\n그리고 다음 상속 구조의 흐름을 설명할 수 있어야 합니다.\n`studynotfoundexception`은 `applicationexception`을 상속하고, `applicationexception`은 다시 `runtimeexception`을 상속합니다.\n## 1. 제네릭이 필요한 이유\n데이터를 담는 상자를 만든다고 가정합니다.\n[java]\npublic class box {\n    private object data;\n}\n`object`를 사용하면 어떤 타입이 들어 있는지 컴파일 단계에서 명확하게 확인하기 어렵고 꺼낼 때 형 변환이 필요할 수 있습니다.\n제네릭을 사용하면 상자에 들어갈 타입을 함께 지정할 수 있습니다.\n[java]\npublic class box<t> {\n    private t data;\n}\n[java]\nbox<string>\nbox<long>\n`t`는 실제 사용할 때 구체적인 타입으로 바뀌는 타입 매개변수입니다.\n## 2. `apiresponse<t>`\n[java]\npublic class apiresponse<t> {\n    private final int status;\n    private final string message;\n    private final t data;\n}\n`status`와 `message`는 모든 응답에서 같은 타입이고 `data`만 api마다 달라집니다.\n타입\t`data`에 들어가는 값\n`apiresponse<studyresponse>`\t`studyresponse`\n`apiresponse<list<studysummaryresponse>>`\t`studysummaryresponse` 목록\n`apiresponse<errorresponse>`\t`errorresponse`\n공통 응답 껍데기는 재사용하면서 data 타입을 안전하게 유지할 수 있습니다.\n## 3. 중첩 제네릭 읽기\n안쪽부터 읽습니다.\n[java]\nresponseentity<apiresponse<list<studysummaryresponse>>>\n중첩 제네릭은 가장 안쪽부터 읽습니다. 먼저 `list<studysummaryresponse>`는 study 요약 응답의 목록입니다. `apiresponse<...>`는 그 목록을 `data`로 가지는 공통 응답이고, 바깥의 `responseentity<...>`는 그 공통 응답을 http body에 담습니다.\n한 번에 전체를 읽지 말고 `< >`의 가장 안쪽부터 바깥쪽으로 이동합니다.\n## 4. 제네릭 메서드\n[java]\npublic static <t> responseentity<apiresponse<t>> ok(\n        string message,\n        t data\n) {\n}\n반환 타입 앞의 `<t>`는 이 메서드가 타입 매개변수를 직접 선언한다는 뜻입니다.\n호출할 때는 java 컴파일러가 전달된 `data` 타입을 보고 t를 추론합니다.\n[java]\napiresponse.ok(\"조회 성공\", studyresponse);\n`studyresponse`의 타입이 `studyresponse`이므로 이 호출에서 컴파일러는 `t`를 `studyresponse`로 추론합니다.\n## 5. interface\ninterface는 클래스가 제공해야 할 동작의 약속을 표현할 수 있습니다.\n[java]\npublic interface statuscode {\n    httpstatus gethttpstatus();\n    string getcode();\n    string getmessage();\n}\nstudy와 todo의 상태 코드 enum이 같은 메서드를 제공하도록 만들 수 있습니다.\n[java]\npublic enum studystatuscode implements statuscode {\n}\n`implements`는 해당 interface의 약속을 구현한다는 뜻입니다.\n## 6. enum\nenum은 정해진 상수 집합을 타입으로 표현합니다.\n[java]\npublic enum todostatus {\n    pending,\n    done\n}\n문자열을 자유롭게 받는 것보다 가능한 값이 제한되고 오타를 컴파일 단계에서 줄일 수 있습니다.\nchapter 04에서는 상태 코드와 메시지를 함께 가지는 enum도 사용합니다.\n[java]\npublic enum studystatuscode implements statuscode {\n    study_not_found(\n            httpstatus.not_found,\n            \"study_404\",\n            \"스터디를 찾을 수 없습니다.\"\n    );\n}\n## 7. 상속\n[java]\npublic class applicationexception extends runtimeexception {\n}\n`extends`는 기존 클래스의 특성과 동작을 이어받는 상속입니다.\n[java]\npublic class studynotfoundexception\n        extends applicationexception {\n}\n구조는 다음과 같습니다.\n`applicationexception`은 `runtimeexception`의 하위 클래스이며, `studynotfoundexception`과 `todonotfoundexception`은 다시 `applicationexception`의 하위 클래스입니다.\n`globalexceptionhandler`가 `applicationexception`을 처리하면 그 하위 예외들도 같은 처리 흐름으로 들어올 수 있습니다.\n## 8. 사용자 정의 예외\n다음 코드는 오류의 의미를 java 타입으로 표현합니다.\n[java]\nthrow new studynotfoundexception();\n[java]\nthrow new illegalargumentexception(\n        \"스터디가 존재하지 않습니다.\"\n);\n두 코드 모두 예외를 발생시키지만 사용자 정의 예외는 이름만으로 상황을 더 정확하게 전달합니다.\n예외 타입\t코드에서 드러나는 의미\n`illegalargumentexception`\t어떤 도메인의 어떤 문제인지 추가 코드를 확인해야 합니다.\n`studynotfoundexception`\tstudy를 찾지 못한 상황이라는 의미가 타입 이름에 드러납니다.\n## 9. checked exception과 runtime exception\njava 예외는 크게 컴파일러가 처리를 강제하는 checked exception과, 실행 중 발생할 수 있는 runtime exception 계열로 구분할 수 있습니다.\nstudymate의 도메인 예외는 `runtimeexception`을 상속하는 `applicationexception` 아래에 둡니다.\n입문 단계에서는 다음 정도로 이해합니다.\n예상 가능한 api 실패가 발생하면 의미 있는 사용자 정의 예외를 던지고, 전역 예외 처리기가 이를 http 오류 응답으로 변환합니다.\n## 10. `map`과 `linkedhashmap`\nvalidation 실패에서는 필드별 오류를 이름과 메시지 쌍으로 모읍니다.\n[java]\nmap<string, string> details = new linkedhashmap<>();\nvalidation 오류를 저장하는 map에서는 key가 필드 이름이고 value가 해당 필드의 오류 메시지입니다.\n예시:\n[json]\n{\n  \"title\": \"제목은 필수입니다.\",\n  \"email\": \"올바른 이메일 형식이 아닙니다.\"\n}\n`linkedhashmap`은 입력한 순서를 유지하는 map 구현체입니다.\n## 11. `@restcontrolleradvice`와 `@exceptionhandler`\njava의 예외 상속 구조를 만든 뒤 spring이 예외를 http 응답으로 연결합니다.\n[java]\n@restcontrolleradvice\npublic class globalexceptionhandler {\n    @exceptionhandler(applicationexception.class)\n    public responseentity<apiresponse<errorresponse>> handle(\n            applicationexception exception\n    ) {\n        return apiresponse.error(exception.getstatuscode());\n    }\n}\nservice에서 `studynotfoundexception`이 발생하면 예외가 controller 호출 흐름 밖으로 전달됩니다. `globalexceptionhandler`는 이를 `applicationexception` 계열로 처리하고 `errorresponse`를 만들어 `404` json 응답을 반환합니다.\n`@restcontrolleradvice`는 여러 controller에 공통으로 적용되는 예외 처리 메서드를 둘 수 있게 합니다. `@exceptionhandler`는 어떤 예외 타입을 처리할지 지정합니다.\n## 12. 직접 실습\n### 실습 a: 제네릭 상자\n[java]\npublic class box<t> {\n    private final t data;\n\n    public box(t data) {\n        this.data = data;\n    }\n\n    public t getdata() {\n        return data;\n    }\n}\n[java]\nbox<string> stringbox = new box<>(\"hello\");\nbox<long> longbox = new box<>(1l);\n### 실습 b: 예외 상속\n[java]\npublic class applicationexception extends runtimeexception {\n}\n\npublic class studynotfoundexception\n        extends applicationexception {\n}\n`applicationexception.class`를 대상으로 처리했을 때 하위 예외가 같은 흐름으로 들어오는 이유를 상속 그림으로 설명합니다.\n## 이 단계에서 알아야 하는 범위\n### 반드시 이해\n- `t`가 실제 사용할 타입을 대신하는 타입 매개변수라는 점\n- 중첩 제네릭을 안쪽부터 읽는 방법\n- `implements`와 `extends`의 기본 차이\n- 사용자 정의 예외 이름이 상황을 표현한다는 점\n- 예외 상속을 이용해 공통 처리할 수 있다는 점\n### 나중에 학습\n- wildcard와 bounded type\n- type erasure\n- checked exception 설계 논쟁\n- 예외 처리기 우선순위\n- problem details 표준\n## 공식 참고 문서\n- [oracle generic types](https://docs.oracle.com/javase/tutorial/java/generics/types.html)\n- [oracle generic methods](https://docs.oracle.com/javase/tutorial/java/generics/methods.html)\n- [spring mvc controller advice](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-advice.html)\n- [spring mvc exception handler](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html)"
  },
  {
    "id": "spring-chapter-05",
    "bookId": "spring",
    "title": "Chapter 05. 회원가입과 로그인",
    "blocks": [
      {
        "id": "spring-chapter-05-block-001",
        "kind": "paragraph",
        "content": "지금까지 만든 API는 사용자를 구분하지 않습니다. 누구든 스터디와 Todo를 생성하고 수정할 수 있기 때문에 실제 서비스로 사용하기에는 문제가 있습니다.\n그럼 먼저 사용자를 저장하고, 입력한 이메일과 비밀번호가 올바른지 확인하는 기능부터 만들어봅시다.\n회원가입은 새로운 사용자 정보를 DB에 저장하는 기능이고, 로그인은 저장된 사용자 정보와 입력값이 일치하는지 확인하는 기능입니다.\n이번 챕터에서는 JWT를 바로 붙이지 않습니다. 비밀번호 저장, `PasswordEncoder`, 이메일 중복 검사, 로그인 검증을 먼저 이해한 뒤 다음 챕터에서 로그인 결과를 토큰으로 이어가도록 합시다.\n비밀번호는 DB에 그대로 저장하면 안 됩니다. 왜 원본을 저장하면 안 되는지, `encode()`와 `matches()`가 어떤 역할을 하는지 실제 DB 값을 보면서 확인합니다.\n> 완성 결과는 [`chapter/05-auth-login`](https://github.com/DUCAMI-10th/studymate-sample/tree/chapter/05-auth-login) 브랜치에서 확인할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-002",
        "kind": "heading",
        "content": "## 이번 챕터에서 만들 기능",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-003",
        "kind": "table",
        "content": "기능\t메서드\t경로\t성공 상태\n회원가입\t`POST`\t`/api/v1/users/signup`\t`201 Created`\n로그인\t`POST`\t`/api/v1/auth/login`\t`200 OK`",
        "type": "table"
      },
      {
        "id": "spring-chapter-05-block-004",
        "kind": "table",
        "content": "기능\t수행하는 작업\n회원가입\t새로운 User를 생성하고 저장합니다.\n로그인\t기존 User를 조회하고 이메일·비밀번호를 검증합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-05-block-005",
        "kind": "paragraph",
        "content": "로그인에 성공해도 이번 Chapter에서는 서버가 로그인 상태를 다음 요청까지 기억하지 않습니다. Chapter 06에서 JWT를 발급해 이 문제를 해결합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-006",
        "kind": "heading",
        "content": "## 이번 챕터의 학습 순서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-007",
        "kind": "paragraph",
        "content": "1. User 테이블을 설계합니다.\n2. `UserRole` enum을 작성합니다.\n3. `UserEntity`를 작성합니다.\n4. `UserRepository`를 작성합니다.\n5. `SignupRequest`와 `SignupResponse`를 작성합니다.\n6. 평문 비밀번호 저장의 문제를 확인합니다.\n7. `PasswordEncoder` Bean을 등록합니다.\n8. `UserService.signup()`을 구현합니다.\n9. `UserController.signup()`을 구현합니다.\n10. DB에 저장된 값을 확인합니다.\n11. `LoginRequest`를 작성합니다.\n12. `AuthService.login()`을 구현합니다.\n13. `AuthController.login()`을 구현합니다.\n14. 정상 로그인과 실패 로그인을 비교합니다.\n15. 다음 요청에서 사용자를 식별할 수 없는 문제를 확인합니다.\n실제 개인 비밀번호를 실습 데이터로 사용하지 않습니다. `practice-password-123`처럼 교육용 가상 값을 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-008",
        "kind": "heading",
        "content": "## User 도메인 설계",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-009",
        "kind": "heading",
        "content": "## User 테이블 설계",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-010",
        "kind": "table",
        "content": "id\tname\temail\tpassword\trole\n1\t홍길동\t`study@example.com`\t`$2a$10$...`\t`USER`",
        "type": "table"
      },
      {
        "id": "spring-chapter-05-block-011",
        "kind": "table",
        "content": "컬럼\t의미\n`id`\tUser 식별자\n`name`\t사용자 이름\n`email`\t로그인에 사용할 고유 이메일\n`password`\t원본이 아닌 비밀번호 해시\n`role`\t사용자 권한",
        "type": "table"
      },
      {
        "id": "spring-chapter-05-block-012",
        "kind": "heading",
        "content": "## UserRole enum",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-013",
        "kind": "code",
        "content": "[java]\npackage com.ducami.studymate.domain.user.enums;\n\npublic enum UserRole {\n    USER\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-014",
        "kind": "paragraph",
        "content": "현재는 일반 사용자만 있지만 문자열 대신 enum을 사용해 가능한 권한 값을 제한합니다.\n현재는 `USER` 권한만 사용하지만, 이후 관리자 기능이 필요해지면 `ADMIN` 같은 값을 추가할 수 있습니다.\n권한은 단순 화면 표시용 문자열이 아니라 Chapter 06에서 인가 판단에 사용됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-015",
        "kind": "heading",
        "content": "## UserEntity 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-016",
        "kind": "code",
        "content": "[java]\n@Getter\n@Entity\n@Table(name = \"tb_users\")\n@NoArgsConstructor(access = AccessLevel.PROTECTED)\npublic class UserEntity {\n\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n\n    @Column(nullable = false, length = 50)\n    private String name;\n\n    @Column(\n            nullable = false,\n            unique = true,\n            length = 100\n    )\n    private String email;\n\n    @Column(nullable = false)\n    private String password;\n\n    @Enumerated(EnumType.STRING)\n    @Column(nullable = false, length = 20)\n    private UserRole role;\n\n    private UserEntity(\n            String name,\n            String email,\n            String password,\n            UserRole role\n    ) {\n        this.name = name;\n        this.email = email;\n        this.password = password;\n        this.role = role;\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-017",
        "kind": "heading",
        "content": "### 비밀번호 필드 이름에 대한 주의",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-018",
        "kind": "paragraph",
        "content": "DB 필드 이름이 `password`여도 저장하는 값은 원문이 아니라 해시 문자열이어야 합니다.\n`request.password`에는 사용자가 보낸 원문이 들어 있고, `entity.password`에는 `PasswordEncoder`로 처리한 해시 문자열이 저장되어야 합니다.\n더 명시적으로 `passwordHash` 같은 이름을 사용할 수도 있습니다. 현재 샘플은 기존 코드와 맞추되 의미를 구분합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-019",
        "kind": "heading",
        "content": "## 이메일 Unique 제약",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-020",
        "kind": "code",
        "content": "[java]\n@Column(unique = true)\nprivate String email;",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-021",
        "kind": "paragraph",
        "content": "DB가 동일 이메일의 중복 저장을 막습니다. 그러나 DB 제약 오류가 발생한 뒤 그대로 500을 반환하는 것보다 Service에서 먼저 존재 여부를 확인해 의미 있는 오류를 주는 편이 좋습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-022",
        "kind": "table",
        "content": "검증 위치\t역할\nService 중복 검사\t저장 전에 중복 여부를 확인해 사용자에게 명확한 오류를 제공합니다.\nDB `unique` 제약\t동시 요청 상황에서도 최종 데이터 무결성을 보호합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-05-block-023",
        "kind": "paragraph",
        "content": "Service의 사전 검사만으로 완벽하지 않습니다. 두 요청이 동시에 `existsByEmail() == false`를 확인할 수 있기 때문입니다. DB 제약이 마지막 보호 장치가 됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-024",
        "kind": "heading",
        "content": "## Repository와 회원가입 DTO",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-025",
        "kind": "heading",
        "content": "## UserRepository 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-026",
        "kind": "code",
        "content": "[java]\npublic interface UserRepository\n        extends JpaRepository<UserEntity, Long> {\n\n    boolean existsByEmail(String email);\n\n    Optional<UserEntity> findByEmail(String email);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-027",
        "kind": "heading",
        "content": "### 반환 타입 선택",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-028",
        "kind": "paragraph",
        "content": "`existsByEmail()`은 존재 여부만 필요하므로 `boolean`을 반환하고, `findByEmail()`은 실제 User 데이터가 필요하므로 `Optional<UserEntity>`를 반환합니다.\nSpring Data JPA가 메서드 이름을 분석해 이메일 조건 쿼리를 생성합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-029",
        "kind": "heading",
        "content": "## SignupRequest 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-030",
        "kind": "code",
        "content": "[java]\n@Getter\n@NoArgsConstructor\npublic class SignupRequest {\n\n    @NotBlank(message = \"이름은 필수입니다.\")\n    private String name;\n\n    @NotBlank(message = \"이메일은 필수입니다.\")\n    @Email(message = \"올바른 이메일 형식이 아닙니다.\")\n    private String email;\n\n    @NotBlank(message = \"비밀번호는 필수입니다.\")\n    @Size(\n            min = 8,\n            message = \"비밀번호는 8자 이상이어야 합니다.\"\n    )\n    private String password;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-031",
        "kind": "paragraph",
        "content": "이 검증은 교육용 최소 기준입니다. 실제 서비스의 비밀번호 정책은 조직의 보안 요구에 맞춰 정해야 하며, 단순히 복잡한 문자 조합을 강제하는 것만으로 안전성이 완성되지는 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-032",
        "kind": "heading",
        "content": "## SignupResponse 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-033",
        "kind": "code",
        "content": "[java]\n@Getter\n@RequiredArgsConstructor\npublic class SignupResponse {\n\n    private final Long id;\n    private final String name;\n    private final String email;\n    private final UserRole role;\n\n    public static SignupResponse from(\n            UserEntity user\n    ) {\n        return new SignupResponse(\n                user.getId(),\n                user.getName(),\n                user.getEmail(),\n                user.getRole()\n        );\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-034",
        "kind": "paragraph",
        "content": "응답에는 비밀번호가 없습니다.\nDB에는 비밀번호 해시가 필요하지만, 클라이언트 응답에는 `id`, `name`, `email`, `role`만 공개합니다.\nEntity를 그대로 응답하지 않는 가장 중요한 사례 중 하나입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-035",
        "kind": "heading",
        "content": "## 비밀번호를 안전하게 저장하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-036",
        "kind": "heading",
        "content": "## 평문 저장이 왜 위험한가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-037",
        "kind": "paragraph",
        "content": "다음처럼 원본 비밀번호가 저장되면 DB가 노출될 때 즉시 읽을 수 있습니다.\n예를 들어 DB에 `study@example.com | password123`처럼 원본 비밀번호가 저장되어 있다면, DB가 노출되는 순간 비밀번호를 그대로 읽을 수 있습니다.\n사용자가 같은 비밀번호를 다른 서비스에도 사용했다면 피해가 확장될 수 있습니다. 비밀번호는 검증에 필요한 형태로 단방향 변환해 저장해야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-038",
        "kind": "heading",
        "content": "## 암호화와 비밀번호 해시 구분",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-039",
        "kind": "table",
        "content": "방식\t특징\n양방향 암호화\t키가 있으면 원문으로 복호화할 수 있습니다.\n비밀번호 해시\t원문 복원이 목적이 아니며, 입력값이 저장된 값과 일치하는지 검증합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-05-block-040",
        "kind": "paragraph",
        "content": "Spring Security의 `PasswordEncoder`는 비밀번호 저장을 위한 단방향 변환 Interface입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-041",
        "kind": "code",
        "content": "[java]\npasswordEncoder.encode(rawPassword);\npasswordEncoder.matches(rawPassword, encodedPassword);",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-042",
        "kind": "paragraph",
        "content": "로그인에서 저장값을 복호화하지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-043",
        "kind": "heading",
        "content": "## BCrypt의 특징",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-044",
        "kind": "paragraph",
        "content": "`BCryptPasswordEncoder`는 bcrypt 알고리즘을 사용합니다.\nBCrypt는 원본 비밀번호에 무작위 Salt와 계산 비용을 적용해 저장용 해시 문자열을 만듭니다.\n같은 비밀번호를 두 번 처리해도 무작위 Salt 때문에 결과가 달라질 수 있습니다.\n같은 `practice-password-123`을 두 번 처리해도 `$2a$10$ABC...`, `$2a$10$XYZ...`처럼 서로 다른 해시가 만들어질 수 있습니다.\n따라서 해시 문자열끼리 직접 같다고 비교하지 않습니다. `matches()`가 입력값과 저장된 해시의 정보를 이용해 검증합니다.\nbcrypt는 무차별 대입 공격 비용을 높이기 위해 의도적으로 빠르지 않게 설계된 적응형 단방향 함수입니다. 비용 설정은 시스템 성능과 보안 요구를 측정해 조정할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-045",
        "kind": "heading",
        "content": "## PasswordEncoder를 Bean으로 등록하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-046",
        "kind": "heading",
        "content": "## 왜 `new BCryptPasswordEncoder()`를 Service마다 쓰지 않는가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-047",
        "kind": "code",
        "content": "[java]\npublic class UserService {\n    private final PasswordEncoder passwordEncoder =\n            new BCryptPasswordEncoder();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-048",
        "kind": "paragraph",
        "content": "이렇게 작성하면 Service가 구현체 선택과 생성 책임까지 가집니다. AuthService에서도 별도로 생성하면 설정을 일관되게 관리하기 어렵습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-049",
        "kind": "heading",
        "content": "## PasswordConfig 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-050",
        "kind": "code",
        "content": "[java]\n@Configuration\npublic class PasswordConfig {\n\n    @Bean\n    public PasswordEncoder passwordEncoder() {\n        return new BCryptPasswordEncoder();\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-051",
        "kind": "table",
        "content": "요소\t역할\n`@Configuration`\t이 클래스가 Bean 설정 정보를 제공한다는 뜻입니다.\n`@Bean`\t메서드가 반환한 객체를 Spring Container에 등록합니다.\n`PasswordEncoder` 반환 타입\tService가 구체 클래스가 아닌 Interface에 의존하게 합니다.\n`BCryptPasswordEncoder` 객체\t현재 선택한 실제 구현체입니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-05-block-052",
        "kind": "paragraph",
        "content": "Spring은 메서드 이름을 기본 Bean 이름으로 사용할 수 있습니다.\n이 메서드가 등록하는 Bean의 타입은 `PasswordEncoder`이고, 기본 Bean 이름은 메서드 이름인 `passwordEncoder`입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-053",
        "kind": "heading",
        "content": "## Interface에 의존하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-054",
        "kind": "code",
        "content": "[java]\nprivate final PasswordEncoder passwordEncoder;",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-055",
        "kind": "paragraph",
        "content": "Service는 `BCryptPasswordEncoder`의 세부 구현보다 `encode()`와 `matches()` 계약에 의존합니다.\n`UserService`는 `PasswordEncoder` Interface를 사용하고, `PasswordConfig`가 실제 `BCryptPasswordEncoder` 구현체를 선택합니다.\n구현체 선택과 사용 책임이 분리됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-056",
        "kind": "heading",
        "content": "## 회원가입 구현",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-057",
        "kind": "heading",
        "content": "## UserEntity 정적 생성 메서드",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-058",
        "kind": "code",
        "content": "[java]\npublic static UserEntity signup(\n        SignupRequest request,\n        String encodedPassword\n) {\n    return new UserEntity(\n            request.getName(),\n            request.getEmail(),\n            encodedPassword,\n            UserRole.USER\n    );\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-059",
        "kind": "paragraph",
        "content": "Study 생성에서는 단순 생성자를 사용했지만 여기서는 `signup()`이라는 이름을 사용합니다. 이유는 회원가입 시 기본 권한을 `USER`로 부여한다는 규칙이 들어 있기 때문입니다.\n- **단순 Wrapper**\n- 불필요할 수 있음\n- **`signup()`**\n- 회원가입이라는 의미\n- 기본 권한 USER 규칙 포함",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-060",
        "kind": "heading",
        "content": "## UserService.signup()",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-061",
        "kind": "code",
        "content": "[java]\n@Service\n@RequiredArgsConstructor\n@Transactional(readOnly = true)\npublic class UserService {\n\n    private final UserRepository userRepository;\n    private final PasswordEncoder passwordEncoder;\n\n    @Transactional\n    public SignupResponse signup(\n            SignupRequest request\n    ) {\n        if (userRepository.existsByEmail(\n                request.getEmail()\n        )) {\n            throw new EmailAlreadyExistsException();\n        }\n\n        String encodedPassword =\n                passwordEncoder.encode(\n                        request.getPassword()\n                );\n\n        UserEntity user = UserEntity.signup(\n                request,\n                encodedPassword\n        );\n\n        UserEntity savedUser =\n                userRepository.save(user);\n\n        return SignupResponse.from(savedUser);\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-062",
        "kind": "paragraph",
        "content": "전체 흐름:\n1. 이메일 중복 확인\n2. 원본 비밀번호 encode\n3. 기본 권한 USER로 Entity 생성\n4. INSERT\n5. 비밀번호를 제외한 Response DTO 반환",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-063",
        "kind": "heading",
        "content": "## UserController.signup()",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-064",
        "kind": "code",
        "content": "[java]\n@RestController\n@RequestMapping(\"/api/v1/users\")\n@RequiredArgsConstructor\npublic class UserController {\n\n    private final UserService userService;\n\n    @PostMapping(\"/signup\")\n    public ResponseEntity<\n            ApiResponse<SignupResponse>\n    > signup(\n            @RequestBody @Valid\n            SignupRequest request\n    ) {\n        return ApiResponse.created(\n                \"회원가입에 성공했습니다.\",\n                userService.signup(request)\n        );\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-065",
        "kind": "heading",
        "content": "### 직접 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-066",
        "kind": "code",
        "content": "[java]\nPOST /api/v1/users/signup\nContent-Type: application/json",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-067",
        "kind": "code",
        "content": "[json]\n{\n  \"name\": \"홍길동\",\n  \"email\": \"study@example.com\",\n  \"password\": \"practice-password-123\"\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-068",
        "kind": "paragraph",
        "content": "DB에는 원본이 아니라 bcrypt 문자열이 저장되어야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-069",
        "kind": "heading",
        "content": "## 로그인 구현",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-070",
        "kind": "heading",
        "content": "## 로그인은 저장이 아니라 인증 검증",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-071",
        "kind": "paragraph",
        "content": "- **회원가입**\n- 계정 생성\n- INSERT\n- **로그인**\n- 기존 계정 조회\n- 비밀번호 검증\n- 현재 요청의 사용자 확인\n이번 Chapter에서 로그인 성공은 “입력한 자격 증명이 맞다”는 뜻일 뿐, 다음 요청까지 인증 상태를 유지하는 것은 아닙니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-072",
        "kind": "heading",
        "content": "## LoginRequest 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-073",
        "kind": "code",
        "content": "[java]\n@Getter\n@NoArgsConstructor\npublic class LoginRequest {\n\n    @NotBlank(message = \"이메일은 필수입니다.\")\n    @Email(message = \"올바른 이메일 형식이 아닙니다.\")\n    private String email;\n\n    @NotBlank(message = \"비밀번호는 필수입니다.\")\n    private String password;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-074",
        "kind": "heading",
        "content": "## Auth 도메인을 분리하는 이유",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-075",
        "kind": "paragraph",
        "content": "User 도메인은 회원가입을 통해 사용자 정보를 생성하고, 저장된 사용자 데이터를 관리합니다. 반면 Auth 도메인은 사용자가 입력한 이메일과 비밀번호를 검증하고, 이후 JWT와 같은 인증 수단을 발급하는 로그인 흐름을 담당합니다.\n두 도메인을 나눈 이유는 사용자 데이터 자체를 관리하는 책임과 인증 과정을 처리하는 책임을 구분하기 위해서입니다. 현재는 코드의 규모가 크지 않아 하나의 도메인에 함께 둘 수도 있지만, 이후 JWT 발급과 인증 관련 기능이 추가되면 Auth 도메인의 역할이 더 분명해집니다.\n현재는 코드가 작지만, Chapter 06에서 AuthService에 JWT 발급이 추가됩니다. 역할을 이름으로 구분해 두면 기능 확장을 따라가기 쉽습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-076",
        "kind": "heading",
        "content": "## AuthService.login()",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-077",
        "kind": "code",
        "content": "[java]\n@Service\n@RequiredArgsConstructor\n@Transactional(readOnly = true)\npublic class AuthService {\n\n    private final UserRepository userRepository;\n    private final PasswordEncoder passwordEncoder;\n\n    public UserResponse login(LoginRequest request) {\n        Optional<UserEntity> userOptional =\n                userRepository.findByEmail(\n                        request.getEmail()\n                );\n\n        if (userOptional.isEmpty()) {\n            throw new InvalidCredentialsException();\n        }\n\n        UserEntity user = userOptional.get();\n\n        boolean matches = passwordEncoder.matches(\n                request.getPassword(),\n                user.getPassword()\n        );\n\n        if (!matches) {\n            throw new InvalidCredentialsException();\n        }\n\n        return UserResponse.from(user);\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-078",
        "kind": "paragraph",
        "content": "처리 흐름:\n1. email로 User 조회\n2. 없음: 인증 실패\n3. 있음: matches(raw, encoded)\n4. 불일치: 인증 실패\n5. 일치: 사용자 정보 반환",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-079",
        "kind": "heading",
        "content": "## 왜 같은 InvalidCredentialsException을 사용하는가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-080",
        "kind": "paragraph",
        "content": "다음과 같이 자세히 구분하면 공격자가 가입된 이메일을 추측하는 데 도움이 될 수 있습니다.\n- `\"존재하지 않는 이메일입니다.\"`\n- `\"비밀번호가 틀렸습니다.\"`\n외부 응답은 같은 메시지로 처리합니다.\n- `\"이메일 또는 비밀번호가 올바르지 않습니다.\"`\n내부 로그와 외부 응답은 목적이 다를 수 있습니다. 외부에는 불필요한 계정 존재 정보를 노출하지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-081",
        "kind": "heading",
        "content": "## AuthController.login()",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-082",
        "kind": "code",
        "content": "[java]\n@RestController\n@RequestMapping(\"/api/v1/auth\")\n@RequiredArgsConstructor\npublic class AuthController {\n\n    private final AuthService authService;\n\n    @PostMapping(\"/login\")\n    public ResponseEntity<\n            ApiResponse<UserResponse>\n    > login(\n            @RequestBody @Valid\n            LoginRequest request\n    ) {\n        return ApiResponse.ok(\n                \"로그인에 성공했습니다.\",\n                authService.login(request)\n        );\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-083",
        "kind": "paragraph",
        "content": "이번에는 사용자 정보를 반환하지만 Chapter 06에서 `TokenResponse`로 바꿉니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-084",
        "kind": "heading",
        "content": "## 로그인 이후 남는 문제",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-085",
        "kind": "heading",
        "content": "### HTTP 요청은 독립적이다",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-086",
        "kind": "paragraph",
        "content": "- **요청 1**\n- `POST /auth/login`\n- 로그인 성공\n- **요청 2**\n- `POST /studies`\n- 이 요청을 누가 보냈는가?\n두 번째 요청에 사용자 식별 정보가 없다면 서버는 첫 번째 요청과 같은 사용자인지 알 수 없습니다.\n- **현재 해결한 것**\n- 한 번의 로그인 요청에서 자격 증명 확인\n- **아직 해결하지 못한 것**\n- 이후 요청의 사용자 인증\n- API 접근 제어\n- Study 작성자 확인\nChapter 06에서는 로그인 성공 시 JWT Access Token을 발급하고 이후 요청 Header에서 검증합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-087",
        "kind": "heading",
        "content": "## 직접 확인하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-088",
        "kind": "heading",
        "content": "### 같은 비밀번호 두 번 encode",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-089",
        "kind": "code",
        "content": "[java]\nString first = passwordEncoder.encode(\n        \"practice-password-123\"\n);\nString second = passwordEncoder.encode(\n        \"practice-password-123\"\n);",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-090",
        "kind": "paragraph",
        "content": "문자열이 달라도 각각 `matches()`가 true인지 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-091",
        "kind": "heading",
        "content": "### `equals()`와 `matches()` 비교",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-092",
        "kind": "code",
        "content": "[plain text]\nrawPassword.equals(encodedPassword)\n→ false\n\npasswordEncoder.matches(raw, encoded)\n→ true 가능",
        "type": "code"
      },
      {
        "id": "spring-chapter-05-block-093",
        "kind": "paragraph",
        "content": "왜 문자열 직접 비교가 아닌지 설명합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-094",
        "kind": "heading",
        "content": "### 중복 회원가입",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-095",
        "kind": "paragraph",
        "content": "같은 이메일로 두 번 요청해 Service 예외와 DB unique 제약의 역할을 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-096",
        "kind": "heading",
        "content": "### 동시성 생각하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-097",
        "kind": "paragraph",
        "content": "두 요청이 동시에 `existsByEmail() == false`를 확인한 상황을 그림으로 표현합니다. Service 사전 검사가 DB unique를 대체하지 못하는 이유를 설명합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-098",
        "kind": "heading",
        "content": "### 응답에 Entity 반환",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-099",
        "kind": "paragraph",
        "content": "임시로 UserEntity를 응답하려고 시도해 비밀번호 필드 노출 위험을 확인한 뒤 DTO로 되돌립니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-100",
        "kind": "heading",
        "content": "### 로그인 세 경우",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-101",
        "kind": "paragraph",
        "content": "- 올바른 이메일 + 올바른 비밀번호\n- 올바른 이메일 + 잘못된 비밀번호\n- 존재하지 않는 이메일 + 임의 비밀번호\n외부 실패 응답이 같은지 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-102",
        "kind": "heading",
        "content": "## 학습 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-103",
        "kind": "paragraph",
        "content": "- 회원가입과 로그인의 책임 차이를 설명할 수 있습니다.\n- DB unique와 Service 중복 검사의 역할 차이를 설명할 수 있습니다.\n- `@Configuration`과 `@Bean`이 PasswordEncoder 객체를 등록하는 과정을 설명할 수 있습니다.\n- Service가 구현체가 아니라 PasswordEncoder Interface에 의존하는 이유를 설명할 수 있습니다.\n- 비밀번호 해시를 복호화하지 않고 `matches()`로 검증하는 이유를 설명할 수 있습니다.\n- 같은 비밀번호의 bcrypt 결과가 달라질 수 있는 이유를 설명할 수 있습니다.\n- 사용자 응답에서 비밀번호를 제외해야 하는 이유를 설명할 수 있습니다.\n- 로그인 성공만으로 다음 요청의 사용자를 알 수 없는 이유를 설명할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-104",
        "kind": "heading",
        "content": "## 다음 챕터",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-105",
        "kind": "paragraph",
        "content": "Chapter 06에서는 인증과 인가를 구분하고, JWT 생성·검증, Servlet Filter, Spring Security Filter Chain, SecurityContext와 현재 사용자 주입을 학습합니다. Study와 Todo에 작성자를 연결하고 본인만 수정·삭제할 수 있게 만듭니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-05-block-106",
        "kind": "heading",
        "content": "## 공식 참고 문서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-05-block-107",
        "kind": "paragraph",
        "content": "- [Spring Security Password Storage](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html)\n- [BCryptPasswordEncoder API](https://docs.spring.io/spring-security/site/docs/current/api/org/springframework/security/crypto/bcrypt/BCryptPasswordEncoder.html)\n- [Spring Bean과 Configuration](https://docs.spring.io/spring-framework/reference/core/beans/java/basic-concepts.html)\n- [Spring Data Query Methods](https://docs.spring.io/spring-data/commons/reference/repositories/query-methods.html)\n- [Spring Data JPA Transactionality](https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html)",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "3a26e559a65081b892aed658e3e11a0f",
    "sourceFile": "notion/chapter-05.md",
    "chapterLabel": "Chapter 05",
    "objective": "비밀번호를 안전하게 저장하고 회원가입과 로그인 검증을 구현합니다.",
    "readingMinutes": 42,
    "order": 60,
    "parentId": "spring-course-overview",
    "practiceUnitIds": [
      "spring-practice-14",
      "spring-practice-15"
    ],
    "readOnly": true,
    "kind": "course",
    "searchText": "chapter 05. 회원가입과 로그인\n비밀번호를 안전하게 저장하고 회원가입과 로그인 검증을 구현합니다.\n지금까지 만든 api는 사용자를 구분하지 않습니다. 누구든 스터디와 todo를 생성하고 수정할 수 있기 때문에 실제 서비스로 사용하기에는 문제가 있습니다.\n그럼 먼저 사용자를 저장하고, 입력한 이메일과 비밀번호가 올바른지 확인하는 기능부터 만들어봅시다.\n회원가입은 새로운 사용자 정보를 db에 저장하는 기능이고, 로그인은 저장된 사용자 정보와 입력값이 일치하는지 확인하는 기능입니다.\n이번 챕터에서는 jwt를 바로 붙이지 않습니다. 비밀번호 저장, `passwordencoder`, 이메일 중복 검사, 로그인 검증을 먼저 이해한 뒤 다음 챕터에서 로그인 결과를 토큰으로 이어가도록 합시다.\n비밀번호는 db에 그대로 저장하면 안 됩니다. 왜 원본을 저장하면 안 되는지, `encode()`와 `matches()`가 어떤 역할을 하는지 실제 db 값을 보면서 확인합니다.\n> 완성 결과는 [`chapter/05-auth-login`](https://github.com/ducami-10th/studymate-sample/tree/chapter/05-auth-login) 브랜치에서 확인할 수 있습니다.\n## 이번 챕터에서 만들 기능\n기능\t메서드\t경로\t성공 상태\n회원가입\t`post`\t`/api/v1/users/signup`\t`201 created`\n로그인\t`post`\t`/api/v1/auth/login`\t`200 ok`\n기능\t수행하는 작업\n회원가입\t새로운 user를 생성하고 저장합니다.\n로그인\t기존 user를 조회하고 이메일·비밀번호를 검증합니다.\n로그인에 성공해도 이번 chapter에서는 서버가 로그인 상태를 다음 요청까지 기억하지 않습니다. chapter 06에서 jwt를 발급해 이 문제를 해결합니다.\n## 이번 챕터의 학습 순서\n1. user 테이블을 설계합니다.\n2. `userrole` enum을 작성합니다.\n3. `userentity`를 작성합니다.\n4. `userrepository`를 작성합니다.\n5. `signuprequest`와 `signupresponse`를 작성합니다.\n6. 평문 비밀번호 저장의 문제를 확인합니다.\n7. `passwordencoder` bean을 등록합니다.\n8. `userservice.signup()`을 구현합니다.\n9. `usercontroller.signup()`을 구현합니다.\n10. db에 저장된 값을 확인합니다.\n11. `loginrequest`를 작성합니다.\n12. `authservice.login()`을 구현합니다.\n13. `authcontroller.login()`을 구현합니다.\n14. 정상 로그인과 실패 로그인을 비교합니다.\n15. 다음 요청에서 사용자를 식별할 수 없는 문제를 확인합니다.\n실제 개인 비밀번호를 실습 데이터로 사용하지 않습니다. `practice-password-123`처럼 교육용 가상 값을 사용합니다.\n## user 도메인 설계\n## user 테이블 설계\nid\tname\temail\tpassword\trole\n1\t홍길동\t`study@example.com`\t`$2a$10$...`\t`user`\n컬럼\t의미\n`id`\tuser 식별자\n`name`\t사용자 이름\n`email`\t로그인에 사용할 고유 이메일\n`password`\t원본이 아닌 비밀번호 해시\n`role`\t사용자 권한\n## userrole enum\n[java]\npackage com.ducami.studymate.domain.user.enums;\n\npublic enum userrole {\n    user\n}\n현재는 일반 사용자만 있지만 문자열 대신 enum을 사용해 가능한 권한 값을 제한합니다.\n현재는 `user` 권한만 사용하지만, 이후 관리자 기능이 필요해지면 `admin` 같은 값을 추가할 수 있습니다.\n권한은 단순 화면 표시용 문자열이 아니라 chapter 06에서 인가 판단에 사용됩니다.\n## userentity 작성\n[java]\n@getter\n@entity\n@table(name = \"tb_users\")\n@noargsconstructor(access = accesslevel.protected)\npublic class userentity {\n\n    @id\n    @generatedvalue(strategy = generationtype.identity)\n    private long id;\n\n    @column(nullable = false, length = 50)\n    private string name;\n\n    @column(\n            nullable = false,\n            unique = true,\n            length = 100\n    )\n    private string email;\n\n    @column(nullable = false)\n    private string password;\n\n    @enumerated(enumtype.string)\n    @column(nullable = false, length = 20)\n    private userrole role;\n\n    private userentity(\n            string name,\n            string email,\n            string password,\n            userrole role\n    ) {\n        this.name = name;\n        this.email = email;\n        this.password = password;\n        this.role = role;\n    }\n}\n### 비밀번호 필드 이름에 대한 주의\ndb 필드 이름이 `password`여도 저장하는 값은 원문이 아니라 해시 문자열이어야 합니다.\n`request.password`에는 사용자가 보낸 원문이 들어 있고, `entity.password`에는 `passwordencoder`로 처리한 해시 문자열이 저장되어야 합니다.\n더 명시적으로 `passwordhash` 같은 이름을 사용할 수도 있습니다. 현재 샘플은 기존 코드와 맞추되 의미를 구분합니다.\n## 이메일 unique 제약\n[java]\n@column(unique = true)\nprivate string email;\ndb가 동일 이메일의 중복 저장을 막습니다. 그러나 db 제약 오류가 발생한 뒤 그대로 500을 반환하는 것보다 service에서 먼저 존재 여부를 확인해 의미 있는 오류를 주는 편이 좋습니다.\n검증 위치\t역할\nservice 중복 검사\t저장 전에 중복 여부를 확인해 사용자에게 명확한 오류를 제공합니다.\ndb `unique` 제약\t동시 요청 상황에서도 최종 데이터 무결성을 보호합니다.\nservice의 사전 검사만으로 완벽하지 않습니다. 두 요청이 동시에 `existsbyemail() == false`를 확인할 수 있기 때문입니다. db 제약이 마지막 보호 장치가 됩니다.\n## repository와 회원가입 dto\n## userrepository 작성\n[java]\npublic interface userrepository\n        extends jparepository<userentity, long> {\n\n    boolean existsbyemail(string email);\n\n    optional<userentity> findbyemail(string email);\n}\n### 반환 타입 선택\n`existsbyemail()`은 존재 여부만 필요하므로 `boolean`을 반환하고, `findbyemail()`은 실제 user 데이터가 필요하므로 `optional<userentity>`를 반환합니다.\nspring data jpa가 메서드 이름을 분석해 이메일 조건 쿼리를 생성합니다.\n## signuprequest 작성\n[java]\n@getter\n@noargsconstructor\npublic class signuprequest {\n\n    @notblank(message = \"이름은 필수입니다.\")\n    private string name;\n\n    @notblank(message = \"이메일은 필수입니다.\")\n    @email(message = \"올바른 이메일 형식이 아닙니다.\")\n    private string email;\n\n    @notblank(message = \"비밀번호는 필수입니다.\")\n    @size(\n            min = 8,\n            message = \"비밀번호는 8자 이상이어야 합니다.\"\n    )\n    private string password;\n}\n이 검증은 교육용 최소 기준입니다. 실제 서비스의 비밀번호 정책은 조직의 보안 요구에 맞춰 정해야 하며, 단순히 복잡한 문자 조합을 강제하는 것만으로 안전성이 완성되지는 않습니다.\n## signupresponse 작성\n[java]\n@getter\n@requiredargsconstructor\npublic class signupresponse {\n\n    private final long id;\n    private final string name;\n    private final string email;\n    private final userrole role;\n\n    public static signupresponse from(\n            userentity user\n    ) {\n        return new signupresponse(\n                user.getid(),\n                user.getname(),\n                user.getemail(),\n                user.getrole()\n        );\n    }\n}\n응답에는 비밀번호가 없습니다.\ndb에는 비밀번호 해시가 필요하지만, 클라이언트 응답에는 `id`, `name`, `email`, `role`만 공개합니다.\nentity를 그대로 응답하지 않는 가장 중요한 사례 중 하나입니다.\n## 비밀번호를 안전하게 저장하기\n## 평문 저장이 왜 위험한가\n다음처럼 원본 비밀번호가 저장되면 db가 노출될 때 즉시 읽을 수 있습니다.\n예를 들어 db에 `study@example.com | password123`처럼 원본 비밀번호가 저장되어 있다면, db가 노출되는 순간 비밀번호를 그대로 읽을 수 있습니다.\n사용자가 같은 비밀번호를 다른 서비스에도 사용했다면 피해가 확장될 수 있습니다. 비밀번호는 검증에 필요한 형태로 단방향 변환해 저장해야 합니다.\n## 암호화와 비밀번호 해시 구분\n방식\t특징\n양방향 암호화\t키가 있으면 원문으로 복호화할 수 있습니다.\n비밀번호 해시\t원문 복원이 목적이 아니며, 입력값이 저장된 값과 일치하는지 검증합니다.\nspring security의 `passwordencoder`는 비밀번호 저장을 위한 단방향 변환 interface입니다.\n[java]\npasswordencoder.encode(rawpassword);\npasswordencoder.matches(rawpassword, encodedpassword);\n로그인에서 저장값을 복호화하지 않습니다.\n## bcrypt의 특징\n`bcryptpasswordencoder`는 bcrypt 알고리즘을 사용합니다.\nbcrypt는 원본 비밀번호에 무작위 salt와 계산 비용을 적용해 저장용 해시 문자열을 만듭니다.\n같은 비밀번호를 두 번 처리해도 무작위 salt 때문에 결과가 달라질 수 있습니다.\n같은 `practice-password-123`을 두 번 처리해도 `$2a$10$abc...`, `$2a$10$xyz...`처럼 서로 다른 해시가 만들어질 수 있습니다.\n따라서 해시 문자열끼리 직접 같다고 비교하지 않습니다. `matches()`가 입력값과 저장된 해시의 정보를 이용해 검증합니다.\nbcrypt는 무차별 대입 공격 비용을 높이기 위해 의도적으로 빠르지 않게 설계된 적응형 단방향 함수입니다. 비용 설정은 시스템 성능과 보안 요구를 측정해 조정할 수 있습니다.\n## passwordencoder를 bean으로 등록하기\n## 왜 `new bcryptpasswordencoder()`를 service마다 쓰지 않는가\n[java]\npublic class userservice {\n    private final passwordencoder passwordencoder =\n            new bcryptpasswordencoder();\n}\n이렇게 작성하면 service가 구현체 선택과 생성 책임까지 가집니다. authservice에서도 별도로 생성하면 설정을 일관되게 관리하기 어렵습니다.\n## passwordconfig 작성\n[java]\n@configuration\npublic class passwordconfig {\n\n    @bean\n    public passwordencoder passwordencoder() {\n        return new bcryptpasswordencoder();\n    }\n}\n요소\t역할\n`@configuration`\t이 클래스가 bean 설정 정보를 제공한다는 뜻입니다.\n`@bean`\t메서드가 반환한 객체를 spring container에 등록합니다.\n`passwordencoder` 반환 타입\tservice가 구체 클래스가 아닌 interface에 의존하게 합니다.\n`bcryptpasswordencoder` 객체\t현재 선택한 실제 구현체입니다.\nspring은 메서드 이름을 기본 bean 이름으로 사용할 수 있습니다.\n이 메서드가 등록하는 bean의 타입은 `passwordencoder`이고, 기본 bean 이름은 메서드 이름인 `passwordencoder`입니다.\n## interface에 의존하기\n[java]\nprivate final passwordencoder passwordencoder;\nservice는 `bcryptpasswordencoder`의 세부 구현보다 `encode()`와 `matches()` 계약에 의존합니다.\n`userservice`는 `passwordencoder` interface를 사용하고, `passwordconfig`가 실제 `bcryptpasswordencoder` 구현체를 선택합니다.\n구현체 선택과 사용 책임이 분리됩니다.\n## 회원가입 구현\n## userentity 정적 생성 메서드\n[java]\npublic static userentity signup(\n        signuprequest request,\n        string encodedpassword\n) {\n    return new userentity(\n            request.getname(),\n            request.getemail(),\n            encodedpassword,\n            userrole.user\n    );\n}\nstudy 생성에서는 단순 생성자를 사용했지만 여기서는 `signup()`이라는 이름을 사용합니다. 이유는 회원가입 시 기본 권한을 `user`로 부여한다는 규칙이 들어 있기 때문입니다.\n- **단순 wrapper**\n- 불필요할 수 있음\n- **`signup()`**\n- 회원가입이라는 의미\n- 기본 권한 user 규칙 포함\n## userservice.signup()\n[java]\n@service\n@requiredargsconstructor\n@transactional(readonly = true)\npublic class userservice {\n\n    private final userrepository userrepository;\n    private final passwordencoder passwordencoder;\n\n    @transactional\n    public signupresponse signup(\n            signuprequest request\n    ) {\n        if (userrepository.existsbyemail(\n                request.getemail()\n        )) {\n            throw new emailalreadyexistsexception();\n        }\n\n        string encodedpassword =\n                passwordencoder.encode(\n                        request.getpassword()\n                );\n\n        userentity user = userentity.signup(\n                request,\n                encodedpassword\n        );\n\n        userentity saveduser =\n                userrepository.save(user);\n\n        return signupresponse.from(saveduser);\n    }\n}\n전체 흐름:\n1. 이메일 중복 확인\n2. 원본 비밀번호 encode\n3. 기본 권한 user로 entity 생성\n4. insert\n5. 비밀번호를 제외한 response dto 반환\n## usercontroller.signup()\n[java]\n@restcontroller\n@requestmapping(\"/api/v1/users\")\n@requiredargsconstructor\npublic class usercontroller {\n\n    private final userservice userservice;\n\n    @postmapping(\"/signup\")\n    public responseentity<\n            apiresponse<signupresponse>\n    > signup(\n            @requestbody @valid\n            signuprequest request\n    ) {\n        return apiresponse.created(\n                \"회원가입에 성공했습니다.\",\n                userservice.signup(request)\n        );\n    }\n}\n### 직접 확인\n[java]\npost /api/v1/users/signup\ncontent-type: application/json\n[json]\n{\n  \"name\": \"홍길동\",\n  \"email\": \"study@example.com\",\n  \"password\": \"practice-password-123\"\n}\ndb에는 원본이 아니라 bcrypt 문자열이 저장되어야 합니다.\n## 로그인 구현\n## 로그인은 저장이 아니라 인증 검증\n- **회원가입**\n- 계정 생성\n- insert\n- **로그인**\n- 기존 계정 조회\n- 비밀번호 검증\n- 현재 요청의 사용자 확인\n이번 chapter에서 로그인 성공은 “입력한 자격 증명이 맞다”는 뜻일 뿐, 다음 요청까지 인증 상태를 유지하는 것은 아닙니다.\n## loginrequest 작성\n[java]\n@getter\n@noargsconstructor\npublic class loginrequest {\n\n    @notblank(message = \"이메일은 필수입니다.\")\n    @email(message = \"올바른 이메일 형식이 아닙니다.\")\n    private string email;\n\n    @notblank(message = \"비밀번호는 필수입니다.\")\n    private string password;\n}\n## auth 도메인을 분리하는 이유\nuser 도메인은 회원가입을 통해 사용자 정보를 생성하고, 저장된 사용자 데이터를 관리합니다. 반면 auth 도메인은 사용자가 입력한 이메일과 비밀번호를 검증하고, 이후 jwt와 같은 인증 수단을 발급하는 로그인 흐름을 담당합니다.\n두 도메인을 나눈 이유는 사용자 데이터 자체를 관리하는 책임과 인증 과정을 처리하는 책임을 구분하기 위해서입니다. 현재는 코드의 규모가 크지 않아 하나의 도메인에 함께 둘 수도 있지만, 이후 jwt 발급과 인증 관련 기능이 추가되면 auth 도메인의 역할이 더 분명해집니다.\n현재는 코드가 작지만, chapter 06에서 authservice에 jwt 발급이 추가됩니다. 역할을 이름으로 구분해 두면 기능 확장을 따라가기 쉽습니다.\n## authservice.login()\n[java]\n@service\n@requiredargsconstructor\n@transactional(readonly = true)\npublic class authservice {\n\n    private final userrepository userrepository;\n    private final passwordencoder passwordencoder;\n\n    public userresponse login(loginrequest request) {\n        optional<userentity> useroptional =\n                userrepository.findbyemail(\n                        request.getemail()\n                );\n\n        if (useroptional.isempty()) {\n            throw new invalidcredentialsexception();\n        }\n\n        userentity user = useroptional.get();\n\n        boolean matches = passwordencoder.matches(\n                request.getpassword(),\n                user.getpassword()\n        );\n\n        if (!matches) {\n            throw new invalidcredentialsexception();\n        }\n\n        return userresponse.from(user);\n    }\n}\n처리 흐름:\n1. email로 user 조회\n2. 없음: 인증 실패\n3. 있음: matches(raw, encoded)\n4. 불일치: 인증 실패\n5. 일치: 사용자 정보 반환\n## 왜 같은 invalidcredentialsexception을 사용하는가\n다음과 같이 자세히 구분하면 공격자가 가입된 이메일을 추측하는 데 도움이 될 수 있습니다.\n- `\"존재하지 않는 이메일입니다.\"`\n- `\"비밀번호가 틀렸습니다.\"`\n외부 응답은 같은 메시지로 처리합니다.\n- `\"이메일 또는 비밀번호가 올바르지 않습니다.\"`\n내부 로그와 외부 응답은 목적이 다를 수 있습니다. 외부에는 불필요한 계정 존재 정보를 노출하지 않습니다.\n## authcontroller.login()\n[java]\n@restcontroller\n@requestmapping(\"/api/v1/auth\")\n@requiredargsconstructor\npublic class authcontroller {\n\n    private final authservice authservice;\n\n    @postmapping(\"/login\")\n    public responseentity<\n            apiresponse<userresponse>\n    > login(\n            @requestbody @valid\n            loginrequest request\n    ) {\n        return apiresponse.ok(\n                \"로그인에 성공했습니다.\",\n                authservice.login(request)\n        );\n    }\n}\n이번에는 사용자 정보를 반환하지만 chapter 06에서 `tokenresponse`로 바꿉니다.\n## 로그인 이후 남는 문제\n### http 요청은 독립적이다\n- **요청 1**\n- `post /auth/login`\n- 로그인 성공\n- **요청 2**\n- `post /studies`\n- 이 요청을 누가 보냈는가?\n두 번째 요청에 사용자 식별 정보가 없다면 서버는 첫 번째 요청과 같은 사용자인지 알 수 없습니다.\n- **현재 해결한 것**\n- 한 번의 로그인 요청에서 자격 증명 확인\n- **아직 해결하지 못한 것**\n- 이후 요청의 사용자 인증\n- api 접근 제어\n- study 작성자 확인\nchapter 06에서는 로그인 성공 시 jwt access token을 발급하고 이후 요청 header에서 검증합니다.\n## 직접 확인하기\n### 같은 비밀번호 두 번 encode\n[java]\nstring first = passwordencoder.encode(\n        \"practice-password-123\"\n);\nstring second = passwordencoder.encode(\n        \"practice-password-123\"\n);\n문자열이 달라도 각각 `matches()`가 true인지 확인합니다.\n### `equals()`와 `matches()` 비교\n[plain text]\nrawpassword.equals(encodedpassword)\n→ false\n\npasswordencoder.matches(raw, encoded)\n→ true 가능\n왜 문자열 직접 비교가 아닌지 설명합니다.\n### 중복 회원가입\n같은 이메일로 두 번 요청해 service 예외와 db unique 제약의 역할을 확인합니다.\n### 동시성 생각하기\n두 요청이 동시에 `existsbyemail() == false`를 확인한 상황을 그림으로 표현합니다. service 사전 검사가 db unique를 대체하지 못하는 이유를 설명합니다.\n### 응답에 entity 반환\n임시로 userentity를 응답하려고 시도해 비밀번호 필드 노출 위험을 확인한 뒤 dto로 되돌립니다.\n### 로그인 세 경우\n- 올바른 이메일 + 올바른 비밀번호\n- 올바른 이메일 + 잘못된 비밀번호\n- 존재하지 않는 이메일 + 임의 비밀번호\n외부 실패 응답이 같은지 확인합니다.\n## 학습 확인\n- 회원가입과 로그인의 책임 차이를 설명할 수 있습니다.\n- db unique와 service 중복 검사의 역할 차이를 설명할 수 있습니다.\n- `@configuration`과 `@bean`이 passwordencoder 객체를 등록하는 과정을 설명할 수 있습니다.\n- service가 구현체가 아니라 passwordencoder interface에 의존하는 이유를 설명할 수 있습니다.\n- 비밀번호 해시를 복호화하지 않고 `matches()`로 검증하는 이유를 설명할 수 있습니다.\n- 같은 비밀번호의 bcrypt 결과가 달라질 수 있는 이유를 설명할 수 있습니다.\n- 사용자 응답에서 비밀번호를 제외해야 하는 이유를 설명할 수 있습니다.\n- 로그인 성공만으로 다음 요청의 사용자를 알 수 없는 이유를 설명할 수 있습니다.\n## 다음 챕터\nchapter 06에서는 인증과 인가를 구분하고, jwt 생성·검증, servlet filter, spring security filter chain, securitycontext와 현재 사용자 주입을 학습합니다. study와 todo에 작성자를 연결하고 본인만 수정·삭제할 수 있게 만듭니다.\n## 공식 참고 문서\n- [spring security password storage](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html)\n- [bcryptpasswordencoder api](https://docs.spring.io/spring-security/site/docs/current/api/org/springframework/security/crypto/bcrypt/bcryptpasswordencoder.html)\n- [spring bean과 configuration](https://docs.spring.io/spring-framework/reference/core/beans/java/basic-concepts.html)\n- [spring data query methods](https://docs.spring.io/spring-data/commons/reference/repositories/query-methods.html)\n- [spring data jpa transactionality](https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html)"
  },
  {
    "id": "spring-chapter-06",
    "bookId": "spring",
    "title": "Chapter 06. JWT와 Spring Security",
    "blocks": [
      {
        "id": "spring-chapter-06-block-001",
        "kind": "paragraph",
        "content": "Chapter 05에서 이메일과 비밀번호가 맞는지 확인하는 로그인 기능을 만들었습니다. 그런데 로그인 요청이 끝난 뒤 새로운 요청이 들어오면 서버는 그 요청을 보낸 사람이 방금 로그인한 사용자와 같은 사람인지 알 수 없습니다.\n첫 번째 요청인 `POST /api/v1/auth/login`에서 로그인에 성공했더라도, 두 번째 요청인 `POST /api/v1/studies`만 보고는 서버가 요청자를 알 수 없습니다.\nHTTP 요청은 각각 독립적이기 때문에 로그인에 성공했다는 사실을 다음 요청에 직접 전달해야 합니다. 이번 챕터에서는 로그인 성공 시 JWT Access Token을 발급하고, 이후 요청마다 `Authorization` Header로 토큰을 보내도록 만들어봅시다.\nSpring Security 관련 코드는 처음 보면 설정이 많아 복잡해 보입니다. 전부 한 번에 작성하지 않고 다음 흐름을 하나씩 연결합니다.\n이번 Chapter에서는 먼저 JWT를 생성합니다. 이후 요청 Header에서 Token을 추출하고 Filter에서 검증한 뒤, 현재 사용자 정보를 저장합니다. Controller와 Service는 이 정보를 이용해 작성자 권한을 검사합니다.\n시작하기 전에 [인증·인가·Filter·JWT](study-builder://page/spring-chapter-06-auth)를 먼저 읽고, 요청이 Controller에 도착하기 전에 어떤 일이 일어나는지 확인하도록 합시다.\n> 완성 결과는 [`chapter/06-jwt-security`](https://github.com/DUCAMI-10th/studymate-sample/tree/chapter/06-jwt-security) 브랜치에서 확인할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-002",
        "kind": "heading",
        "content": "## 인증과 인가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-003",
        "kind": "heading",
        "content": "### 인증, Authentication",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-004",
        "kind": "paragraph",
        "content": "사용자가 누구인지 확인합니다.\n인증에는 이메일·비밀번호 검증, JWT 서명과 만료 검증, 토큰의 `userId`를 이용한 사용자 확인 등이 포함됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-005",
        "kind": "heading",
        "content": "### 인가, Authorization",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-006",
        "kind": "paragraph",
        "content": "인증된 사용자가 요청한 작업을 수행할 권한이 있는지 판단합니다.\n인가는 로그인한 사용자인지, 해당 Study나 Todo의 작성자인지, 관리자 권한을 가지고 있는지처럼 현재 사용자가 요청한 작업을 수행할 수 있는지 판단합니다.\nJWT로 현재 사용자가 사용자 1임을 확인하는 과정은 **인증**입니다. Study 10의 `ownerId`도 1인지 확인해 수정 권한을 판단하는 과정은 **인가**입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-007",
        "kind": "heading",
        "content": "## 로그인 다음 요청에서 생기는 문제",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-008",
        "kind": "paragraph",
        "content": "HTTP 요청은 각각 독립적입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-009",
        "kind": "table",
        "content": "요청\t서버가 확인할 수 있는 내용\n`POST /api/v1/auth/login`\t요청 안에서 사용자 1의 로그인 성공 여부를 확인합니다.\n이후 `POST /api/v1/studies`\t별도의 인증 정보가 없다면 누가 보낸 요청인지 알 수 없습니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-06-block-010",
        "kind": "paragraph",
        "content": "요청 2에 사용자 식별 정보가 없다면 서버는 요청 1과 연결할 수 없습니다. 이번 프로젝트에서는 다음 방식으로 해결합니다.\n로그인에 성공하면 서버가 Access Token을 발급합니다. 클라이언트는 토큰을 보관한 뒤 이후 요청마다 `Authorization` Header로 전달하고, 서버는 매 요청에서 토큰을 검증해 현재 사용자 인증 정보를 만듭니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-011",
        "kind": "heading",
        "content": "## 이번 챕터의 학습 순서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-012",
        "kind": "paragraph",
        "content": "1. JWT 의존성과 설정을 추가합니다.\n2. `JwtProperties`를 작성합니다.\n3. `JwtToken`과 `TokenResponse`를 작성합니다.\n4. `JwtProvider`에 Token 생성 기능을 구현합니다.\n5. 로그인 응답을 `TokenResponse`로 변경합니다.\n6. JWT Payload를 확인합니다.\n7. `JwtProvider`에 파싱·검증·`userId` 추출 기능을 추가합니다.\n8. `UserPrincipal`을 작성합니다.\n9. `JwtAuthenticationFilter`를 작성합니다.\n10. `SecurityContext`에 `Authentication`을 저장합니다.\n11. `SecurityFilterChain`을 설정합니다.\n12. 공개 API와 인증 API 요청을 비교합니다.\n13. Study owner와 Todo author 관계를 추가합니다.\n14. `@AuthenticationPrincipal`로 현재 사용자를 전달받습니다.\n15. Service에서 작성자 권한을 검증합니다.\n16. `401`·`403` Handler를 작성합니다.\n17. 전체 인증·인가 시나리오를 테스트합니다.\nSecurity 파일을 한 번에 복사하지 않습니다. 토큰 생성만 되는 상태, Filter가 동작하는 상태, 접근 규칙이 적용된 상태, 작성자 검증까지 적용된 상태를 나누어 실행합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-013",
        "kind": "heading",
        "content": "## JWT 의존성과 설정",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-014",
        "kind": "heading",
        "content": "## JWT 라이브러리 의존성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-015",
        "kind": "paragraph",
        "content": "`build.gradle`에 프로젝트에서 사용할 JWT 라이브러리를 추가합니다. 샘플은 JJWT를 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-016",
        "kind": "code",
        "content": "[javascript]\ndependencies {\n    implementation 'io.jsonwebtoken:jjwt-api:...'\n    runtimeOnly 'io.jsonwebtoken:jjwt-impl:...'\n    runtimeOnly 'io.jsonwebtoken:jjwt-jackson:...'\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-017",
        "kind": "paragraph",
        "content": "버전은 저장소의 `build.gradle`과 Spring Boot·Java 버전에 맞는 현재 프로젝트 값을 사용합니다. 역할은 다음처럼 나뉩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-018",
        "kind": "table",
        "content": "의존성\t역할\n`jjwt-api`\t코드에서 사용하는 공개 API를 제공합니다.\n`jjwt-impl`\t실행 시 실제 구현을 제공합니다.\n`jjwt-jackson`\tJSON Claim 처리를 담당합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-06-block-019",
        "kind": "paragraph",
        "content": "의존성을 추가한 뒤 다음 명령으로 연결 구조를 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-020",
        "kind": "code",
        "content": "[bash]\n./gradlew dependencies",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-021",
        "kind": "heading",
        "content": "## application.yaml 설정",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-022",
        "kind": "code",
        "content": "[yaml]\njwt:\n  issuer: studymate\n  secret: ${JWT_SECRET:local-practice-secret-key-that-is-long-enough}\n  access-token-expiration: 1800000",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-023",
        "kind": "table",
        "content": "설정\t의미\n`issuer`\t토큰 발급자\n`secret`\t서명 생성과 검증에 사용할 비밀 키 재료\n`access-token-expiration`\tAccess Token 유효 시간이며 단위는 밀리초입니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-06-block-024",
        "kind": "paragraph",
        "content": "`1800000`밀리초는 30분입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-025",
        "kind": "heading",
        "content": "### Secret 관리",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-026",
        "kind": "paragraph",
        "content": "로컬 실습 기본값은 개발 편의를 위한 값입니다. 실제 배포 환경에서는 충분히 긴 무작위 Secret을 환경변수나 비밀 관리 시스템에서 주입해야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-027",
        "kind": "code",
        "content": "[bash]\nexport JWT_SECRET='배포환경에서-별도로-관리하는-무작위-비밀값'",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-028",
        "kind": "paragraph",
        "content": "실제 운영 Secret을 Git 저장소, Notion 예시나 프론트엔드 코드에 기록하지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-029",
        "kind": "heading",
        "content": "## `@ConfigurationProperties`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-030",
        "kind": "code",
        "content": "[java]\n@ConfigurationProperties(prefix = \"jwt\")\npublic record JwtProperties(\n        String issuer,\n        String secret,\n        long accessTokenExpiration\n) {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-031",
        "kind": "paragraph",
        "content": "`jwt.*` 설정을 타입이 있는 Java 객체로 묶습니다.\n`jwt.issuer`, `jwt.secret`, `jwt.access-token-expiration` 설정은 각각 `issuer`, `secret`, `accessTokenExpiration` 필드에 바인딩됩니다.\n설정 객체는 `@EnableConfigurationProperties(JwtProperties.class)`를 통해 활성화합니다.\nSpring Boot는 문자열 설정을 Java 타입으로 바인딩합니다. 설정 키 오타와 타입 오류를 객체 사용 지점에서 더 명확하게 관리할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-032",
        "kind": "heading",
        "content": "## JWT 구조와 Token 생성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-033",
        "kind": "heading",
        "content": "## JWT를 정확히 이해하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-034",
        "kind": "paragraph",
        "content": "JWT는 Claim 집합을 JSON 객체로 표현하고 JWS 또는 JWE 구조에 담을 수 있는 표준입니다. 이 프로젝트는 **서명된 JWT**, 즉 JWS 형태의 Access Token을 사용합니다.\nCompact JWT는 일반적으로 `header.payload.signature`처럼 점으로 구분된 세 부분으로 표현됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-035",
        "kind": "heading",
        "content": "### Header",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-036",
        "kind": "paragraph",
        "content": "토큰 타입과 서명 알고리즘 같은 정보를 담습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-037",
        "kind": "heading",
        "content": "### Payload",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-038",
        "kind": "paragraph",
        "content": "Claim 집합을 담습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-039",
        "kind": "table",
        "content": "Claim\t저장하는 정보\n`sub`\t사용자 ID\n`email`\t사용자 이메일\n`authority`\t사용자 권한\n`iss`\t토큰 발급자\n`iat`\t토큰 발급 시각\n`exp`\t토큰 만료 시각",
        "type": "table"
      },
      {
        "id": "spring-chapter-06-block-040",
        "kind": "heading",
        "content": "### Signature",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-041",
        "kind": "paragraph",
        "content": "Header와 Payload가 발급 후 변경되지 않았는지, 서버가 가진 키로 검증할 수 있게 합니다.\n> 서명은 암호화와 다릅니다. 서명된 JWT의 Payload는 Base64URL 디코딩으로 내용을 확인할 수 있으므로 비밀번호, DB 비밀번호, API Secret과 같은 민감한 값을 넣으면 안 됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-042",
        "kind": "heading",
        "content": "## JwtToken과 TokenResponse",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-043",
        "kind": "paragraph",
        "content": "내부 토큰 결과:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-044",
        "kind": "code",
        "content": "[java]\npublic record JwtToken(String accessToken) {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-045",
        "kind": "paragraph",
        "content": "API 응답 DTO:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-046",
        "kind": "code",
        "content": "[java]\npublic record TokenResponse(String accessToken) {\n\n    public static TokenResponse from(\n            JwtToken token\n    ) {\n        return new TokenResponse(\n                token.accessToken()\n        );\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-047",
        "kind": "paragraph",
        "content": "두 타입을 나누면 JWT 생성 결과와 외부 API 응답을 구분할 수 있습니다. 현재는 필드가 같지만 이후 Refresh Token이나 만료 시간이 추가될 때 책임 차이가 드러날 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-048",
        "kind": "heading",
        "content": "### Record 복습",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-049",
        "kind": "paragraph",
        "content": "Record는 생성자, 접근자, `equals`, `hashCode`, `toString` 등을 제공합니다. 값을 읽을 때는 일반 class의 `getAccessToken()`이 아니라 `response.accessToken()`을 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-050",
        "kind": "heading",
        "content": "## JwtProvider Bean",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-051",
        "kind": "code",
        "content": "[java]\n@Component\npublic class JwtProvider {\n\n    private final JwtProperties properties;\n    private final SecretKey key;\n\n    public JwtProvider(JwtProperties properties) {\n        this.properties = properties;\n        this.key = Keys.hmacShaKeyFor(\n                properties.secret()\n                        .getBytes(StandardCharsets.UTF_8)\n        );\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-052",
        "kind": "paragraph",
        "content": "`JwtProvider`는 Token 생성, Token 파싱, 서명과 만료 검증, Claim 읽기와 `userId` 추출을 담당합니다.\nController가 JWT 라이브러리를 직접 다루지 않고 AuthService와 Filter가 Provider를 공유합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-053",
        "kind": "heading",
        "content": "## Access Token 생성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-054",
        "kind": "code",
        "content": "[java]\npublic JwtToken generateToken(UserEntity user) {\n    long now = System.currentTimeMillis();\n    long expiresAt = now\n            + properties.accessTokenExpiration();\n\n    String accessToken = generateAccessToken(\n            user,\n            expiresAt\n    );\n\n    return new JwtToken(accessToken);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-055",
        "kind": "code",
        "content": "[java]\nprivate String generateAccessToken(\n        UserEntity user,\n        long expiresAt\n) {\n    Date issuedAt = new Date();\n    Date expiration = new Date(expiresAt);\n\n    return Jwts.builder()\n            .issuer(properties.issuer())\n            .subject(String.valueOf(user.getId()))\n            .claim(\n                    \"authority\",\n                    user.getRole().name()\n            )\n            .claim(\"email\", user.getEmail())\n            .issuedAt(issuedAt)\n            .expiration(expiration)\n            .signWith(key)\n            .compact();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-056",
        "kind": "paragraph",
        "content": "사용자 ID는 표준 `subject`, 나머지는 사용자 정의 Claim에 넣습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-057",
        "kind": "heading",
        "content": "## 로그인 응답 변경",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-058",
        "kind": "paragraph",
        "content": "Chapter 05의 AuthService는 UserResponse를 반환했습니다. 이제 비밀번호 검증 후 JWT를 발급합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-059",
        "kind": "code",
        "content": "[java]\nprivate final JwtProvider jwtProvider;",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-060",
        "kind": "code",
        "content": "[java]\npublic TokenResponse login(LoginRequest request) {\n    UserEntity user = findUserByEmailOrThrow(\n            request.email()\n    );\n\n    validatePassword(\n            request.password(),\n            user.getPassword()\n    );\n\n    JwtToken token = jwtProvider.generateToken(user);\n    return TokenResponse.from(token);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-061",
        "kind": "paragraph",
        "content": "응답:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-062",
        "kind": "code",
        "content": "[json]\n{\n  \"status\": 200,\n  \"message\": \"로그인에 성공했습니다.\",\n  \"data\": {\n    \"accessToken\": \"eyJ...\"\n  }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-063",
        "kind": "heading",
        "content": "### 토큰 확인 실습",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-064",
        "kind": "paragraph",
        "content": "개발용 디코더나 코드로 Header와 Payload를 확인할 수 있지만 실제 Secret을 외부 사이트에 입력하지 않습니다. 로컬에서 만든 교육용 토큰만 사용하고, Payload에 예상한 `sub`, `email`, `authority`, `exp`가 있는지 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-065",
        "kind": "heading",
        "content": "## JWT 파싱과 검증",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-066",
        "kind": "heading",
        "content": "## Claim 파싱",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-067",
        "kind": "code",
        "content": "[java]\npublic Claims getClaims(String token) {\n    try {\n        return Jwts.parser()\n                .verifyWith(key)\n                .build()\n                .parseSignedClaims(token)\n                .getPayload();\n    } catch (ExpiredJwtException exception) {\n        throw new ExpiredTokenException();\n    } catch (MalformedJwtException exception) {\n        throw new InvalidTokenException(\n                \"JWT 형식이 올바르지 않습니다.\"\n        );\n    } catch (JwtException\n            | IllegalArgumentException exception) {\n        throw new InvalidTokenException();\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-068",
        "kind": "paragraph",
        "content": "검증 대상:\n- 토큰 형식\n- 서명\n- 만료 시간\n- 파싱 가능한 Claim",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-069",
        "kind": "heading",
        "content": "## 사용자 ID 추출",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-070",
        "kind": "code",
        "content": "[java]\npublic Long getUserId(String token) {\n    String subject = getClaims(token).getSubject();\n    return Long.parseLong(subject);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-071",
        "kind": "paragraph",
        "content": "토큰에 User Entity 전체를 저장하지 않습니다. 식별자를 꺼내 DB의 현재 사용자 상태를 다시 조회합니다.\n1. 토큰의 userId\n2. `UserRepository.findById()`\n3. 현재 DB 사용자 확인\n권한 변경이나 사용자 삭제가 DB에 반영되어 있다면 요청 시점의 정보를 사용할 수 있다는 장점이 있지만, 매 요청 DB 조회 비용이 생깁니다. 현재 과정에서는 정확한 흐름을 우선합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-072",
        "kind": "heading",
        "content": "## `validateToken()` 설계",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-073",
        "kind": "code",
        "content": "[java]\npublic boolean validateToken(String token) {\n    try {\n        getClaims(token);\n        return true;\n    } catch (ExpiredTokenException\n            | InvalidTokenException exception) {\n        return false;\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-074",
        "kind": "paragraph",
        "content": "이 방식은 Filter에서 유효 여부만 확인하기 쉽지만 만료와 형식 오류의 구체적인 이유가 사라집니다. 오류 원인을 구체적인 401 응답으로 전달하려면 예외를 유지해 Security Handler에 전달하는 설계도 가능합니다.\n- **boolean 반환**\n- Filter 흐름 단순\n- 실패 이유 손실\n- **예외 전파**\n- 세부 오류 응답 가능\n- Security 예외 흐름 설계 필요\n프로젝트의 요구에 맞게 선택하되, 현재 샘플의 동작을 먼저 이해합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-075",
        "kind": "heading",
        "content": "## Filter에서 인증 처리하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-076",
        "kind": "heading",
        "content": "## Filter는 Controller보다 먼저 실행된다",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-077",
        "kind": "paragraph",
        "content": "1. 클라이언트\n2. Servlet Filter Chain\n3. Spring Security Filter Chain\n4. `DispatcherServlet`\n5. `Controller`\n인증은 대부분의 보호된 API 앞에서 공통으로 실행되어야 하므로 Controller마다 토큰 검사 코드를 반복하지 않고 Filter에 둡니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-078",
        "kind": "heading",
        "content": "## Spring Security Filter 구조",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-079",
        "kind": "paragraph",
        "content": "Spring Security의 Servlet 지원은 `FilterChainProxy`를 중심으로 동작합니다.\n1. Servlet Container\n2. `DelegatingFilterProxy`\n3. `FilterChainProxy`\n4. 현재 요청에 맞는 SecurityFilterChain\n5. 여러 Security Filter 실행\n6. `DispatcherServlet`\n입문 단계에서 각 내부 Filter 이름을 모두 외울 필요는 없습니다.\n- **`FilterChainProxy`**\n- Spring Security Filter 실행의 중심\n- **`SecurityFilterChain`**\n- 현재 요청에 어떤 Security Filter를 적용할지 정의\n- **`JwtAuthenticationFilter`**\n- 우리가 추가하는 토큰 인증 Filter\nFilter 순서가 중요한 이유는 인증 정보를 만든 뒤 인가 판단이 이루어져야 하기 때문입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-080",
        "kind": "heading",
        "content": "## UserPrincipal 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-081",
        "kind": "code",
        "content": "[java]\n@Getter\npublic class UserPrincipal implements UserDetails {\n\n    private final Long userId;\n    private final String email;\n    private final UserRole role;\n\n    public UserPrincipal(UserEntity user) {\n        this.userId = user.getId();\n        this.email = user.getEmail();\n        this.role = user.getRole();\n    }\n\n    @Override\n    public Collection<? extends GrantedAuthority>\n    getAuthorities() {\n        return List.of(\n                new SimpleGrantedAuthority(\n                        \"ROLE_\" + role.name()\n                )\n        );\n    }\n\n    @Override\n    public String getUsername() {\n        return email;\n    }\n\n    @Override\n    public String getPassword() {\n        return null;\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-082",
        "kind": "paragraph",
        "content": "`UserPrincipal`은 현재 요청에서 Spring Security가 사용할 사용자 표현입니다.\n- **`UserEntity`**\n- DB 영속 객체\n- **`UserPrincipal`**\n- 인증된 사용자를 Security에서 표현\n현재 JWT 인증은 Filter에서 이미 검증되었으므로 principal에 비밀번호를 보관하지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-083",
        "kind": "heading",
        "content": "## Authentication 구조",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-084",
        "kind": "paragraph",
        "content": "Spring Security의 현재 인증 정보는 다음 구조로 이해합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-085",
        "kind": "code",
        "content": "[plain text]\nSecurityContextHolder\n└── SecurityContext\n    └── Authentication\n        ├── principal\n        ├── credentials\n        └── authorities",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-086",
        "kind": "paragraph",
        "content": "- `principal`: 현재 사용자, 여기서는 UserPrincipal\n- `credentials`: 인증 자격 정보, 인증 후에는 보통 노출하지 않음\n- `authorities`: ROLE_USER 같은 권한",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-087",
        "kind": "heading",
        "content": "## JwtAuthenticationFilter 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-088",
        "kind": "code",
        "content": "[java]\n@Component\n@RequiredArgsConstructor\npublic class JwtAuthenticationFilter\n        extends OncePerRequestFilter {\n\n    private final JwtProvider jwtProvider;\n    private final UserRepository userRepository;\n\n    @Override\n    protected void doFilterInternal(\n            HttpServletRequest request,\n            HttpServletResponse response,\n            FilterChain filterChain\n    ) throws ServletException, IOException {\n        String token = extractToken(request);\n\n        if (token != null\n                && jwtProvider.validateToken(token)) {\n            Long userId = jwtProvider.getUserId(token);\n\n            userRepository.findById(userId)\n                    .ifPresent(this::setAuthentication);\n        }\n\n        filterChain.doFilter(request, response);\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-089",
        "kind": "paragraph",
        "content": "`OncePerRequestFilter`는 요청당 한 번 실행되는 Filter를 작성하는 기반 클래스입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-090",
        "kind": "heading",
        "content": "## Bearer Token 추출",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-091",
        "kind": "code",
        "content": "[java]\nprivate String extractToken(\n        HttpServletRequest request\n) {\n    String authorization = request.getHeader(\n            HttpHeaders.AUTHORIZATION\n    );\n\n    if (authorization == null\n            || !authorization.startsWith(\"Bearer \")) {\n        return null;\n    }\n\n    String token = authorization\n            .substring(7)\n            .trim();\n\n    if (token.isEmpty()) {\n        return null;\n    }\n\n    return token;\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-092",
        "kind": "paragraph",
        "content": "Header 형식:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-093",
        "kind": "code",
        "content": "[javascript]\nAuthorization: Bearer eyJ...",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-094",
        "kind": "paragraph",
        "content": "`Bearer `는 일곱 문자이므로 이후 문자열이 실제 토큰입니다. 공백과 빈 토큰도 검사합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-095",
        "kind": "heading",
        "content": "## Authentication 저장",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-096",
        "kind": "code",
        "content": "[java]\nprivate void setAuthentication(UserEntity user) {\n    UserPrincipal principal =\n            new UserPrincipal(user);\n\n    Authentication authentication =\n            new UsernamePasswordAuthenticationToken(\n                    principal,\n                    null,\n                    principal.getAuthorities()\n            );\n\n    SecurityContext context =\n            SecurityContextHolder.createEmptyContext();\n    context.setAuthentication(authentication);\n    SecurityContextHolder.setContext(context);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-097",
        "kind": "paragraph",
        "content": "처리 결과:\n1. JWT 유효\n2. DB에서 User 확인\n3. UserPrincipal 생성\n4. Authentication 생성\n5. SecurityContext에 저장\n6. 이후 인가와 Controller에서 현재 사용자 사용\nSpring Security는 요청 처리가 끝날 때 SecurityContext를 정리합니다. 현재 인증 정보가 다른 요청에 잘못 남지 않도록 Filter Chain이 관리합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-098",
        "kind": "heading",
        "content": "## `filterChain.doFilter()`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-099",
        "kind": "code",
        "content": "[java]\nfilterChain.doFilter(request, response);",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-100",
        "kind": "paragraph",
        "content": "다음 Filter 또는 Controller 쪽으로 요청을 계속 전달합니다. 이 호출을 빠뜨리면 요청이 Controller까지 진행되지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-101",
        "kind": "heading",
        "content": "## SecurityFilterChain 설정",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-102",
        "kind": "heading",
        "content": "## PasswordEncoder Bean 중복 주의",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-103",
        "kind": "paragraph",
        "content": "Chapter 05에서 이미 `PasswordConfig`에 PasswordEncoder Bean을 등록했습니다. SecurityConfig에도 같은 타입 Bean을 다시 만들면 중복 후보 문제가 생길 수 있습니다.\n- **선택 A**\n- PasswordConfig 유지\n- SecurityConfig에는 PasswordEncoder Bean을 만들지 않음\n- **선택 B**\n- PasswordEncoder Bean을 SecurityConfig로 이동\n- 기존 PasswordConfig 제거\n두 곳에 동일 Bean을 복사하지 않습니다. 이 자료에서는 Chapter 05의 `PasswordConfig`를 유지합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-104",
        "kind": "heading",
        "content": "## SecurityConfig 작성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-105",
        "kind": "code",
        "content": "[java]\n@Configuration\n@EnableWebSecurity\n@EnableMethodSecurity\n@RequiredArgsConstructor\npublic class SecurityConfig {\n\n    private final JwtAuthenticationFilter\n            jwtAuthenticationFilter;\n    private final JwtAuthenticationEntryPoint\n            authenticationEntryPoint;\n    private final JwtAccessDeniedHandler\n            accessDeniedHandler;\n\n    @Bean\n    public SecurityFilterChain securityFilterChain(\n            HttpSecurity http\n    ) throws Exception {\n        http\n                .csrf(AbstractHttpConfigurer::disable)\n                .formLogin(AbstractHttpConfigurer::disable)\n                .httpBasic(AbstractHttpConfigurer::disable)\n                .logout(AbstractHttpConfigurer::disable)\n                .sessionManagement(session ->\n                        session.sessionCreationPolicy(\n                                SessionCreationPolicy.STATELESS\n                        )\n                )\n                .authorizeHttpRequests(auth -> auth\n                        .requestMatchers(\n                                \"/error\",\n                                \"/api/v1/users/signup\",\n                                \"/api/v1/auth/login\"\n                        ).permitAll()\n                        .requestMatchers(\n                                HttpMethod.GET,\n                                \"/api/v1/studies/**\"\n                        ).permitAll()\n                        .anyRequest().authenticated()\n                )\n                .exceptionHandling(exception -> exception\n                        .authenticationEntryPoint(\n                                authenticationEntryPoint\n                        )\n                        .accessDeniedHandler(\n                                accessDeniedHandler\n                        )\n                )\n                .addFilterBefore(\n                        jwtAuthenticationFilter,\n                        UsernamePasswordAuthenticationFilter.class\n                );\n\n        return http.build();\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-106",
        "kind": "heading",
        "content": "## 공개 API와 보호 API",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-107",
        "kind": "paragraph",
        "content": "- **`permitAll`**: 인증 없이 접근할 수 있습니다.\n- `/api/v1/users/signup`\n- `/api/v1/auth/login`\n- `GET /api/v1/studies/**`\n- **`authenticated`**: 유효한 인증 정보가 필요합니다.\n- Study 생성·수정·삭제\n- Todo 생성·수정·삭제\n- 그 밖의 보호된 요청\n회원가입과 로그인은 토큰을 발급받기 전 호출해야 하므로 공개되어야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-108",
        "kind": "heading",
        "content": "## STATELESS",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-109",
        "kind": "code",
        "content": "[java]\nSessionCreationPolicy.STATELESS",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-110",
        "kind": "paragraph",
        "content": "Spring Security가 HTTP Session에 인증 상태를 저장하고 다음 요청에서 복원하는 방식을 사용하지 않도록 설정합니다.\n1. 요청 1의 인증 상태를 서버 Session에 저장하지 않음\n2. 요청 2는 자신의 Bearer Token을 다시 보내야 함\nStateless는 서버에 어떤 데이터도 저장하지 않는다는 뜻이 아닙니다. User, Study와 Todo는 DB에 저장합니다. 여기서는 **로그인 인증 상태를 HTTP Session에 보관하지 않는다**는 의미입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-111",
        "kind": "heading",
        "content": "## CSRF를 왜 비활성화하는가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-112",
        "kind": "paragraph",
        "content": "CSRF는 브라우저가 인증 정보를 자동으로 첨부하는 상황에서 중요한 공격입니다. 현재 API는 Session Cookie 대신 클라이언트가 명시적으로 넣는 Authorization Bearer Header를 사용하고, 서버 Session 인증을 사용하지 않습니다. 이 구성에서는 CSRF 보호를 비활성화하는 선택을 할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-113",
        "kind": "code",
        "content": "[java]\n.csrf(AbstractHttpConfigurer::disable)",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-114",
        "kind": "paragraph",
        "content": "하지만 다음 문장처럼 외우면 안 됩니다.\n- JWT를 쓰면 무조건 CSRF를 끈다\n- 부정확\nJWT를 Cookie에 저장하고 브라우저가 자동 전송한다면 CSRF 고려가 다시 필요합니다. 인증 정보 전달 방식과 클라이언트 환경을 보고 판단해야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-115",
        "kind": "heading",
        "content": "## Lambda와 Method Reference 읽기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-116",
        "kind": "code",
        "content": "[java]\n.sessionManagement(session ->\n        session.sessionCreationPolicy(STATELESS)\n)",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-117",
        "kind": "paragraph",
        "content": "1. Spring이 session 설정 객체 전달\n2. 오른쪽 코드로 정책 설정",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-118",
        "kind": "code",
        "content": "[java]\n.csrf(AbstractHttpConfigurer::disable)",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-119",
        "kind": "paragraph",
        "content": "다음 lambda와 비슷하게 읽습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-120",
        "kind": "code",
        "content": "[java]\n.csrf(configurer -> configurer.disable())",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-121",
        "kind": "paragraph",
        "content": "문법보다 “어떤 설정 객체에 어떤 옵션을 적용하는가”를 먼저 읽습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-122",
        "kind": "heading",
        "content": "## 현재 사용자 사용하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-123",
        "kind": "heading",
        "content": "## `@AuthenticationPrincipal`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-124",
        "kind": "paragraph",
        "content": "Filter가 `Authentication.principal`에 UserPrincipal을 저장했으므로 Controller에서 받을 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-125",
        "kind": "code",
        "content": "[java]\n@PostMapping\npublic ResponseEntity<ApiResponse<Long>> create(\n        @RequestBody @Valid\n        CreateStudyRequest request,\n        @AuthenticationPrincipal\n        UserPrincipal userPrincipal\n) {\n    Long studyId = studyService.save(\n            request,\n            userPrincipal.getUserId()\n    );\n\n    return ApiResponse.created(\n            \"스터디를 등록했습니다.\",\n            studyId\n    );\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-126",
        "kind": "paragraph",
        "content": "전체 연결:\n1. `JwtAuthenticationFilter`\n2. `Authentication.principal = UserPrincipal`\n3. SecurityContextHolder 저장\n4. Spring MVC가 @AuthenticationPrincipal 해결\n5. Controller 매개변수 전달\nController가 Authorization Header를 다시 파싱하지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-127",
        "kind": "heading",
        "content": "## 작성자 관계와 인가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-128",
        "kind": "heading",
        "content": "## Study owner 추가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-129",
        "kind": "code",
        "content": "[java]\n@ManyToOne(fetch = FetchType.LAZY)\n@JoinColumn(name = \"owner_id\", nullable = false)\nprivate UserEntity owner;",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-130",
        "kind": "paragraph",
        "content": "- `tb_studies.owner_id`는 `tb_users.id`를 참조합니다.\nStudy 생성 시 현재 사용자를 조회해 owner로 저장합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-131",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic Long save(\n        CreateStudyRequest request,\n        Long currentUserId\n) {\n    UserEntity currentUser =\n            findCurrentUserOrThrow(currentUserId);\n\n    StudyEntity study = new StudyEntity(\n            request,\n            currentUser\n    );\n\n    return studyRepository.save(study).getId();\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-132",
        "kind": "paragraph",
        "content": "토큰의 ID를 그대로 FK 숫자로 넣는 것이 아니라 User Entity 존재를 확인한 뒤 관계를 설정합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-133",
        "kind": "heading",
        "content": "## Todo author 추가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-134",
        "kind": "code",
        "content": "[java]\n@ManyToOne(fetch = FetchType.LAZY)\n@JoinColumn(name = \"author_id\", nullable = false)\nprivate UserEntity author;",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-135",
        "kind": "paragraph",
        "content": "- `tb_todos.author_id`는 `tb_users.id`를 참조합니다.\nTodo가 속한 Study와 Todo를 작성한 User는 서로 다른 관계입니다.\n- **`Todo.study`**\n- 어느 Study의 할 일인가\n- **`Todo.author`**\n- 누가 작성했는가",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-136",
        "kind": "heading",
        "content": "## Study 작성자 검증",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-137",
        "kind": "code",
        "content": "[java]\npublic void validateOwner(Long currentUserId) {\n    if (!owner.getId().equals(currentUserId)) {\n        throw new StudyForbiddenException();\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-138",
        "kind": "paragraph",
        "content": "Service:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-139",
        "kind": "code",
        "content": "[java]\n@Transactional\npublic void update(\n        Long id,\n        UpdateStudyRequest request,\n        Long currentUserId\n) {\n    StudyEntity study = findStudyOrThrow(id);\n    study.validateOwner(currentUserId);\n    study.update(request);\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-140",
        "kind": "paragraph",
        "content": "순서가 중요합니다.\n1. Study 존재 확인\n2. 작성자 권한 확인\n3. 상태 변경",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-141",
        "kind": "heading",
        "content": "## Todo 작성자 검증",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-142",
        "kind": "code",
        "content": "[java]\npublic void validateAuthor(Long currentUserId) {\n    if (!author.getId().equals(currentUserId)) {\n        throw new TodoForbiddenException();\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-143",
        "kind": "paragraph",
        "content": "내용 수정, 상태 변경과 삭제 전에 호출합니다.\n- **JWT 검증**\n- 사용자 인증\n- **Todo author 비교**\n- 작업 권한 인가",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-144",
        "kind": "heading",
        "content": "## 401과 403",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-145",
        "kind": "heading",
        "content": "### 401 Unauthorized",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-146",
        "kind": "paragraph",
        "content": "현재 사용자를 인증할 수 없는 상황입니다.\n- 토큰 없음\n- Bearer 형식 오류\n- 서명 검증 실패\n- 만료 토큰\n- 토큰 사용자 ID가 DB에 없음\nSpring Security에서는 `AuthenticationEntryPoint`가 인증이 필요한 요청의 실패 응답을 만들 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-147",
        "kind": "heading",
        "content": "### 403 Forbidden",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-148",
        "kind": "paragraph",
        "content": "인증은 되었지만 권한이 없는 상황입니다.\n1. 사용자 1 인증 성공\n2. 사용자 2의 Study 수정 시도\n3. `403 Forbidden`\nSpring Security 접근 규칙의 권한 부족은 `AccessDeniedHandler`가 처리할 수 있고, Entity의 `StudyForbiddenException` 같은 도메인 인가 실패는 GlobalExceptionHandler에서 403으로 변환할 수 있습니다. 두 경로의 응답 모양을 일치시키는 것이 중요합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-149",
        "kind": "heading",
        "content": "### Security Handler와 MVC Handler의 차이",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-150",
        "kind": "paragraph",
        "content": "- **Controller에 도달하기 전 Security Filter에서 실패**\n- `AuthenticationEntryPoint / AccessDeniedHandler`\n- **Controller·Service 실행 중 도메인 예외**\n- `@RestControllerAdvice`\nSecurity Filter에서 발생한 오류는 일반적인 Controller Advice 흐름에 자동으로 들어가지 않을 수 있습니다. 따라서 Security 전용 Handler가 필요합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-151",
        "kind": "heading",
        "content": "## 전체 요청 흐름",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-152",
        "kind": "heading",
        "content": "### 로그인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-153",
        "kind": "paragraph",
        "content": "1. `POST /auth/login`\n2. `AuthController`\n3. 이메일/비밀번호 검증\n4. `JwtProvider.generateToken()`\n5. 서명된 Access Token\n6. `TokenResponse`",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-154",
        "kind": "heading",
        "content": "### 인증된 Study 생성",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-155",
        "kind": "paragraph",
        "content": "1. `POST /studies + Authorization Header`\n2. `FilterChainProxy`\n3. `JwtAuthenticationFilter`\n4. Bearer Token 추출\n5. JWT 검증\n6. userId 추출\n7. User 조회\n8. UserPrincipal과 Authentication 생성\n9. SecurityContext 저장\n10. 권한 규칙 통과\n11. `StudyController`\n12. `@AuthenticationPrincipal`\n13. `StudyService`\n14. owner 관계 저장",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-156",
        "kind": "heading",
        "content": "### 다른 사용자의 Study 수정",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-157",
        "kind": "paragraph",
        "content": "1. 사용자 2의 유효한 JWT\n2. 인증 성공\n3. StudyController 실행\n4. StudyService가 Study 조회\n5. validateOwner(사용자 2)\n6. owner는 사용자 1\n7. `StudyForbiddenException`\n8. 403 응답",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-158",
        "kind": "heading",
        "content": "## 직접 확인하기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-159",
        "kind": "heading",
        "content": "### 인증 흐름 네 가지 비교",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-160",
        "kind": "paragraph",
        "content": "1. 토큰 없이 `GET /studies`\n2. 토큰 없이 `POST /studies`\n3. 잘못된 토큰으로 `POST /studies`\n4. 유효한 토큰으로 `POST /studies`\n각 요청이 Filter, Controller 중 어디까지 도달하는지 중단점으로 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-161",
        "kind": "heading",
        "content": "### Header 형식 실험",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-162",
        "kind": "code",
        "content": "[plain text]\nAuthorization 없음\nAuthorization: eyJ...\nAuthorization: Bearer\nAuthorization: Bearer eyJ...",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-block-163",
        "kind": "paragraph",
        "content": "`extractToken()` 결과를 비교합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-164",
        "kind": "heading",
        "content": "### JWT 변조 실험",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-165",
        "kind": "paragraph",
        "content": "로컬 교육용 토큰의 Payload 문자 하나를 바꿔 서명 검증이 실패하는지 확인합니다. Secret을 외부 서비스에 입력하지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-166",
        "kind": "heading",
        "content": "### 만료 실험",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-167",
        "kind": "paragraph",
        "content": "로컬 설정에서 만료 시간을 매우 짧게 바꾸고 로그인 직후와 만료 후 요청을 비교한 뒤 원래 값으로 되돌립니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-168",
        "kind": "heading",
        "content": "### `filterChain.doFilter()` 제거",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-169",
        "kind": "paragraph",
        "content": "임시로 호출을 제거했을 때 Controller가 실행되지 않는지 확인한 뒤 즉시 복구합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-170",
        "kind": "heading",
        "content": "### SecurityContext 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-171",
        "kind": "paragraph",
        "content": "Filter에서 저장 직후와 Controller에서 `@AuthenticationPrincipal`을 받은 시점의 userId를 비교합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-172",
        "kind": "heading",
        "content": "### 두 사용자 인가 테스트",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-173",
        "kind": "paragraph",
        "content": "- **사용자 A 가입·로그인**\n- Study 생성\n- **사용자 B 가입·로그인**\n- A의 Study 수정 시도\n- 403\n- **사용자 A 토큰**\n- 자신의 Study 수정\n- 성공",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-174",
        "kind": "heading",
        "content": "### Session 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-175",
        "kind": "paragraph",
        "content": "브라우저나 API 도구에서 서버 Session 없이 각 요청에 토큰을 다시 넣어야 하는지 확인합니다. `STATELESS`의 의미를 실제 요청으로 설명합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-176",
        "kind": "heading",
        "content": "## 학습 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-177",
        "kind": "paragraph",
        "content": "- 인증과 인가를 서로 다른 코드 위치와 실패 상태로 설명할 수 있습니다.\n- JWT의 서명과 암호화를 구분하고 Payload에 민감 정보를 넣지 않아야 하는 이유를 설명할 수 있습니다.\n- Filter가 Controller보다 먼저 실행되는 전체 흐름을 그릴 수 있습니다.\n- FilterChainProxy와 SecurityFilterChain의 기본 관계를 설명할 수 있습니다.\n- SecurityContextHolder 내부의 Authentication과 principal을 설명할 수 있습니다.\n- `@AuthenticationPrincipal` 값이 어디에서 만들어지는지 설명할 수 있습니다.\n- `STATELESS`가 DB 비저장을 뜻하지 않는다는 점을 설명할 수 있습니다.\n- 401과 403을 구분할 수 있습니다.\n- PasswordEncoder Bean을 설정 클래스 두 곳에 중복 등록하지 않습니다.\n- 작성자 검증이 도메인 인가 규칙이라는 점을 설명할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-178",
        "kind": "heading",
        "content": "## 다음 학습 주제",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-179",
        "kind": "paragraph",
        "content": "현재 과정은 Access Token 하나로 인증 흐름을 이해하는 데 집중합니다. 이후에는 필요에 따라 다음 주제로 확장할 수 있습니다.\n- Refresh Token과 재발급\n- Logout과 토큰 무효화 전략\n- Email Verification\n- Controller·Security 통합 테스트\n- N+1과 Fetch Join\n- 페이지네이션\n- 동시성 제어\n- 배포 환경 Secret 관리\n새 기능은 실제 요구와 문제가 생겼을 때 추가합니다. 처음부터 모든 보안 기능과 계층을 넣지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-180",
        "kind": "heading",
        "content": "## 공식 참고 문서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-block-181",
        "kind": "paragraph",
        "content": "- [Spring Security Servlet Architecture](https://docs.spring.io/spring-security/reference/servlet/architecture.html)\n- [Spring Security Authentication Architecture](https://docs.spring.io/spring-security/reference/servlet/authentication/architecture.html)\n- [Spring Security Authorization](https://docs.spring.io/spring-security/reference/servlet/authorization/index.html)\n- [Spring Security CSRF](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html)\n- [Spring Security Password Storage](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html)\n- [RFC 7519 — JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519)\n- [JJWT Documentation](https://github.com/jwtk/jjwt)",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-block-182",
        "kind": "paragraph",
        "content": "[인증·인가·Filter·JWT](study-builder://page/spring-chapter-06-auth)",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "3a26e559a65081a4abbac54aed375732",
    "sourceFile": "notion/chapter-06.md",
    "chapterLabel": "Chapter 06",
    "objective": "JWT 인증 Filter와 작성자 인가를 연결해 API 보안을 완성합니다.",
    "readingMinutes": 55,
    "order": 70,
    "parentId": "spring-course-overview",
    "practiceUnitIds": [
      "spring-practice-16",
      "spring-practice-17",
      "spring-practice-18"
    ],
    "readOnly": true,
    "kind": "course",
    "searchText": "chapter 06. jwt와 spring security\njwt 인증 filter와 작성자 인가를 연결해 api 보안을 완성합니다.\nchapter 05에서 이메일과 비밀번호가 맞는지 확인하는 로그인 기능을 만들었습니다. 그런데 로그인 요청이 끝난 뒤 새로운 요청이 들어오면 서버는 그 요청을 보낸 사람이 방금 로그인한 사용자와 같은 사람인지 알 수 없습니다.\n첫 번째 요청인 `post /api/v1/auth/login`에서 로그인에 성공했더라도, 두 번째 요청인 `post /api/v1/studies`만 보고는 서버가 요청자를 알 수 없습니다.\nhttp 요청은 각각 독립적이기 때문에 로그인에 성공했다는 사실을 다음 요청에 직접 전달해야 합니다. 이번 챕터에서는 로그인 성공 시 jwt access token을 발급하고, 이후 요청마다 `authorization` header로 토큰을 보내도록 만들어봅시다.\nspring security 관련 코드는 처음 보면 설정이 많아 복잡해 보입니다. 전부 한 번에 작성하지 않고 다음 흐름을 하나씩 연결합니다.\n이번 chapter에서는 먼저 jwt를 생성합니다. 이후 요청 header에서 token을 추출하고 filter에서 검증한 뒤, 현재 사용자 정보를 저장합니다. controller와 service는 이 정보를 이용해 작성자 권한을 검사합니다.\n시작하기 전에 [인증·인가·filter·jwt](study-builder://page/spring-chapter-06-auth)를 먼저 읽고, 요청이 controller에 도착하기 전에 어떤 일이 일어나는지 확인하도록 합시다.\n> 완성 결과는 [`chapter/06-jwt-security`](https://github.com/ducami-10th/studymate-sample/tree/chapter/06-jwt-security) 브랜치에서 확인할 수 있습니다.\n## 인증과 인가\n### 인증, authentication\n사용자가 누구인지 확인합니다.\n인증에는 이메일·비밀번호 검증, jwt 서명과 만료 검증, 토큰의 `userid`를 이용한 사용자 확인 등이 포함됩니다.\n### 인가, authorization\n인증된 사용자가 요청한 작업을 수행할 권한이 있는지 판단합니다.\n인가는 로그인한 사용자인지, 해당 study나 todo의 작성자인지, 관리자 권한을 가지고 있는지처럼 현재 사용자가 요청한 작업을 수행할 수 있는지 판단합니다.\njwt로 현재 사용자가 사용자 1임을 확인하는 과정은 **인증**입니다. study 10의 `ownerid`도 1인지 확인해 수정 권한을 판단하는 과정은 **인가**입니다.\n## 로그인 다음 요청에서 생기는 문제\nhttp 요청은 각각 독립적입니다.\n요청\t서버가 확인할 수 있는 내용\n`post /api/v1/auth/login`\t요청 안에서 사용자 1의 로그인 성공 여부를 확인합니다.\n이후 `post /api/v1/studies`\t별도의 인증 정보가 없다면 누가 보낸 요청인지 알 수 없습니다.\n요청 2에 사용자 식별 정보가 없다면 서버는 요청 1과 연결할 수 없습니다. 이번 프로젝트에서는 다음 방식으로 해결합니다.\n로그인에 성공하면 서버가 access token을 발급합니다. 클라이언트는 토큰을 보관한 뒤 이후 요청마다 `authorization` header로 전달하고, 서버는 매 요청에서 토큰을 검증해 현재 사용자 인증 정보를 만듭니다.\n## 이번 챕터의 학습 순서\n1. jwt 의존성과 설정을 추가합니다.\n2. `jwtproperties`를 작성합니다.\n3. `jwttoken`과 `tokenresponse`를 작성합니다.\n4. `jwtprovider`에 token 생성 기능을 구현합니다.\n5. 로그인 응답을 `tokenresponse`로 변경합니다.\n6. jwt payload를 확인합니다.\n7. `jwtprovider`에 파싱·검증·`userid` 추출 기능을 추가합니다.\n8. `userprincipal`을 작성합니다.\n9. `jwtauthenticationfilter`를 작성합니다.\n10. `securitycontext`에 `authentication`을 저장합니다.\n11. `securityfilterchain`을 설정합니다.\n12. 공개 api와 인증 api 요청을 비교합니다.\n13. study owner와 todo author 관계를 추가합니다.\n14. `@authenticationprincipal`로 현재 사용자를 전달받습니다.\n15. service에서 작성자 권한을 검증합니다.\n16. `401`·`403` handler를 작성합니다.\n17. 전체 인증·인가 시나리오를 테스트합니다.\nsecurity 파일을 한 번에 복사하지 않습니다. 토큰 생성만 되는 상태, filter가 동작하는 상태, 접근 규칙이 적용된 상태, 작성자 검증까지 적용된 상태를 나누어 실행합니다.\n## jwt 의존성과 설정\n## jwt 라이브러리 의존성\n`build.gradle`에 프로젝트에서 사용할 jwt 라이브러리를 추가합니다. 샘플은 jjwt를 사용합니다.\n[javascript]\ndependencies {\n    implementation 'io.jsonwebtoken:jjwt-api:...'\n    runtimeonly 'io.jsonwebtoken:jjwt-impl:...'\n    runtimeonly 'io.jsonwebtoken:jjwt-jackson:...'\n}\n버전은 저장소의 `build.gradle`과 spring boot·java 버전에 맞는 현재 프로젝트 값을 사용합니다. 역할은 다음처럼 나뉩니다.\n의존성\t역할\n`jjwt-api`\t코드에서 사용하는 공개 api를 제공합니다.\n`jjwt-impl`\t실행 시 실제 구현을 제공합니다.\n`jjwt-jackson`\tjson claim 처리를 담당합니다.\n의존성을 추가한 뒤 다음 명령으로 연결 구조를 확인합니다.\n[bash]\n./gradlew dependencies\n## application.yaml 설정\n[yaml]\njwt:\n  issuer: studymate\n  secret: ${jwt_secret:local-practice-secret-key-that-is-long-enough}\n  access-token-expiration: 1800000\n설정\t의미\n`issuer`\t토큰 발급자\n`secret`\t서명 생성과 검증에 사용할 비밀 키 재료\n`access-token-expiration`\taccess token 유효 시간이며 단위는 밀리초입니다.\n`1800000`밀리초는 30분입니다.\n### secret 관리\n로컬 실습 기본값은 개발 편의를 위한 값입니다. 실제 배포 환경에서는 충분히 긴 무작위 secret을 환경변수나 비밀 관리 시스템에서 주입해야 합니다.\n[bash]\nexport jwt_secret='배포환경에서-별도로-관리하는-무작위-비밀값'\n실제 운영 secret을 git 저장소, notion 예시나 프론트엔드 코드에 기록하지 않습니다.\n## `@configurationproperties`\n[java]\n@configurationproperties(prefix = \"jwt\")\npublic record jwtproperties(\n        string issuer,\n        string secret,\n        long accesstokenexpiration\n) {\n}\n`jwt.*` 설정을 타입이 있는 java 객체로 묶습니다.\n`jwt.issuer`, `jwt.secret`, `jwt.access-token-expiration` 설정은 각각 `issuer`, `secret`, `accesstokenexpiration` 필드에 바인딩됩니다.\n설정 객체는 `@enableconfigurationproperties(jwtproperties.class)`를 통해 활성화합니다.\nspring boot는 문자열 설정을 java 타입으로 바인딩합니다. 설정 키 오타와 타입 오류를 객체 사용 지점에서 더 명확하게 관리할 수 있습니다.\n## jwt 구조와 token 생성\n## jwt를 정확히 이해하기\njwt는 claim 집합을 json 객체로 표현하고 jws 또는 jwe 구조에 담을 수 있는 표준입니다. 이 프로젝트는 **서명된 jwt**, 즉 jws 형태의 access token을 사용합니다.\ncompact jwt는 일반적으로 `header.payload.signature`처럼 점으로 구분된 세 부분으로 표현됩니다.\n### header\n토큰 타입과 서명 알고리즘 같은 정보를 담습니다.\n### payload\nclaim 집합을 담습니다.\nclaim\t저장하는 정보\n`sub`\t사용자 id\n`email`\t사용자 이메일\n`authority`\t사용자 권한\n`iss`\t토큰 발급자\n`iat`\t토큰 발급 시각\n`exp`\t토큰 만료 시각\n### signature\nheader와 payload가 발급 후 변경되지 않았는지, 서버가 가진 키로 검증할 수 있게 합니다.\n> 서명은 암호화와 다릅니다. 서명된 jwt의 payload는 base64url 디코딩으로 내용을 확인할 수 있으므로 비밀번호, db 비밀번호, api secret과 같은 민감한 값을 넣으면 안 됩니다.\n## jwttoken과 tokenresponse\n내부 토큰 결과:\n[java]\npublic record jwttoken(string accesstoken) {\n}\napi 응답 dto:\n[java]\npublic record tokenresponse(string accesstoken) {\n\n    public static tokenresponse from(\n            jwttoken token\n    ) {\n        return new tokenresponse(\n                token.accesstoken()\n        );\n    }\n}\n두 타입을 나누면 jwt 생성 결과와 외부 api 응답을 구분할 수 있습니다. 현재는 필드가 같지만 이후 refresh token이나 만료 시간이 추가될 때 책임 차이가 드러날 수 있습니다.\n### record 복습\nrecord는 생성자, 접근자, `equals`, `hashcode`, `tostring` 등을 제공합니다. 값을 읽을 때는 일반 class의 `getaccesstoken()`이 아니라 `response.accesstoken()`을 사용합니다.\n## jwtprovider bean\n[java]\n@component\npublic class jwtprovider {\n\n    private final jwtproperties properties;\n    private final secretkey key;\n\n    public jwtprovider(jwtproperties properties) {\n        this.properties = properties;\n        this.key = keys.hmacshakeyfor(\n                properties.secret()\n                        .getbytes(standardcharsets.utf_8)\n        );\n    }\n}\n`jwtprovider`는 token 생성, token 파싱, 서명과 만료 검증, claim 읽기와 `userid` 추출을 담당합니다.\ncontroller가 jwt 라이브러리를 직접 다루지 않고 authservice와 filter가 provider를 공유합니다.\n## access token 생성\n[java]\npublic jwttoken generatetoken(userentity user) {\n    long now = system.currenttimemillis();\n    long expiresat = now\n            + properties.accesstokenexpiration();\n\n    string accesstoken = generateaccesstoken(\n            user,\n            expiresat\n    );\n\n    return new jwttoken(accesstoken);\n}\n[java]\nprivate string generateaccesstoken(\n        userentity user,\n        long expiresat\n) {\n    date issuedat = new date();\n    date expiration = new date(expiresat);\n\n    return jwts.builder()\n            .issuer(properties.issuer())\n            .subject(string.valueof(user.getid()))\n            .claim(\n                    \"authority\",\n                    user.getrole().name()\n            )\n            .claim(\"email\", user.getemail())\n            .issuedat(issuedat)\n            .expiration(expiration)\n            .signwith(key)\n            .compact();\n}\n사용자 id는 표준 `subject`, 나머지는 사용자 정의 claim에 넣습니다.\n## 로그인 응답 변경\nchapter 05의 authservice는 userresponse를 반환했습니다. 이제 비밀번호 검증 후 jwt를 발급합니다.\n[java]\nprivate final jwtprovider jwtprovider;\n[java]\npublic tokenresponse login(loginrequest request) {\n    userentity user = finduserbyemailorthrow(\n            request.email()\n    );\n\n    validatepassword(\n            request.password(),\n            user.getpassword()\n    );\n\n    jwttoken token = jwtprovider.generatetoken(user);\n    return tokenresponse.from(token);\n}\n응답:\n[json]\n{\n  \"status\": 200,\n  \"message\": \"로그인에 성공했습니다.\",\n  \"data\": {\n    \"accesstoken\": \"eyj...\"\n  }\n}\n### 토큰 확인 실습\n개발용 디코더나 코드로 header와 payload를 확인할 수 있지만 실제 secret을 외부 사이트에 입력하지 않습니다. 로컬에서 만든 교육용 토큰만 사용하고, payload에 예상한 `sub`, `email`, `authority`, `exp`가 있는지 확인합니다.\n## jwt 파싱과 검증\n## claim 파싱\n[java]\npublic claims getclaims(string token) {\n    try {\n        return jwts.parser()\n                .verifywith(key)\n                .build()\n                .parsesignedclaims(token)\n                .getpayload();\n    } catch (expiredjwtexception exception) {\n        throw new expiredtokenexception();\n    } catch (malformedjwtexception exception) {\n        throw new invalidtokenexception(\n                \"jwt 형식이 올바르지 않습니다.\"\n        );\n    } catch (jwtexception\n            | illegalargumentexception exception) {\n        throw new invalidtokenexception();\n    }\n}\n검증 대상:\n- 토큰 형식\n- 서명\n- 만료 시간\n- 파싱 가능한 claim\n## 사용자 id 추출\n[java]\npublic long getuserid(string token) {\n    string subject = getclaims(token).getsubject();\n    return long.parselong(subject);\n}\n토큰에 user entity 전체를 저장하지 않습니다. 식별자를 꺼내 db의 현재 사용자 상태를 다시 조회합니다.\n1. 토큰의 userid\n2. `userrepository.findbyid()`\n3. 현재 db 사용자 확인\n권한 변경이나 사용자 삭제가 db에 반영되어 있다면 요청 시점의 정보를 사용할 수 있다는 장점이 있지만, 매 요청 db 조회 비용이 생깁니다. 현재 과정에서는 정확한 흐름을 우선합니다.\n## `validatetoken()` 설계\n[java]\npublic boolean validatetoken(string token) {\n    try {\n        getclaims(token);\n        return true;\n    } catch (expiredtokenexception\n            | invalidtokenexception exception) {\n        return false;\n    }\n}\n이 방식은 filter에서 유효 여부만 확인하기 쉽지만 만료와 형식 오류의 구체적인 이유가 사라집니다. 오류 원인을 구체적인 401 응답으로 전달하려면 예외를 유지해 security handler에 전달하는 설계도 가능합니다.\n- **boolean 반환**\n- filter 흐름 단순\n- 실패 이유 손실\n- **예외 전파**\n- 세부 오류 응답 가능\n- security 예외 흐름 설계 필요\n프로젝트의 요구에 맞게 선택하되, 현재 샘플의 동작을 먼저 이해합니다.\n## filter에서 인증 처리하기\n## filter는 controller보다 먼저 실행된다\n1. 클라이언트\n2. servlet filter chain\n3. spring security filter chain\n4. `dispatcherservlet`\n5. `controller`\n인증은 대부분의 보호된 api 앞에서 공통으로 실행되어야 하므로 controller마다 토큰 검사 코드를 반복하지 않고 filter에 둡니다.\n## spring security filter 구조\nspring security의 servlet 지원은 `filterchainproxy`를 중심으로 동작합니다.\n1. servlet container\n2. `delegatingfilterproxy`\n3. `filterchainproxy`\n4. 현재 요청에 맞는 securityfilterchain\n5. 여러 security filter 실행\n6. `dispatcherservlet`\n입문 단계에서 각 내부 filter 이름을 모두 외울 필요는 없습니다.\n- **`filterchainproxy`**\n- spring security filter 실행의 중심\n- **`securityfilterchain`**\n- 현재 요청에 어떤 security filter를 적용할지 정의\n- **`jwtauthenticationfilter`**\n- 우리가 추가하는 토큰 인증 filter\nfilter 순서가 중요한 이유는 인증 정보를 만든 뒤 인가 판단이 이루어져야 하기 때문입니다.\n## userprincipal 작성\n[java]\n@getter\npublic class userprincipal implements userdetails {\n\n    private final long userid;\n    private final string email;\n    private final userrole role;\n\n    public userprincipal(userentity user) {\n        this.userid = user.getid();\n        this.email = user.getemail();\n        this.role = user.getrole();\n    }\n\n    @override\n    public collection<? extends grantedauthority>\n    getauthorities() {\n        return list.of(\n                new simplegrantedauthority(\n                        \"role_\" + role.name()\n                )\n        );\n    }\n\n    @override\n    public string getusername() {\n        return email;\n    }\n\n    @override\n    public string getpassword() {\n        return null;\n    }\n}\n`userprincipal`은 현재 요청에서 spring security가 사용할 사용자 표현입니다.\n- **`userentity`**\n- db 영속 객체\n- **`userprincipal`**\n- 인증된 사용자를 security에서 표현\n현재 jwt 인증은 filter에서 이미 검증되었으므로 principal에 비밀번호를 보관하지 않습니다.\n## authentication 구조\nspring security의 현재 인증 정보는 다음 구조로 이해합니다.\n[plain text]\nsecuritycontextholder\n└── securitycontext\n    └── authentication\n        ├── principal\n        ├── credentials\n        └── authorities\n- `principal`: 현재 사용자, 여기서는 userprincipal\n- `credentials`: 인증 자격 정보, 인증 후에는 보통 노출하지 않음\n- `authorities`: role_user 같은 권한\n## jwtauthenticationfilter 작성\n[java]\n@component\n@requiredargsconstructor\npublic class jwtauthenticationfilter\n        extends onceperrequestfilter {\n\n    private final jwtprovider jwtprovider;\n    private final userrepository userrepository;\n\n    @override\n    protected void dofilterinternal(\n            httpservletrequest request,\n            httpservletresponse response,\n            filterchain filterchain\n    ) throws servletexception, ioexception {\n        string token = extracttoken(request);\n\n        if (token != null\n                && jwtprovider.validatetoken(token)) {\n            long userid = jwtprovider.getuserid(token);\n\n            userrepository.findbyid(userid)\n                    .ifpresent(this::setauthentication);\n        }\n\n        filterchain.dofilter(request, response);\n    }\n}\n`onceperrequestfilter`는 요청당 한 번 실행되는 filter를 작성하는 기반 클래스입니다.\n## bearer token 추출\n[java]\nprivate string extracttoken(\n        httpservletrequest request\n) {\n    string authorization = request.getheader(\n            httpheaders.authorization\n    );\n\n    if (authorization == null\n            || !authorization.startswith(\"bearer \")) {\n        return null;\n    }\n\n    string token = authorization\n            .substring(7)\n            .trim();\n\n    if (token.isempty()) {\n        return null;\n    }\n\n    return token;\n}\nheader 형식:\n[javascript]\nauthorization: bearer eyj...\n`bearer `는 일곱 문자이므로 이후 문자열이 실제 토큰입니다. 공백과 빈 토큰도 검사합니다.\n## authentication 저장\n[java]\nprivate void setauthentication(userentity user) {\n    userprincipal principal =\n            new userprincipal(user);\n\n    authentication authentication =\n            new usernamepasswordauthenticationtoken(\n                    principal,\n                    null,\n                    principal.getauthorities()\n            );\n\n    securitycontext context =\n            securitycontextholder.createemptycontext();\n    context.setauthentication(authentication);\n    securitycontextholder.setcontext(context);\n}\n처리 결과:\n1. jwt 유효\n2. db에서 user 확인\n3. userprincipal 생성\n4. authentication 생성\n5. securitycontext에 저장\n6. 이후 인가와 controller에서 현재 사용자 사용\nspring security는 요청 처리가 끝날 때 securitycontext를 정리합니다. 현재 인증 정보가 다른 요청에 잘못 남지 않도록 filter chain이 관리합니다.\n## `filterchain.dofilter()`\n[java]\nfilterchain.dofilter(request, response);\n다음 filter 또는 controller 쪽으로 요청을 계속 전달합니다. 이 호출을 빠뜨리면 요청이 controller까지 진행되지 않습니다.\n## securityfilterchain 설정\n## passwordencoder bean 중복 주의\nchapter 05에서 이미 `passwordconfig`에 passwordencoder bean을 등록했습니다. securityconfig에도 같은 타입 bean을 다시 만들면 중복 후보 문제가 생길 수 있습니다.\n- **선택 a**\n- passwordconfig 유지\n- securityconfig에는 passwordencoder bean을 만들지 않음\n- **선택 b**\n- passwordencoder bean을 securityconfig로 이동\n- 기존 passwordconfig 제거\n두 곳에 동일 bean을 복사하지 않습니다. 이 자료에서는 chapter 05의 `passwordconfig`를 유지합니다.\n## securityconfig 작성\n[java]\n@configuration\n@enablewebsecurity\n@enablemethodsecurity\n@requiredargsconstructor\npublic class securityconfig {\n\n    private final jwtauthenticationfilter\n            jwtauthenticationfilter;\n    private final jwtauthenticationentrypoint\n            authenticationentrypoint;\n    private final jwtaccessdeniedhandler\n            accessdeniedhandler;\n\n    @bean\n    public securityfilterchain securityfilterchain(\n            httpsecurity http\n    ) throws exception {\n        http\n                .csrf(abstracthttpconfigurer::disable)\n                .formlogin(abstracthttpconfigurer::disable)\n                .httpbasic(abstracthttpconfigurer::disable)\n                .logout(abstracthttpconfigurer::disable)\n                .sessionmanagement(session ->\n                        session.sessioncreationpolicy(\n                                sessioncreationpolicy.stateless\n                        )\n                )\n                .authorizehttprequests(auth -> auth\n                        .requestmatchers(\n                                \"/error\",\n                                \"/api/v1/users/signup\",\n                                \"/api/v1/auth/login\"\n                        ).permitall()\n                        .requestmatchers(\n                                httpmethod.get,\n                                \"/api/v1/studies/**\"\n                        ).permitall()\n                        .anyrequest().authenticated()\n                )\n                .exceptionhandling(exception -> exception\n                        .authenticationentrypoint(\n                                authenticationentrypoint\n                        )\n                        .accessdeniedhandler(\n                                accessdeniedhandler\n                        )\n                )\n                .addfilterbefore(\n                        jwtauthenticationfilter,\n                        usernamepasswordauthenticationfilter.class\n                );\n\n        return http.build();\n    }\n}\n## 공개 api와 보호 api\n- **`permitall`**: 인증 없이 접근할 수 있습니다.\n- `/api/v1/users/signup`\n- `/api/v1/auth/login`\n- `get /api/v1/studies/**`\n- **`authenticated`**: 유효한 인증 정보가 필요합니다.\n- study 생성·수정·삭제\n- todo 생성·수정·삭제\n- 그 밖의 보호된 요청\n회원가입과 로그인은 토큰을 발급받기 전 호출해야 하므로 공개되어야 합니다.\n## stateless\n[java]\nsessioncreationpolicy.stateless\nspring security가 http session에 인증 상태를 저장하고 다음 요청에서 복원하는 방식을 사용하지 않도록 설정합니다.\n1. 요청 1의 인증 상태를 서버 session에 저장하지 않음\n2. 요청 2는 자신의 bearer token을 다시 보내야 함\nstateless는 서버에 어떤 데이터도 저장하지 않는다는 뜻이 아닙니다. user, study와 todo는 db에 저장합니다. 여기서는 **로그인 인증 상태를 http session에 보관하지 않는다**는 의미입니다.\n## csrf를 왜 비활성화하는가\ncsrf는 브라우저가 인증 정보를 자동으로 첨부하는 상황에서 중요한 공격입니다. 현재 api는 session cookie 대신 클라이언트가 명시적으로 넣는 authorization bearer header를 사용하고, 서버 session 인증을 사용하지 않습니다. 이 구성에서는 csrf 보호를 비활성화하는 선택을 할 수 있습니다.\n[java]\n.csrf(abstracthttpconfigurer::disable)\n하지만 다음 문장처럼 외우면 안 됩니다.\n- jwt를 쓰면 무조건 csrf를 끈다\n- 부정확\njwt를 cookie에 저장하고 브라우저가 자동 전송한다면 csrf 고려가 다시 필요합니다. 인증 정보 전달 방식과 클라이언트 환경을 보고 판단해야 합니다.\n## lambda와 method reference 읽기\n[java]\n.sessionmanagement(session ->\n        session.sessioncreationpolicy(stateless)\n)\n1. spring이 session 설정 객체 전달\n2. 오른쪽 코드로 정책 설정\n[java]\n.csrf(abstracthttpconfigurer::disable)\n다음 lambda와 비슷하게 읽습니다.\n[java]\n.csrf(configurer -> configurer.disable())\n문법보다 “어떤 설정 객체에 어떤 옵션을 적용하는가”를 먼저 읽습니다.\n## 현재 사용자 사용하기\n## `@authenticationprincipal`\nfilter가 `authentication.principal`에 userprincipal을 저장했으므로 controller에서 받을 수 있습니다.\n[java]\n@postmapping\npublic responseentity<apiresponse<long>> create(\n        @requestbody @valid\n        createstudyrequest request,\n        @authenticationprincipal\n        userprincipal userprincipal\n) {\n    long studyid = studyservice.save(\n            request,\n            userprincipal.getuserid()\n    );\n\n    return apiresponse.created(\n            \"스터디를 등록했습니다.\",\n            studyid\n    );\n}\n전체 연결:\n1. `jwtauthenticationfilter`\n2. `authentication.principal = userprincipal`\n3. securitycontextholder 저장\n4. spring mvc가 @authenticationprincipal 해결\n5. controller 매개변수 전달\ncontroller가 authorization header를 다시 파싱하지 않습니다.\n## 작성자 관계와 인가\n## study owner 추가\n[java]\n@manytoone(fetch = fetchtype.lazy)\n@joincolumn(name = \"owner_id\", nullable = false)\nprivate userentity owner;\n- `tb_studies.owner_id`는 `tb_users.id`를 참조합니다.\nstudy 생성 시 현재 사용자를 조회해 owner로 저장합니다.\n[java]\n@transactional\npublic long save(\n        createstudyrequest request,\n        long currentuserid\n) {\n    userentity currentuser =\n            findcurrentuserorthrow(currentuserid);\n\n    studyentity study = new studyentity(\n            request,\n            currentuser\n    );\n\n    return studyrepository.save(study).getid();\n}\n토큰의 id를 그대로 fk 숫자로 넣는 것이 아니라 user entity 존재를 확인한 뒤 관계를 설정합니다.\n## todo author 추가\n[java]\n@manytoone(fetch = fetchtype.lazy)\n@joincolumn(name = \"author_id\", nullable = false)\nprivate userentity author;\n- `tb_todos.author_id`는 `tb_users.id`를 참조합니다.\ntodo가 속한 study와 todo를 작성한 user는 서로 다른 관계입니다.\n- **`todo.study`**\n- 어느 study의 할 일인가\n- **`todo.author`**\n- 누가 작성했는가\n## study 작성자 검증\n[java]\npublic void validateowner(long currentuserid) {\n    if (!owner.getid().equals(currentuserid)) {\n        throw new studyforbiddenexception();\n    }\n}\nservice:\n[java]\n@transactional\npublic void update(\n        long id,\n        updatestudyrequest request,\n        long currentuserid\n) {\n    studyentity study = findstudyorthrow(id);\n    study.validateowner(currentuserid);\n    study.update(request);\n}\n순서가 중요합니다.\n1. study 존재 확인\n2. 작성자 권한 확인\n3. 상태 변경\n## todo 작성자 검증\n[java]\npublic void validateauthor(long currentuserid) {\n    if (!author.getid().equals(currentuserid)) {\n        throw new todoforbiddenexception();\n    }\n}\n내용 수정, 상태 변경과 삭제 전에 호출합니다.\n- **jwt 검증**\n- 사용자 인증\n- **todo author 비교**\n- 작업 권한 인가\n## 401과 403\n### 401 unauthorized\n현재 사용자를 인증할 수 없는 상황입니다.\n- 토큰 없음\n- bearer 형식 오류\n- 서명 검증 실패\n- 만료 토큰\n- 토큰 사용자 id가 db에 없음\nspring security에서는 `authenticationentrypoint`가 인증이 필요한 요청의 실패 응답을 만들 수 있습니다.\n### 403 forbidden\n인증은 되었지만 권한이 없는 상황입니다.\n1. 사용자 1 인증 성공\n2. 사용자 2의 study 수정 시도\n3. `403 forbidden`\nspring security 접근 규칙의 권한 부족은 `accessdeniedhandler`가 처리할 수 있고, entity의 `studyforbiddenexception` 같은 도메인 인가 실패는 globalexceptionhandler에서 403으로 변환할 수 있습니다. 두 경로의 응답 모양을 일치시키는 것이 중요합니다.\n### security handler와 mvc handler의 차이\n- **controller에 도달하기 전 security filter에서 실패**\n- `authenticationentrypoint / accessdeniedhandler`\n- **controller·service 실행 중 도메인 예외**\n- `@restcontrolleradvice`\nsecurity filter에서 발생한 오류는 일반적인 controller advice 흐름에 자동으로 들어가지 않을 수 있습니다. 따라서 security 전용 handler가 필요합니다.\n## 전체 요청 흐름\n### 로그인\n1. `post /auth/login`\n2. `authcontroller`\n3. 이메일/비밀번호 검증\n4. `jwtprovider.generatetoken()`\n5. 서명된 access token\n6. `tokenresponse`\n### 인증된 study 생성\n1. `post /studies + authorization header`\n2. `filterchainproxy`\n3. `jwtauthenticationfilter`\n4. bearer token 추출\n5. jwt 검증\n6. userid 추출\n7. user 조회\n8. userprincipal과 authentication 생성\n9. securitycontext 저장\n10. 권한 규칙 통과\n11. `studycontroller`\n12. `@authenticationprincipal`\n13. `studyservice`\n14. owner 관계 저장\n### 다른 사용자의 study 수정\n1. 사용자 2의 유효한 jwt\n2. 인증 성공\n3. studycontroller 실행\n4. studyservice가 study 조회\n5. validateowner(사용자 2)\n6. owner는 사용자 1\n7. `studyforbiddenexception`\n8. 403 응답\n## 직접 확인하기\n### 인증 흐름 네 가지 비교\n1. 토큰 없이 `get /studies`\n2. 토큰 없이 `post /studies`\n3. 잘못된 토큰으로 `post /studies`\n4. 유효한 토큰으로 `post /studies`\n각 요청이 filter, controller 중 어디까지 도달하는지 중단점으로 확인합니다.\n### header 형식 실험\n[plain text]\nauthorization 없음\nauthorization: eyj...\nauthorization: bearer\nauthorization: bearer eyj...\n`extracttoken()` 결과를 비교합니다.\n### jwt 변조 실험\n로컬 교육용 토큰의 payload 문자 하나를 바꿔 서명 검증이 실패하는지 확인합니다. secret을 외부 서비스에 입력하지 않습니다.\n### 만료 실험\n로컬 설정에서 만료 시간을 매우 짧게 바꾸고 로그인 직후와 만료 후 요청을 비교한 뒤 원래 값으로 되돌립니다.\n### `filterchain.dofilter()` 제거\n임시로 호출을 제거했을 때 controller가 실행되지 않는지 확인한 뒤 즉시 복구합니다.\n### securitycontext 확인\nfilter에서 저장 직후와 controller에서 `@authenticationprincipal`을 받은 시점의 userid를 비교합니다.\n### 두 사용자 인가 테스트\n- **사용자 a 가입·로그인**\n- study 생성\n- **사용자 b 가입·로그인**\n- a의 study 수정 시도\n- 403\n- **사용자 a 토큰**\n- 자신의 study 수정\n- 성공\n### session 확인\n브라우저나 api 도구에서 서버 session 없이 각 요청에 토큰을 다시 넣어야 하는지 확인합니다. `stateless`의 의미를 실제 요청으로 설명합니다.\n## 학습 확인\n- 인증과 인가를 서로 다른 코드 위치와 실패 상태로 설명할 수 있습니다.\n- jwt의 서명과 암호화를 구분하고 payload에 민감 정보를 넣지 않아야 하는 이유를 설명할 수 있습니다.\n- filter가 controller보다 먼저 실행되는 전체 흐름을 그릴 수 있습니다.\n- filterchainproxy와 securityfilterchain의 기본 관계를 설명할 수 있습니다.\n- securitycontextholder 내부의 authentication과 principal을 설명할 수 있습니다.\n- `@authenticationprincipal` 값이 어디에서 만들어지는지 설명할 수 있습니다.\n- `stateless`가 db 비저장을 뜻하지 않는다는 점을 설명할 수 있습니다.\n- 401과 403을 구분할 수 있습니다.\n- passwordencoder bean을 설정 클래스 두 곳에 중복 등록하지 않습니다.\n- 작성자 검증이 도메인 인가 규칙이라는 점을 설명할 수 있습니다.\n## 다음 학습 주제\n현재 과정은 access token 하나로 인증 흐름을 이해하는 데 집중합니다. 이후에는 필요에 따라 다음 주제로 확장할 수 있습니다.\n- refresh token과 재발급\n- logout과 토큰 무효화 전략\n- email verification\n- controller·security 통합 테스트\n- n+1과 fetch join\n- 페이지네이션\n- 동시성 제어\n- 배포 환경 secret 관리\n새 기능은 실제 요구와 문제가 생겼을 때 추가합니다. 처음부터 모든 보안 기능과 계층을 넣지 않습니다.\n## 공식 참고 문서\n- [spring security servlet architecture](https://docs.spring.io/spring-security/reference/servlet/architecture.html)\n- [spring security authentication architecture](https://docs.spring.io/spring-security/reference/servlet/authentication/architecture.html)\n- [spring security authorization](https://docs.spring.io/spring-security/reference/servlet/authorization/index.html)\n- [spring security csrf](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html)\n- [spring security password storage](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html)\n- [rfc 7519 — json web token](https://www.rfc-editor.org/rfc/rfc7519)\n- [jjwt documentation](https://github.com/jwtk/jjwt)\n[인증·인가·filter·jwt](study-builder://page/spring-chapter-06-auth)"
  },
  {
    "id": "spring-chapter-06-auth",
    "bookId": "spring",
    "title": "인증·인가·Filter·JWT",
    "blocks": [
      {
        "id": "spring-chapter-06-auth-block-001",
        "kind": "paragraph",
        "content": "Chapter 06의 `SecurityConfig`와 JWT Filter 코드는 처음 보면 갑자기 어려워 보입니다. Controller보다 먼저 실행되는 코드가 많고, `Authentication`, `Principal`, `SecurityContext`처럼 비슷한 용어도 한꺼번에 등장하기 때문입니다.\n그래서 Security 코드를 바로 작성하기 전에 먼저 다음 질문을 생각해 봅시다.\n먼저 다음 질문을 생각해 봅시다.\n- 로그인에 성공한 뒤 다음 요청의 사용자는 어떻게 알 수 있을까요?\n- 토큰은 어디에서 검사해야 할까요?\n- Controller가 실행되기 전에 인증을 처리할 수 있을까요?\n- 로그인한 사용자와 수정할 권한이 있는 사용자는 같은 의미일까요?\n이번 내용에서는 인증과 인가를 구분하고, JWT가 어떤 정보를 담는지 확인한 뒤 Filter에서 현재 사용자 정보를 만드는 흐름을 먼저 이해합니다.\n요청의 `Authorization` Header는 JWT Filter에서 읽습니다. Filter가 Token을 검증하고 `Authentication`을 생성해 `SecurityContext`에 저장한 뒤 Controller가 실행됩니다.\n이 흐름이 이해되면 Chapter 06의 설정 코드를 외우지 않고도 각 코드가 어느 단계에 필요한지 찾을 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-002",
        "kind": "heading",
        "content": "## 학습 목표",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-003",
        "kind": "paragraph",
        "content": "다음 흐름을 자신의 말로 설명할 수 있어야 합니다.\n전체 흐름은 클라이언트 요청에서 시작합니다. `Authorization` Header의 JWT를 Filter가 검증하고 사용자를 확인한 뒤 `SecurityContext`에 인증 정보를 저장합니다. 이후 Controller가 실행되고, 필요한 기능에서는 작성자 권한까지 검사합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-004",
        "kind": "heading",
        "content": "## 1. 인증과 인가",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-005",
        "kind": "paragraph",
        "content": "두 개념을 먼저 구분합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-006",
        "kind": "heading",
        "content": "### 인증, Authentication",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-007",
        "kind": "paragraph",
        "content": "누구인지 확인하는 과정입니다.\n인증에는 이메일과 비밀번호 확인, JWT 검증과 현재 사용자 식별이 포함됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-008",
        "kind": "heading",
        "content": "### 인가, Authorization",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-009",
        "kind": "paragraph",
        "content": "확인된 사용자가 해당 작업을 할 수 있는지 판단하는 과정입니다.\n인가는 현재 사용자가 로그인한 사용자인지, 해당 Study의 작성자인지, 관리자 권한을 가지고 있는지 판단하는 과정입니다.\n사용자 A라는 사실을 확인하는 것은 **인증**이고, 사용자 A가 Study 1을 수정할 수 있는지 판단하는 것은 **인가**입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-010",
        "kind": "heading",
        "content": "## 2. 비밀번호는 복호화하지 않는다",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-011",
        "kind": "paragraph",
        "content": "회원가입에서 비밀번호를 그대로 저장하면 DB가 노출되었을 때 모든 사용자의 비밀번호가 바로 드러납니다.\nStudyMate에서는 `PasswordEncoder`로 비밀번호를 단방향 변환해 저장하고 로그인 때 `matches`로 비교합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-012",
        "kind": "code",
        "content": "[java]\nString encodedPassword = passwordEncoder.encode(rawPassword);",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-013",
        "kind": "code",
        "content": "[java]\npasswordEncoder.matches(rawPassword, encodedPassword);",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-014",
        "kind": "paragraph",
        "content": "비밀번호 저장에서 중요한 점은 다음과 같습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-015",
        "kind": "table",
        "content": "방식\t특징\n암호화\t키를 이용해 원문으로 복호화할 수 있는 방식이 존재합니다.\n비밀번호 해시\t원문을 되돌리기보다 입력값이 저장값과 일치하는지 검증하는 데 사용합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-06-auth-block-016",
        "kind": "paragraph",
        "content": "`BCryptPasswordEncoder`는 같은 비밀번호를 여러 번 encode해도 결과 문자열이 달라질 수 있습니다. 따라서 문자열을 직접 비교하지 않고 `matches`를 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-017",
        "kind": "heading",
        "content": "## 3. 로그인 이후의 문제",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-018",
        "kind": "paragraph",
        "content": "Chapter 05에서 로그인 요청 한 번은 검증할 수 있습니다.\n`POST /api/v1/auth/login` 요청에서는 이메일과 비밀번호를 확인해 로그인 성공 여부를 판단합니다.\n하지만 다음 요청에서 서버는 사용자가 누구인지 다시 알아야 합니다.\n하지만 이후 `POST /api/v1/studies` 요청에서는 별도의 인증 정보가 없다면 누가 Study를 만드는지 알 수 없습니다.\n매 요청마다 이메일과 비밀번호를 Body로 보내는 방식은 적절하지 않습니다. Chapter 06에서는 로그인 성공 시 Access Token을 발급하고 이후 요청 Header에 전달합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-019",
        "kind": "heading",
        "content": "## 4. JWT",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-020",
        "kind": "paragraph",
        "content": "JWT는 두 당사자 사이에 전달할 Claim 집합을 작고 URL-safe한 문자열로 표현하는 표준 형식입니다.\n일반적인 서명된 JWT는 점으로 구분된 세 부분으로 보입니다.\n일반적인 서명된 JWT는 `header.payload.signature`처럼 점으로 구분된 세 부분으로 표현됩니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-021",
        "kind": "heading",
        "content": "### Header",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-022",
        "kind": "paragraph",
        "content": "사용한 토큰 타입과 서명 알고리즘 같은 정보를 담습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-023",
        "kind": "heading",
        "content": "### Payload",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-024",
        "kind": "paragraph",
        "content": "Claim을 담습니다.\nStudyMate 예시:",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-025",
        "kind": "table",
        "content": "Claim\t의미\n`sub`\t사용자 ID\n`email`\t사용자 이메일\n`authority`\t사용자 권한\n`iss`\t토큰 발급자\n`exp`\t토큰 만료 시각",
        "type": "table"
      },
      {
        "id": "spring-chapter-06-auth-block-026",
        "kind": "heading",
        "content": "### Signature",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-027",
        "kind": "paragraph",
        "content": "Header와 Payload가 발급 후 변경되지 않았는지 검증할 수 있게 합니다.\n> 서명된 JWT의 Payload는 암호화된 비밀 공간이 아닙니다. Base64URL 디코딩으로 내용을 볼 수 있으므로 비밀번호나 민감한 비밀값을 넣지 않습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-028",
        "kind": "heading",
        "content": "## 5. Bearer Token Header",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-029",
        "kind": "paragraph",
        "content": "클라이언트는 로그인 후 받은 Access Token을 다음 요청 Header에 넣습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-030",
        "kind": "code",
        "content": "[javascript]\nAuthorization: Bearer eyJ...",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-031",
        "kind": "paragraph",
        "content": "`Bearer` 뒤에 공백을 두고 토큰을 전달합니다.\n`Authorization`은 인증 정보를 담는 Header 이름이고, `Bearer`는 해당 Token을 가진 주체가 사용하는 인증 방식임을 나타냅니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-032",
        "kind": "heading",
        "content": "## 6. Servlet Filter",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-033",
        "kind": "paragraph",
        "content": "Filter는 Controller보다 먼저 HTTP 요청과 응답을 처리할 수 있는 구성 요소입니다.\n클라이언트 요청은 여러 Filter를 차례로 통과한 뒤 `DispatcherServlet`과 Controller에 도달합니다.\nFilter는 다음 작업에 적합합니다.\n- 모든 요청의 Header 확인\n- 인증 정보 생성\n- 공통 보안 처리\n- 요청을 다음 단계로 전달하거나 차단",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-034",
        "kind": "code",
        "content": "[java]\nfilterChain.doFilter(request, response);",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-035",
        "kind": "paragraph",
        "content": "이 코드는 다음 Filter 또는 Controller 쪽으로 요청을 계속 전달합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-036",
        "kind": "heading",
        "content": "## 7. `OncePerRequestFilter`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-037",
        "kind": "paragraph",
        "content": "StudyMate의 JWT Filter는 `OncePerRequestFilter`를 상속합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-038",
        "kind": "code",
        "content": "[java]\npublic class JwtAuthenticationFilter\n        extends OncePerRequestFilter {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-039",
        "kind": "paragraph",
        "content": "이 클래스는 요청당 한 번 실행되는 Filter를 작성하기 위한 기반 클래스로 사용합니다.\n핵심 메서드는 다음과 같습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-040",
        "kind": "code",
        "content": "[java]\n@Override\nprotected void doFilterInternal(\n        HttpServletRequest request,\n        HttpServletResponse response,\n        FilterChain filterChain\n) {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-041",
        "kind": "paragraph",
        "content": "입문 단계에서는 Servlet API의 모든 메서드를 외울 필요가 없습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-042",
        "kind": "table",
        "content": "매개변수\t역할\n`request`\t들어온 HTTP 요청에서 Header 등의 값을 읽습니다.\n`response`\t필요한 경우 HTTP 응답을 작성합니다.\n`filterChain`\t요청을 다음 Filter 또는 Controller 방향으로 전달합니다.",
        "type": "table"
      },
      {
        "id": "spring-chapter-06-auth-block-043",
        "kind": "heading",
        "content": "## 8. JWT Filter 흐름",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-044",
        "kind": "paragraph",
        "content": "JWT Filter는 다음 순서로 동작합니다.\n1. `Authorization` Header를 읽습니다.\n2. 값이 `Bearer `로 시작하는지 확인합니다.\n3. Token 문자열을 추출합니다.\n4. 서명과 만료를 검증합니다.\n5. Token에서 `userId`를 읽습니다.\n6. DB에서 User를 조회합니다.\n7. `UserPrincipal`을 생성합니다.\n8. `Authentication`을 생성합니다.\n9. `SecurityContextHolder`에 저장합니다.\n10. 요청을 다음 Filter로 전달합니다.\n잘못된 토큰을 인증 성공으로 처리해서는 안 됩니다. 토큰이 없거나 유효하지 않은 요청은 인증 정보 없이 다음 단계로 이동하거나 보안 설정에 따라 즉시 실패 응답을 만들 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-045",
        "kind": "heading",
        "content": "## 9. Spring Security Filter Chain",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-046",
        "kind": "paragraph",
        "content": "Spring Security의 Servlet 지원은 Filter 기반으로 동작합니다. `SecurityFilterChain`은 현재 요청에 적용할 Security Filter들을 구성합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-047",
        "kind": "code",
        "content": "[java]\n@Bean\npublic SecurityFilterChain securityFilterChain(\n        HttpSecurity http\n) throws Exception {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-048",
        "kind": "paragraph",
        "content": "`FilterChainProxy`는 현재 요청에 맞는 `SecurityFilterChain`을 선택하고, 그 안에 등록된 Security Filter를 정해진 순서대로 실행합니다.\n커스텀 JWT Filter는 인증이 필요한 적절한 위치에 추가합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-049",
        "kind": "code",
        "content": "[java]\n.addFilterBefore(\n        jwtAuthenticationFilter,\n        UsernamePasswordAuthenticationFilter.class\n)",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-050",
        "kind": "paragraph",
        "content": "이 코드는 JWT Filter를 지정한 Filter보다 앞에 배치한다는 뜻입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-051",
        "kind": "heading",
        "content": "## 10. 공개 요청과 인증 요청",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-052",
        "kind": "code",
        "content": "[java]\n.requestMatchers(\n        \"/api/v1/users/signup\",\n        \"/api/v1/auth/login\"\n).permitAll()\n.anyRequest().authenticated()",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-053",
        "kind": "paragraph",
        "content": "`permitAll()`은 인증 정보 없이 접근을 허용하고, `authenticated()`는 인증된 사용자에게만 접근을 허용합니다.\n회원가입과 로그인은 토큰을 받기 전 사용하는 API이므로 공개되어야 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-054",
        "kind": "heading",
        "content": "## 11. Stateless",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-055",
        "kind": "paragraph",
        "content": "JWT 기반 API에서는 서버 세션에 로그인 상태를 저장하지 않는 구성을 사용할 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-056",
        "kind": "code",
        "content": "[java]\n.sessionManagement(session ->\n        session.sessionCreationPolicy(\n                SessionCreationPolicy.STATELESS\n        )\n)",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-057",
        "kind": "paragraph",
        "content": "`STATELESS`는 Spring Security가 사용자 로그인 상태를 HTTP Session에 저장해 다음 요청에서 복원하는 방식을 사용하지 않도록 설정합니다.\n각 요청은 자신이 필요한 인증 정보를 Token으로 전달합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-058",
        "kind": "heading",
        "content": "## 12. SecurityContextHolder",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-059",
        "kind": "paragraph",
        "content": "Spring Security는 현재 인증된 사용자 정보를 `SecurityContextHolder`에 저장합니다.\nSpring Security의 인증 정보는 `SecurityContextHolder` 안의 `SecurityContext`에 저장됩니다. 그 안의 `Authentication`이 현재 사용자를 나타내는 `principal`과 권한인 `authorities`를 가집니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-060",
        "kind": "heading",
        "content": "### Authentication",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-061",
        "kind": "paragraph",
        "content": "현재 인증 정보입니다.\n- `principal`: 사용자를 나타내는 객체\n- `credentials`: 인증에 사용한 자격 정보\n- `authorities`: 사용자가 가진 권한",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-062",
        "kind": "heading",
        "content": "### Principal",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-063",
        "kind": "paragraph",
        "content": "현재 사용자를 표현합니다. StudyMate에서는 `UserPrincipal`에 사용자 ID와 권한을 담습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-064",
        "kind": "heading",
        "content": "## 13. `@AuthenticationPrincipal`",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-065",
        "kind": "paragraph",
        "content": "Controller에서는 현재 인증 객체에서 principal을 매개변수로 받을 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-066",
        "kind": "code",
        "content": "[java]\npublic ResponseEntity<?> create(\n        @AuthenticationPrincipal UserPrincipal userPrincipal\n) {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-067",
        "kind": "paragraph",
        "content": "`JwtAuthenticationFilter`가 `Authentication`의 principal에 `UserPrincipal`을 저장하면, Spring MVC가 이를 `@AuthenticationPrincipal` 매개변수로 전달합니다.\nController는 `userPrincipal.getUserId()`를 Service로 전달해 누가 작업하는지 알려 줄 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-068",
        "kind": "heading",
        "content": "## 14. 401과 403",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-069",
        "kind": "heading",
        "content": "### 401 Unauthorized",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-070",
        "kind": "paragraph",
        "content": "현재 사용자를 인증할 수 없습니다.\n`401 Unauthorized`는 Token이 없거나, 만료되었거나, 형식이 잘못되었거나, 서명 검증에 실패해 사용자를 인증할 수 없을 때 사용합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-071",
        "kind": "heading",
        "content": "### 403 Forbidden",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-072",
        "kind": "paragraph",
        "content": "인증은 되었지만 요청한 작업 권한이 없습니다.\n사용자 A로 인증에는 성공했지만 사용자 B의 Study를 수정하려 한다면 권한이 없으므로 `403 Forbidden`을 반환합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-073",
        "kind": "heading",
        "content": "## 15. 작성자 검증",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-074",
        "kind": "code",
        "content": "[java]\npublic void validateOwner(Long ownerId) {\n    if (!this.owner.getId().equals(ownerId)) {\n        throw new StudyForbiddenException();\n    }\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-075",
        "kind": "paragraph",
        "content": "이 메서드는 인증이 아니라 인가를 수행합니다.\n인증을 통해 `currentUserId`를 얻고, 인가 단계에서 그 값이 Study의 `ownerId`와 같은지 확인합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-076",
        "kind": "heading",
        "content": "## 16. Lambda 읽기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-077",
        "kind": "paragraph",
        "content": "Security 설정에는 lambda가 많이 나옵니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-078",
        "kind": "code",
        "content": "[java]\n.sessionManagement(session ->\n        session.sessionCreationPolicy(STATELESS)\n)",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-079",
        "kind": "paragraph",
        "content": "다음처럼 읽습니다.\n이 lambda는 Spring이 전달한 `session` 설정 객체의 `sessionCreationPolicy` 값을 지정하는 코드로 읽습니다.\nlambda는 이름 없는 함수 표현이며 왼쪽은 전달받는 값, 오른쪽은 실행할 코드입니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-080",
        "kind": "heading",
        "content": "## 17. Method Reference 읽기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-081",
        "kind": "code",
        "content": "[java]\n.csrf(AbstractHttpConfigurer::disable)",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-082",
        "kind": "paragraph",
        "content": "Method Reference는 기존 메서드를 이름으로 참조하는 축약 문법입니다.\n다음 lambda와 비슷한 의미로 읽을 수 있습니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-083",
        "kind": "code",
        "content": "[java]\n.csrf(configurer -> configurer.disable())",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-084",
        "kind": "paragraph",
        "content": "Chapter 06에서는 문법 자체를 새로 작성하기보다 둘의 대응 관계를 보고 읽는 연습을 합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-085",
        "kind": "heading",
        "content": "## 18. Record 읽기",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-086",
        "kind": "code",
        "content": "[java]\npublic record TokenResponse(String accessToken) {\n}",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-087",
        "kind": "paragraph",
        "content": "Record는 데이터를 전달하는 간단한 클래스를 적은 코드로 표현합니다. 컴포넌트에 대한 접근자, 생성자, `equals`, `hashCode`, `toString` 등이 자동으로 만들어집니다.\n일반 Getter와 접근자 이름이 다릅니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-088",
        "kind": "code",
        "content": "[java]\ntokenResponse.accessToken();",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-089",
        "kind": "code",
        "content": "[java]\n// getAccessToken()이 아님",
        "type": "code"
      },
      {
        "id": "spring-chapter-06-auth-block-090",
        "kind": "paragraph",
        "content": "Chapter 06에서 갑자기 Record로 전환하지 않도록 이 페이지에서 먼저 일반 class 버전과 비교합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-091",
        "kind": "heading",
        "content": "## 19. 직접 실습 순서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-092",
        "kind": "paragraph",
        "content": "1. 인증과 인가 예시를 각각 하나씩 작성합니다.\n2. 로그인 성공 후 Token이 없다면 다음 요청에서 사용자를 알 수 없는 이유를 설명합니다.\n3. 가짜 JWT 문자열을 점 기준으로 나누어 Header·Payload·Signature 위치를 확인합니다.\n4. Filter → Controller 흐름을 종이에 그립니다.\n5. `Authorization: Bearer ...`에서 토큰만 추출하는 코드를 작성합니다.\n6. lambda 설정 한 줄을 일반적인 설명 문장으로 바꿔 읽습니다.\n7. `UserPrincipal`이 `SecurityContextHolder`에 들어가고 `@AuthenticationPrincipal`로 나오는 흐름을 따라갑니다.\n8. 토큰 없음, 잘못된 토큰, 다른 사용자 리소스 수정 요청을 각각 보내 401과 403을 구분합니다.",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-093",
        "kind": "heading",
        "content": "## 이 단계에서 알아야 하는 범위",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-094",
        "kind": "heading",
        "content": "### 반드시 이해",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-095",
        "kind": "paragraph",
        "content": "- 인증과 인가의 차이\n- 비밀번호는 원문 저장이나 복호화 방식으로 처리하지 않는다는 점\n- JWT Payload는 비밀 공간이 아니라는 점\n- Authorization Bearer Header\n- Filter가 Controller보다 먼저 실행된다는 점\n- SecurityContextHolder, Authentication, Principal의 관계\n- 401과 403의 차이\n- `@AuthenticationPrincipal`의 값이 어디에서 오는지",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-096",
        "kind": "heading",
        "content": "### 코드에서 확인",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-097",
        "kind": "paragraph",
        "content": "- SecurityFilterChain의 요청 허용 규칙\n- JWT 검증과 사용자 조회\n- custom Filter 위치\n- lambda와 method reference 읽기\n- record DTO",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-098",
        "kind": "heading",
        "content": "### 나중에 학습",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-099",
        "kind": "paragraph",
        "content": "- Refresh Token과 회전 전략\n- Logout과 Token Blocklist\n- 비대칭키 JWT\n- OAuth 2.0과 OpenID Connect\n- CSRF의 전체 공격 모델\n- SecurityContext 저장 전략과 비동기 전파\n- JWT BCP의 세부 보안 요구사항",
        "type": "paragraph"
      },
      {
        "id": "spring-chapter-06-auth-block-100",
        "kind": "heading",
        "content": "## 공식 참고 문서",
        "type": "heading"
      },
      {
        "id": "spring-chapter-06-auth-block-101",
        "kind": "paragraph",
        "content": "- [Spring Security Servlet Architecture](https://docs.spring.io/spring-security/reference/servlet/architecture.html)\n- [Spring Security Authentication Architecture](https://docs.spring.io/spring-security/reference/servlet/authentication/architecture.html)\n- [Spring Security MVC Integration](https://docs.spring.io/spring-security/reference/servlet/integrations/mvc.html)\n- [Spring Security PasswordEncoder](https://docs.spring.io/spring-security/reference/servlet/authentication/passwords/password-encoder.html)\n- [RFC 7519: JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519)\n- [Java Record Classes](https://docs.oracle.com/en/java/javase/21/language/records.html)\n- [Java Method References](https://docs.oracle.com/javase/tutorial/java/javaOO/methodreferences.html)",
        "type": "paragraph"
      }
    ],
    "sourcePageId": "3a26e559a650816cba70c6fbc57e5300",
    "sourceFile": "notion/chapter-06-auth-jwt.md",
    "chapterLabel": "Chapter 06 · 보충 개념",
    "objective": "인증과 인가, Filter, SecurityContext와 JWT의 관계를 정리합니다.",
    "readingMinutes": 25,
    "order": 71,
    "parentId": "spring-chapter-06",
    "practiceUnitIds": [],
    "readOnly": true,
    "kind": "course",
    "searchText": "인증·인가·filter·jwt\n인증과 인가, filter, securitycontext와 jwt의 관계를 정리합니다.\nchapter 06의 `securityconfig`와 jwt filter 코드는 처음 보면 갑자기 어려워 보입니다. controller보다 먼저 실행되는 코드가 많고, `authentication`, `principal`, `securitycontext`처럼 비슷한 용어도 한꺼번에 등장하기 때문입니다.\n그래서 security 코드를 바로 작성하기 전에 먼저 다음 질문을 생각해 봅시다.\n먼저 다음 질문을 생각해 봅시다.\n- 로그인에 성공한 뒤 다음 요청의 사용자는 어떻게 알 수 있을까요?\n- 토큰은 어디에서 검사해야 할까요?\n- controller가 실행되기 전에 인증을 처리할 수 있을까요?\n- 로그인한 사용자와 수정할 권한이 있는 사용자는 같은 의미일까요?\n이번 내용에서는 인증과 인가를 구분하고, jwt가 어떤 정보를 담는지 확인한 뒤 filter에서 현재 사용자 정보를 만드는 흐름을 먼저 이해합니다.\n요청의 `authorization` header는 jwt filter에서 읽습니다. filter가 token을 검증하고 `authentication`을 생성해 `securitycontext`에 저장한 뒤 controller가 실행됩니다.\n이 흐름이 이해되면 chapter 06의 설정 코드를 외우지 않고도 각 코드가 어느 단계에 필요한지 찾을 수 있습니다.\n## 학습 목표\n다음 흐름을 자신의 말로 설명할 수 있어야 합니다.\n전체 흐름은 클라이언트 요청에서 시작합니다. `authorization` header의 jwt를 filter가 검증하고 사용자를 확인한 뒤 `securitycontext`에 인증 정보를 저장합니다. 이후 controller가 실행되고, 필요한 기능에서는 작성자 권한까지 검사합니다.\n## 1. 인증과 인가\n두 개념을 먼저 구분합니다.\n### 인증, authentication\n누구인지 확인하는 과정입니다.\n인증에는 이메일과 비밀번호 확인, jwt 검증과 현재 사용자 식별이 포함됩니다.\n### 인가, authorization\n확인된 사용자가 해당 작업을 할 수 있는지 판단하는 과정입니다.\n인가는 현재 사용자가 로그인한 사용자인지, 해당 study의 작성자인지, 관리자 권한을 가지고 있는지 판단하는 과정입니다.\n사용자 a라는 사실을 확인하는 것은 **인증**이고, 사용자 a가 study 1을 수정할 수 있는지 판단하는 것은 **인가**입니다.\n## 2. 비밀번호는 복호화하지 않는다\n회원가입에서 비밀번호를 그대로 저장하면 db가 노출되었을 때 모든 사용자의 비밀번호가 바로 드러납니다.\nstudymate에서는 `passwordencoder`로 비밀번호를 단방향 변환해 저장하고 로그인 때 `matches`로 비교합니다.\n[java]\nstring encodedpassword = passwordencoder.encode(rawpassword);\n[java]\npasswordencoder.matches(rawpassword, encodedpassword);\n비밀번호 저장에서 중요한 점은 다음과 같습니다.\n방식\t특징\n암호화\t키를 이용해 원문으로 복호화할 수 있는 방식이 존재합니다.\n비밀번호 해시\t원문을 되돌리기보다 입력값이 저장값과 일치하는지 검증하는 데 사용합니다.\n`bcryptpasswordencoder`는 같은 비밀번호를 여러 번 encode해도 결과 문자열이 달라질 수 있습니다. 따라서 문자열을 직접 비교하지 않고 `matches`를 사용합니다.\n## 3. 로그인 이후의 문제\nchapter 05에서 로그인 요청 한 번은 검증할 수 있습니다.\n`post /api/v1/auth/login` 요청에서는 이메일과 비밀번호를 확인해 로그인 성공 여부를 판단합니다.\n하지만 다음 요청에서 서버는 사용자가 누구인지 다시 알아야 합니다.\n하지만 이후 `post /api/v1/studies` 요청에서는 별도의 인증 정보가 없다면 누가 study를 만드는지 알 수 없습니다.\n매 요청마다 이메일과 비밀번호를 body로 보내는 방식은 적절하지 않습니다. chapter 06에서는 로그인 성공 시 access token을 발급하고 이후 요청 header에 전달합니다.\n## 4. jwt\njwt는 두 당사자 사이에 전달할 claim 집합을 작고 url-safe한 문자열로 표현하는 표준 형식입니다.\n일반적인 서명된 jwt는 점으로 구분된 세 부분으로 보입니다.\n일반적인 서명된 jwt는 `header.payload.signature`처럼 점으로 구분된 세 부분으로 표현됩니다.\n### header\n사용한 토큰 타입과 서명 알고리즘 같은 정보를 담습니다.\n### payload\nclaim을 담습니다.\nstudymate 예시:\nclaim\t의미\n`sub`\t사용자 id\n`email`\t사용자 이메일\n`authority`\t사용자 권한\n`iss`\t토큰 발급자\n`exp`\t토큰 만료 시각\n### signature\nheader와 payload가 발급 후 변경되지 않았는지 검증할 수 있게 합니다.\n> 서명된 jwt의 payload는 암호화된 비밀 공간이 아닙니다. base64url 디코딩으로 내용을 볼 수 있으므로 비밀번호나 민감한 비밀값을 넣지 않습니다.\n## 5. bearer token header\n클라이언트는 로그인 후 받은 access token을 다음 요청 header에 넣습니다.\n[javascript]\nauthorization: bearer eyj...\n`bearer` 뒤에 공백을 두고 토큰을 전달합니다.\n`authorization`은 인증 정보를 담는 header 이름이고, `bearer`는 해당 token을 가진 주체가 사용하는 인증 방식임을 나타냅니다.\n## 6. servlet filter\nfilter는 controller보다 먼저 http 요청과 응답을 처리할 수 있는 구성 요소입니다.\n클라이언트 요청은 여러 filter를 차례로 통과한 뒤 `dispatcherservlet`과 controller에 도달합니다.\nfilter는 다음 작업에 적합합니다.\n- 모든 요청의 header 확인\n- 인증 정보 생성\n- 공통 보안 처리\n- 요청을 다음 단계로 전달하거나 차단\n[java]\nfilterchain.dofilter(request, response);\n이 코드는 다음 filter 또는 controller 쪽으로 요청을 계속 전달합니다.\n## 7. `onceperrequestfilter`\nstudymate의 jwt filter는 `onceperrequestfilter`를 상속합니다.\n[java]\npublic class jwtauthenticationfilter\n        extends onceperrequestfilter {\n}\n이 클래스는 요청당 한 번 실행되는 filter를 작성하기 위한 기반 클래스로 사용합니다.\n핵심 메서드는 다음과 같습니다.\n[java]\n@override\nprotected void dofilterinternal(\n        httpservletrequest request,\n        httpservletresponse response,\n        filterchain filterchain\n) {\n}\n입문 단계에서는 servlet api의 모든 메서드를 외울 필요가 없습니다.\n매개변수\t역할\n`request`\t들어온 http 요청에서 header 등의 값을 읽습니다.\n`response`\t필요한 경우 http 응답을 작성합니다.\n`filterchain`\t요청을 다음 filter 또는 controller 방향으로 전달합니다.\n## 8. jwt filter 흐름\njwt filter는 다음 순서로 동작합니다.\n1. `authorization` header를 읽습니다.\n2. 값이 `bearer `로 시작하는지 확인합니다.\n3. token 문자열을 추출합니다.\n4. 서명과 만료를 검증합니다.\n5. token에서 `userid`를 읽습니다.\n6. db에서 user를 조회합니다.\n7. `userprincipal`을 생성합니다.\n8. `authentication`을 생성합니다.\n9. `securitycontextholder`에 저장합니다.\n10. 요청을 다음 filter로 전달합니다.\n잘못된 토큰을 인증 성공으로 처리해서는 안 됩니다. 토큰이 없거나 유효하지 않은 요청은 인증 정보 없이 다음 단계로 이동하거나 보안 설정에 따라 즉시 실패 응답을 만들 수 있습니다.\n## 9. spring security filter chain\nspring security의 servlet 지원은 filter 기반으로 동작합니다. `securityfilterchain`은 현재 요청에 적용할 security filter들을 구성합니다.\n[java]\n@bean\npublic securityfilterchain securityfilterchain(\n        httpsecurity http\n) throws exception {\n}\n`filterchainproxy`는 현재 요청에 맞는 `securityfilterchain`을 선택하고, 그 안에 등록된 security filter를 정해진 순서대로 실행합니다.\n커스텀 jwt filter는 인증이 필요한 적절한 위치에 추가합니다.\n[java]\n.addfilterbefore(\n        jwtauthenticationfilter,\n        usernamepasswordauthenticationfilter.class\n)\n이 코드는 jwt filter를 지정한 filter보다 앞에 배치한다는 뜻입니다.\n## 10. 공개 요청과 인증 요청\n[java]\n.requestmatchers(\n        \"/api/v1/users/signup\",\n        \"/api/v1/auth/login\"\n).permitall()\n.anyrequest().authenticated()\n`permitall()`은 인증 정보 없이 접근을 허용하고, `authenticated()`는 인증된 사용자에게만 접근을 허용합니다.\n회원가입과 로그인은 토큰을 받기 전 사용하는 api이므로 공개되어야 합니다.\n## 11. stateless\njwt 기반 api에서는 서버 세션에 로그인 상태를 저장하지 않는 구성을 사용할 수 있습니다.\n[java]\n.sessionmanagement(session ->\n        session.sessioncreationpolicy(\n                sessioncreationpolicy.stateless\n        )\n)\n`stateless`는 spring security가 사용자 로그인 상태를 http session에 저장해 다음 요청에서 복원하는 방식을 사용하지 않도록 설정합니다.\n각 요청은 자신이 필요한 인증 정보를 token으로 전달합니다.\n## 12. securitycontextholder\nspring security는 현재 인증된 사용자 정보를 `securitycontextholder`에 저장합니다.\nspring security의 인증 정보는 `securitycontextholder` 안의 `securitycontext`에 저장됩니다. 그 안의 `authentication`이 현재 사용자를 나타내는 `principal`과 권한인 `authorities`를 가집니다.\n### authentication\n현재 인증 정보입니다.\n- `principal`: 사용자를 나타내는 객체\n- `credentials`: 인증에 사용한 자격 정보\n- `authorities`: 사용자가 가진 권한\n### principal\n현재 사용자를 표현합니다. studymate에서는 `userprincipal`에 사용자 id와 권한을 담습니다.\n## 13. `@authenticationprincipal`\ncontroller에서는 현재 인증 객체에서 principal을 매개변수로 받을 수 있습니다.\n[java]\npublic responseentity<?> create(\n        @authenticationprincipal userprincipal userprincipal\n) {\n}\n`jwtauthenticationfilter`가 `authentication`의 principal에 `userprincipal`을 저장하면, spring mvc가 이를 `@authenticationprincipal` 매개변수로 전달합니다.\ncontroller는 `userprincipal.getuserid()`를 service로 전달해 누가 작업하는지 알려 줄 수 있습니다.\n## 14. 401과 403\n### 401 unauthorized\n현재 사용자를 인증할 수 없습니다.\n`401 unauthorized`는 token이 없거나, 만료되었거나, 형식이 잘못되었거나, 서명 검증에 실패해 사용자를 인증할 수 없을 때 사용합니다.\n### 403 forbidden\n인증은 되었지만 요청한 작업 권한이 없습니다.\n사용자 a로 인증에는 성공했지만 사용자 b의 study를 수정하려 한다면 권한이 없으므로 `403 forbidden`을 반환합니다.\n## 15. 작성자 검증\n[java]\npublic void validateowner(long ownerid) {\n    if (!this.owner.getid().equals(ownerid)) {\n        throw new studyforbiddenexception();\n    }\n}\n이 메서드는 인증이 아니라 인가를 수행합니다.\n인증을 통해 `currentuserid`를 얻고, 인가 단계에서 그 값이 study의 `ownerid`와 같은지 확인합니다.\n## 16. lambda 읽기\nsecurity 설정에는 lambda가 많이 나옵니다.\n[java]\n.sessionmanagement(session ->\n        session.sessioncreationpolicy(stateless)\n)\n다음처럼 읽습니다.\n이 lambda는 spring이 전달한 `session` 설정 객체의 `sessioncreationpolicy` 값을 지정하는 코드로 읽습니다.\nlambda는 이름 없는 함수 표현이며 왼쪽은 전달받는 값, 오른쪽은 실행할 코드입니다.\n## 17. method reference 읽기\n[java]\n.csrf(abstracthttpconfigurer::disable)\nmethod reference는 기존 메서드를 이름으로 참조하는 축약 문법입니다.\n다음 lambda와 비슷한 의미로 읽을 수 있습니다.\n[java]\n.csrf(configurer -> configurer.disable())\nchapter 06에서는 문법 자체를 새로 작성하기보다 둘의 대응 관계를 보고 읽는 연습을 합니다.\n## 18. record 읽기\n[java]\npublic record tokenresponse(string accesstoken) {\n}\nrecord는 데이터를 전달하는 간단한 클래스를 적은 코드로 표현합니다. 컴포넌트에 대한 접근자, 생성자, `equals`, `hashcode`, `tostring` 등이 자동으로 만들어집니다.\n일반 getter와 접근자 이름이 다릅니다.\n[java]\ntokenresponse.accesstoken();\n[java]\n// getaccesstoken()이 아님\nchapter 06에서 갑자기 record로 전환하지 않도록 이 페이지에서 먼저 일반 class 버전과 비교합니다.\n## 19. 직접 실습 순서\n1. 인증과 인가 예시를 각각 하나씩 작성합니다.\n2. 로그인 성공 후 token이 없다면 다음 요청에서 사용자를 알 수 없는 이유를 설명합니다.\n3. 가짜 jwt 문자열을 점 기준으로 나누어 header·payload·signature 위치를 확인합니다.\n4. filter → controller 흐름을 종이에 그립니다.\n5. `authorization: bearer ...`에서 토큰만 추출하는 코드를 작성합니다.\n6. lambda 설정 한 줄을 일반적인 설명 문장으로 바꿔 읽습니다.\n7. `userprincipal`이 `securitycontextholder`에 들어가고 `@authenticationprincipal`로 나오는 흐름을 따라갑니다.\n8. 토큰 없음, 잘못된 토큰, 다른 사용자 리소스 수정 요청을 각각 보내 401과 403을 구분합니다.\n## 이 단계에서 알아야 하는 범위\n### 반드시 이해\n- 인증과 인가의 차이\n- 비밀번호는 원문 저장이나 복호화 방식으로 처리하지 않는다는 점\n- jwt payload는 비밀 공간이 아니라는 점\n- authorization bearer header\n- filter가 controller보다 먼저 실행된다는 점\n- securitycontextholder, authentication, principal의 관계\n- 401과 403의 차이\n- `@authenticationprincipal`의 값이 어디에서 오는지\n### 코드에서 확인\n- securityfilterchain의 요청 허용 규칙\n- jwt 검증과 사용자 조회\n- custom filter 위치\n- lambda와 method reference 읽기\n- record dto\n### 나중에 학습\n- refresh token과 회전 전략\n- logout과 token blocklist\n- 비대칭키 jwt\n- oauth 2.0과 openid connect\n- csrf의 전체 공격 모델\n- securitycontext 저장 전략과 비동기 전파\n- jwt bcp의 세부 보안 요구사항\n## 공식 참고 문서\n- [spring security servlet architecture](https://docs.spring.io/spring-security/reference/servlet/architecture.html)\n- [spring security authentication architecture](https://docs.spring.io/spring-security/reference/servlet/authentication/architecture.html)\n- [spring security mvc integration](https://docs.spring.io/spring-security/reference/servlet/integrations/mvc.html)\n- [spring security passwordencoder](https://docs.spring.io/spring-security/reference/servlet/authentication/passwords/password-encoder.html)\n- [rfc 7519: json web token](https://www.rfc-editor.org/rfc/rfc7519)\n- [java record classes](https://docs.oracle.com/en/java/javase/21/language/records.html)\n- [java method references](https://docs.oracle.com/javase/tutorial/java/javaoo/methodreferences.html)"
  }
];
