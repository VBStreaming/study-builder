<!-- notion-page-id: f086e559a650837ea6d7015fb450964b -->
<!-- source-title: Chapter 00. Spring Boot 프로젝트 생성 -->
이번 시간에는 Spring Boot와 백엔드에 관한 개념 학습을 진행하도록 하겠습니다.
동아리 수업 시간에 배우셨던 내용들을 전부 기억하시나요? 아마 시간이 많이 지나가서 대부분 까먹으셨을 겁니다. 이번 시간에는 동아리 시간에 배웠던 부분들을 더 심화해서 개념을 이해해보도록 합시다.
아래 내용을 이해한 뒤 시작하도록 합시다:
<page url="https://app.notion.com/p/a646e559a650823a9b4401875d622332">Spring Framework와 Spring Boot는 무엇인가?</page>
<page url="https://app.notion.com/p/9496e559a65083d9a1ce01162e146617">Java 기본 문법과 객체지향, Lombok</page>
<page url="https://app.notion.com/p/3a56e559a65081658303f1c398aefc40">Gradle과 의존성 관리</page>
<page url="https://app.notion.com/p/9ad6e559a6508220a64f01e86db5b1a7">HTTP·API·JSON 기초</page>
<page url="https://app.notion.com/p/3a26e559a650814b952af54630ddb03a">관계형 DB와 JPA 첫걸음</page>
## 1 Spring Boot 프로젝트 생성
<unknown url="https://app.notion.com/p/f086e559a650837ea6d7015fb450964b#8686e559a650832bbdc001e37a86305b" alt="bookmark"/>
![](https://prod-files-secure.s3.us-west-2.amazonaws.com/3641c3fd-b2cf-4a37-9d3d-de747b917d2c/8df5ad19-2c78-47d5-b3a9-d2b2ae97e64f/%E1%84%89%E1%85%B3%E1%84%8F%E1%85%B3%E1%84%85%E1%85%B5%E1%86%AB%E1%84%89%E1%85%A3%E1%86%BA_2026-07-23_%E1%84%8B%E1%85%A9%E1%84%92%E1%85%AE_1.53.59.png?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Credential=ASIAZI2LB466Y7RZSKQX%2F20260731%2Fus-west-2%2Fs3%2Faws4_request&X-Amz-Date=20260731T011123Z&X-Amz-Expires=300&X-Amz-Security-Token=IQoJb3JpZ2luX2VjENj%2F%2F%2F%2F%2F%2F%2F%2F%2F%2FwEaCXVzLXdlc3QtMiJHMEUCIFgwL122CrVno6i0ptOs1SQoCYMECVsaqsMnCHaCks4EAiEAzmR9QwYRBGn5MWoRtvIMlXalPJDSc5Q0CtrmuAFyNGIqiAQIof%2F%2F%2F%2F%2F%2F%2F%2F%2F%2FARAAGgw2Mzc0MjMxODM4MDUiDIXbBy%2FpUKxWYQLFZSrcA%2BSNCvisatLYJMqgWo3eeoOahv2USCxlBo%2BCbJvWR13Zn7zm9yvwn%2FQToZ5XMdWwjjfCLIe%2F9eRILbvx5Y1hofjCgtCSuYAfi3s3MOTtSQUmJSGdbnvt%2FpmXwJWjsJdv45egzHpu6nH5ZQyLFpLkY4vu4JivB1tnzNfRqVijiELIB0CBIPNP2BkA18gfIfSSscOWiY0yZzy8DuFojPGQ3wW1FK3RTCCBQ0U7GJKJMXL%2F4AGdU7IUhruNCRePNzL%2FN%2BML5NOjKhPvsJAC%2Bayrq2fcqC41wVhHoDv43D%2FKZ1uBLWOLfh0osTAKP1Om0%2FA2TTyZUfCkERTrP0XdhuyCcs%2FtkOq%2FqxVh67r3Eft2FAxn5bhJf47t6Go5DPWmwGPkSHfxueqVDCijhMyx1IpqAIzeZLCjuhPgEsqEBmRYZkNgMQlbJKVirh54a9PmZFdbUKmrxtyPj%2B9frgF6AD0f%2BYX%2BVpE6mUcnUzOwEvswWiFclWz31%2Blh6tk8XtdeP9gU9LeC3%2FqXlsozEsLa9RYMfDTF5Z%2BhHepRtGjhCxdkUqkNNhVP1avYhdY71qQmIZqDwNWgLc7DU6501%2BjiYEU7zcgrKrE6mjOzJ9URx3gXyo3YXx1hrmYKWu49pp0AMNrFr9MGOqUBxDYdg0Ugq67%2FYIDZRDD9lo%2FoQSl6%2BFImFJ3UgLe6%2Fi8VqQ%2FhnIjDgt1U56AEDR4%2F4dt0MmnBnV2yBQL7baMIJ%2BMzB78XDYTSiE36SdkFKqdAWlnOafSEXisBYcVcS%2FhfnH5sIJSK%2F0oyRXukqnjd5IGxqzoNm4vxn2mYWVqBqwvsvxBpOChnD4Cw5xDUSHzWdYioPXxj2YnCbW7%2FipNYboQMiMUB&X-Amz-Signature=46328b8b17392d9d5809633d6d76637af77861af2dcd0d940b65341c01400521&X-Amz-SignedHeaders=host&x-amz-checksum-mode=ENABLED&x-id=GetObject)
## 2. 패키지 구조
```plain text
src/main/java/com/ducami/studymate/
├── StudymateApplication.java
└── domain/
    └── study/
        ├── controller/
        ├── dto/
        ├── entity/
        ├── repository/
        └── service/
```
패키지 구조를 나누는 이유는 파일을 예쁘게 정리하기 위해서만이 아닙니다. 각 클래스가 맡는 <span color="red">**책임**</span>을 분리하기 위해서입니다.
<table header-row="true">
<tr>
<td>패키지</td>
<td>담당하는 책임</td>
</tr>
<tr>
<td>`controller`</td>
<td>HTTP 요청을 받고 응답을 반환합니다.</td>
</tr>
<tr>
<td>`service`</td>
<td>기능을 처리하는 순서와 규칙을 담당합니다.</td>
</tr>
<tr>
<td>`repository`</td>
<td>데이터베이스 조회와 저장을 담당합니다.</td>
</tr>
<tr>
<td>`entity`</td>
<td>데이터베이스 테이블과 연결되는 객체를 둡니다.</td>
</tr>
<tr>
<td>`dto`</td>
<td>계층 또는 클라이언트 사이에서 이동하는 데이터를 표현합니다.</td>
</tr>
</table>
