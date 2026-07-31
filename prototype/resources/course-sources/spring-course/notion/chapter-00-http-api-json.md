<!-- notion-page-id: 9ad6e559a6508220a64f01e86db5b1a7 -->
<!-- source-title: HTTP·API·JSON 기초 -->
## 1. 클라이언트와 서버
클라이언트는 기능을 요청하고 서버는 요청을 처리한 뒤 응답합니다.
클라이언트가 HTTP 요청을 보내면 백엔드 서버가 이를 처리하고, 처리 결과를 HTTP 응답으로 다시 클라이언트에게 전달합니다.
클라이언트는 브라우저, React 애플리케이션, 모바일 앱, Swagger UI, Postman 또는 다른 서버가 될 수 있습니다.
## 2. HTTP 요청의 구성
StudyMate에서 먼저 확인할 부분은 다음 네 가지입니다.
- HTTP 메서드
- 요청 경로
- Header
- Body
예시:
```javascript
POST /api/v1/studies
Content-Type: application/json
Authorization: Bearer eyJ...
```
```json
{
  "title": "Spring Boot 스터디",
  "content": "매주 월요일 진행"
}
```
### HTTP 메서드
요청이 어떤 종류의 작업인지 표현합니다.
<table header-row="true">
<tr>
<td>메서드</td>
<td>사용 예시</td>
</tr>
<tr>
<td>`GET`</td>
<td>데이터 조회</td>
</tr>
<tr>
<td>`POST`</td>
<td>새 데이터 생성</td>
</tr>
<tr>
<td>`PUT`</td>
<td>리소스 전체 수정</td>
</tr>
<tr>
<td>`PATCH`</td>
<td>리소스 일부 수정</td>
</tr>
<tr>
<td>`DELETE`</td>
<td>데이터 삭제</td>
</tr>
</table>
### 요청 경로
서버에서 어떤 리소스를 대상으로 하는지 표현합니다.
<table header-row="true">
<tr>
<td>요청 경로</td>
<td>나타내는 대상</td>
</tr>
<tr>
<td>`/api/v1/studies`</td>
<td>Study 전체 모음</td>
</tr>
<tr>
<td>`/api/v1/studies/1`</td>
<td>ID가 1인 Study 한 개</td>
</tr>
</table>
### Header
요청에 대한 부가 정보를 전달합니다.
<table header-row="true">
<tr>
<td>Header</td>
<td>의미</td>
</tr>
<tr>
<td>`Content-Type: application/json`</td>
<td>요청 Body가 JSON 형식임을 알립니다.</td>
</tr>
<tr>
<td>`Authorization: Bearer <token>`</td>
<td>인증에 사용할 토큰을 전달합니다.</td>
</tr>
</table>
### Body
생성이나 수정에 필요한 실제 데이터를 전달합니다.
```json
{
  "title": "Spring Boot 스터디"
}
```
## 3. Endpoint
API는 경로만으로 구분하지 않습니다. HTTP 메서드와 경로를 함께 봅니다.
예를 들어 `GET /api/v1/studies`는 조회 API이고, `POST /api/v1/studies`는 생성 API입니다. 경로가 같아도 HTTP 메서드가 다르기 때문에 서로 다른 Endpoint입니다.
경로는 같지만 첫 번째는 조회, 두 번째는 생성입니다. 이 조합을 Endpoint라고 부릅니다.
## 4. REST API와 리소스
REST API에서는 서버가 관리하는 대상을 리소스로 바라봅니다. StudyMate의 주요 리소스는 Study, Todo, User입니다.
URL에는 가능한 한 동작보다 대상을 명사로 표현합니다.
```plain text
권장
GET /api/v1/studies
DELETE /api/v1/studies/1

피할 표현
GET /api/v1/getStudies
POST /api/v1/deleteStudy
```
어떤 동작인지는 HTTP 메서드가 표현합니다.
## 5. CRUD
CRUD는 데이터의 네 가지 기본 작업입니다.
<table header-row="true">
<tr>
<td>CRUD</td>
<td>의미</td>
<td>주로 사용하는 HTTP 메서드</td>
</tr>
<tr>
<td>Create</td>
<td>생성</td>
<td>`POST`</td>
</tr>
<tr>
<td>Read</td>
<td>조회</td>
<td>`GET`</td>
</tr>
<tr>
<td>Update</td>
<td>수정</td>
<td>`PUT`, `PATCH`</td>
</tr>
<tr>
<td>Delete</td>
<td>삭제</td>
<td>`DELETE`</td>
</tr>
</table>
## 6. Path Variable
경로 안의 일부를 값으로 사용합니다.
```java
@GetMapping("/{id}")
public StudyResponse findById(@PathVariable Long id) {
}
```
```javascript
GET /api/v1/studies/10
```
이 요청에서는 `id`에 `10L`이 들어갑니다.
## 7. JSON
JSON은 클라이언트와 서버가 데이터를 주고받을 때 자주 사용하는 텍스트 형식입니다.
```json
{
  "id": 1,
  "title": "Spring Boot 스터디",
  "active": true
}
```
객체는 `{}`로 표현하고, 배열은 `[]`로 표현합니다.
```json
[
  {"id": 1, "title": "Spring"},
  {"id": 2, "title": "Java"}
]
```
## 8. 직렬화와 역직렬화
직렬화는 프로그램 메모리상에 존재하는 <span color="red">**객체나 데이터 구조**</span>를 바이트 스트림이나 문자열(<span color="red">**JSON, XML 등**</span>) 형태로 변환하여, 파일에 저장하거나 네트워크를 통해 다른 환경으로 전송할 수 있게 만드는 과정입니다.
직렬화에서는 `StudyResponse` Java 객체가 JSON으로 변환됩니다.
이와 반대로 역직렬화는 파일이나 네트워크를 통해 전송된 연속적인 데이터(바이트, JSON, XML 등)를 프로그램이 다시 메모리에서 다룰 수 있는<span color="red">** 원래의 객체나 데이터 구조로 변환**</span>하는 과정입니다.
역직렬화에서는 JSON 요청 Body가 `CreateStudyRequest` Java 객체로 변환됩니다.
Spring MVC는 `HttpMessageConverter`를 사용하고, Spring Boot의 일반적인 JSON 구성에서는 Jackson이 변환을 처리합니다.
`@RestController`는 반환값을 응답 Body로 직렬화하는 동작을 포함합니다. `@RequestBody`는 요청 Body를 Java 객체로 역직렬화하게 합니다.
## 9. HTTP 응답의 구성
응답에는 상태 코드, Header, Body가 있습니다.
```javascript
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 1
}
```
### 주요 상태 코드
<table header-row="true">
<tr>
<td>상태 코드</td>
<td>의미</td>
</tr>
<tr>
<td>`200 OK`</td>
<td>요청 성공</td>
</tr>
<tr>
<td>`201 Created`</td>
<td>새 리소스 생성 성공</td>
</tr>
<tr>
<td>`204 No Content`</td>
<td>성공했지만 Body 없음</td>
</tr>
<tr>
<td>`400 Bad Request`</td>
<td>요청값이 올바르지 않음</td>
</tr>
<tr>
<td>`401 Unauthorized`</td>
<td>인증 정보가 없거나 유효하지 않음</td>
</tr>
<tr>
<td>`403 Forbidden`</td>
<td>인증되었지만 권한 없음</td>
</tr>
<tr>
<td>`404 Not Found`</td>
<td>리소스를 찾지 못함</td>
</tr>
<tr>
<td>`500 Internal Server Error`</td>
<td>서버 내부에서 처리하지 못한 오류</td>
</tr>
</table>
> `401`의 이름에 Unauthorized가 들어가지만 실무적으로는 인증 실패에 사용하고, 권한 부족은 `403`으로 구분합니다.
## 공식 참고 문서
- [Spring MVC Annotated Controllers](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller.html)
- [Spring MVC Request Body](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html)
- [Spring MVC Response Body](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/responsebody.html)
- [Spring MVC Request Mapping](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html)
