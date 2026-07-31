<!-- notion-page-id: 3aa6e559a65080b8ace0f98e381cd264 -->
<!-- source-title: 📚 SpringBoot를 이용한 백엔드 서비스 만들기 -->
## 프로젝트 소개
> *프로젝트명: 스터디메이트<br>주제: 스터디 모집 + 할 일 관리 서비스<br>저장소: *[https://github.com/DUCAMI-10th/studymate-sample](https://github.com/DUCAMI-10th/studymate-sample)
사용자가 스터디를 모집하고, 스터디별 할 일을 등록·관리할 수 있는 백엔드 서비스를 개발합니다.
이 프로젝트를 통해 Spring Boot 기반의 REST API 개발 흐름을 단계적으로 학습합니다.
실습은 Chapter 0(스프링 부트 기초 개념)부터 시작해 Chapter 6(JWT와 Spring Security)까지 진행됩니다.
> 목표는 코드를 외우는 것이 아니라, 요청이 이동하는 순서와 각 객체가 맡는 책임을 설명할 수 있게 되는 것입니다.
## 사용 기술
- Java
- Spring Boot
- Spring Web
- Spring Data JPA
- Validation
- MySQL, H2
- Swagger(OpenAPI)
- Docker
## 실습 시 주의사항
1. 현재 챕터의 브랜치 코드를 먼저 복사하지 않습니다.
2. API의 요청과 응답을 먼저 정한 뒤 필요한 파일을 하나씩 만듭니다.
3. Entity, Repository, DTO, Service, Controller를 정해진 순서로 직접 작성합니다.
4. 기능을 완성한 뒤 Postman 또는 Swagger를 이용해 실제로 작동하는지 테스트 해봅니다.
5. 한 챕터가 끝날 때만 Github 브랜치와 비교해 빠진 코드와 구조 차이를 확인합니다.
<empty-block/>
## 브랜치 사용 방법
브랜치는 챕터별로 `chapter/*` 로 나뉘어져 있습니다. 각 챕터가 끝난 뒤 참고용 브랜치 입니다. 여러분들은 이 브랜치에서 작업하는 것이 아니라 기본 브랜치에서 작업하시면 됩니다.
<empty-block/>
## 학습 순서
처음부터 모든 내용을 한 번에 이해하려고 하지 않아도 됩니다. 각 챕터에서 기능을 직접 만들고, 그 기능에 필요한 Spring 개념을 하나씩 연결해봅시다.
1. Spring Boot 프로젝트를 생성하고 기초 개념을 학습합니다.
2. 스터디 조회 API를 구현합니다.
3. 생성·수정·삭제 기능을 추가합니다.
4. Todo를 만들며 DB 연관관계를 연결합니다.
5. 공통 응답과 예외 처리 구조를 적용합니다.
6. 회원가입과 로그인 기능을 구현합니다.
7. JWT와 Spring Security로 인증과 인가를 완성합니다.
<page url="https://app.notion.com/p/f086e559a650837ea6d7015fb450964b">Chapter 00. Spring Boot 프로젝트 생성</page>
<page url="https://app.notion.com/p/f4b6e559a650828c8990810c3241cb1b">Chapter 01. 스터디 조회 API와 요청 흐름</page>
<page url="https://app.notion.com/p/3a26e559a65081929b36e14020bfd09d">Chapter 02. 스터디 생성·수정·삭제</page>
<page url="https://app.notion.com/p/3a26e559a650819bab6bf0b61c5dbe46">Chapter 03. 스터디별 Todo와 Entity 연관관계</page>
<page url="https://app.notion.com/p/3a26e559a650816da3c9cd1aef6dea6f">Chapter 04. 공통 응답과 전역 예외 처리</page>
<page url="https://app.notion.com/p/3a26e559a65081b892aed658e3e11a0f">Chapter 05. 회원가입과 로그인</page>
<page url="https://app.notion.com/p/3a26e559a65081a4abbac54aed375732">Chapter 06. JWT와 Spring Security</page>
<callout icon="/icons/exclamation-mark-double_red.svg" color="gray_bg">
	문의사항은 디스코드 crwwars(현민), 2416 현승민 카웍 or 플로우
</callout>
