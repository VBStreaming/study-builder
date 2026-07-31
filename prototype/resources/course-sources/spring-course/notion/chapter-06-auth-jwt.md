<!-- notion-page-id: 3a26e559a650816cba70c6fbc57e5300 -->
<!-- source-title: 🔐 인증·인가·Filter·JWT -->
Chapter 06의 `SecurityConfig`와 JWT Filter 코드는 처음 보면 갑자기 어려워 보입니다. Controller보다 먼저 실행되는 코드가 많고, `Authentication`, `Principal`, `SecurityContext`처럼 비슷한 용어도 한꺼번에 등장하기 때문입니다.
그래서 Security 코드를 바로 작성하기 전에 먼저 다음 질문을 생각해봅시다.
먼저 다음 질문을 생각해봅시다.
- 로그인에 성공한 뒤 다음 요청의 사용자는 어떻게 알 수 있을까요?
- 토큰은 어디에서 검사해야 할까요?
- Controller가 실행되기 전에 인증을 처리할 수 있을까요?
- 로그인한 사용자와 수정할 권한이 있는 사용자는 같은 의미일까요?
이번 내용에서는 인증과 인가를 구분하고, JWT가 어떤 정보를 담는지 확인한 뒤 Filter에서 현재 사용자 정보를 만드는 흐름을 먼저 이해합니다.
요청의 `Authorization` Header는 JWT Filter에서 읽습니다. Filter가 Token을 검증하고 `Authentication`을 생성해 `SecurityContext`에 저장한 뒤 Controller가 실행됩니다.
이 흐름이 이해되면 Chapter 06의 설정 코드를 외우지 않고도 각 코드가 어느 단계에 필요한지 찾을 수 있습니다.
## 학습 목표
다음 흐름을 자신의 말로 설명할 수 있어야 합니다.
전체 흐름은 클라이언트 요청에서 시작합니다. `Authorization` Header의 JWT를 Filter가 검증하고 사용자를 확인한 뒤 `SecurityContext`에 인증 정보를 저장합니다. 이후 Controller가 실행되고, 필요한 기능에서는 작성자 권한까지 검사합니다.
## 1. 인증과 인가
두 개념을 먼저 구분합니다.
### 인증, Authentication
누구인지 확인하는 과정입니다.
인증에는 이메일과 비밀번호 확인, JWT 검증과 현재 사용자 식별이 포함됩니다.
### 인가, Authorization
확인된 사용자가 해당 작업을 할 수 있는지 판단하는 과정입니다.
인가는 현재 사용자가 로그인한 사용자인지, 해당 Study의 작성자인지, 관리자 권한을 가지고 있는지 판단하는 과정입니다.
사용자 A라는 사실을 확인하는 것은 **인증**이고, 사용자 A가 Study 1을 수정할 수 있는지 판단하는 것은 **인가**입니다.
## 2. 비밀번호는 복호화하지 않는다
회원가입에서 비밀번호를 그대로 저장하면 DB가 노출되었을 때 모든 사용자의 비밀번호가 바로 드러납니다.
StudyMate에서는 `PasswordEncoder`로 비밀번호를 단방향 변환해 저장하고 로그인 때 `matches`로 비교합니다.
```java
String encodedPassword = passwordEncoder.encode(rawPassword);
```
```java
passwordEncoder.matches(rawPassword, encodedPassword);
```
비밀번호 저장에서 중요한 점은 다음과 같습니다.
<table header-row="true">
<tr>
<td>방식</td>
<td>특징</td>
</tr>
<tr>
<td>암호화</td>
<td>키를 이용해 원문으로 복호화할 수 있는 방식이 존재합니다.</td>
</tr>
<tr>
<td>비밀번호 해시</td>
<td>원문을 되돌리기보다 입력값이 저장값과 일치하는지 검증하는 데 사용합니다.</td>
</tr>
</table>
`BCryptPasswordEncoder`는 같은 비밀번호를 여러 번 encode해도 결과 문자열이 달라질 수 있습니다. 따라서 문자열을 직접 비교하지 않고 `matches`를 사용합니다.
## 3. 로그인 이후의 문제
Chapter 05에서 로그인 요청 한 번은 검증할 수 있습니다.
`POST /api/v1/auth/login` 요청에서는 이메일과 비밀번호를 확인해 로그인 성공 여부를 판단합니다.
하지만 다음 요청에서 서버는 사용자가 누구인지 다시 알아야 합니다.
하지만 이후 `POST /api/v1/studies` 요청에서는 별도의 인증 정보가 없다면 누가 Study를 만드는지 알 수 없습니다.
매 요청마다 이메일과 비밀번호를 Body로 보내는 방식은 적절하지 않습니다. Chapter 06에서는 로그인 성공 시 Access Token을 발급하고 이후 요청 Header에 전달합니다.
## 4. JWT
JWT는 두 당사자 사이에 전달할 Claim 집합을 작고 URL-safe한 문자열로 표현하는 표준 형식입니다.
일반적인 서명된 JWT는 점으로 구분된 세 부분으로 보입니다.
일반적인 서명된 JWT는 `header.payload.signature`처럼 점으로 구분된 세 부분으로 표현됩니다.
### Header
사용한 토큰 타입과 서명 알고리즘 같은 정보를 담습니다.
### Payload
Claim을 담습니다.
StudyMate 예시:
<table header-row="true">
<tr>
<td>Claim</td>
<td>의미</td>
</tr>
<tr>
<td>`sub`</td>
<td>사용자 ID</td>
</tr>
<tr>
<td>`email`</td>
<td>사용자 이메일</td>
</tr>
<tr>
<td>`authority`</td>
<td>사용자 권한</td>
</tr>
<tr>
<td>`iss`</td>
<td>토큰 발급자</td>
</tr>
<tr>
<td>`exp`</td>
<td>토큰 만료 시각</td>
</tr>
</table>
### Signature
Header와 Payload가 발급 후 변경되지 않았는지 검증할 수 있게 합니다.
> 서명된 JWT의 Payload는 암호화된 비밀 공간이 아닙니다. Base64URL 디코딩으로 내용을 볼 수 있으므로 비밀번호나 민감한 비밀값을 넣지 않습니다.
## 5. Bearer Token Header
클라이언트는 로그인 후 받은 Access Token을 다음 요청 Header에 넣습니다.
```javascript
Authorization: Bearer eyJ...
```
`Bearer` 뒤에 공백을 두고 토큰을 전달합니다.
`Authorization`은 인증 정보를 담는 Header 이름이고, `Bearer`는 해당 Token을 가진 주체가 사용하는 인증 방식임을 나타냅니다.
## 6. Servlet Filter
Filter는 Controller보다 먼저 HTTP 요청과 응답을 처리할 수 있는 구성 요소입니다.
클라이언트 요청은 여러 Filter를 차례로 통과한 뒤 `DispatcherServlet`과 Controller에 도달합니다.
Filter는 다음 작업에 적합합니다.
- 모든 요청의 Header 확인
- 인증 정보 생성
- 공통 보안 처리
- 요청을 다음 단계로 전달하거나 차단
```java
filterChain.doFilter(request, response);
```
이 코드는 다음 Filter 또는 Controller 쪽으로 요청을 계속 전달합니다.
## 7. `OncePerRequestFilter`
StudyMate의 JWT Filter는 `OncePerRequestFilter`를 상속합니다.
```java
public class JwtAuthenticationFilter
        extends OncePerRequestFilter {
}
```
이 클래스는 요청당 한 번 실행되는 Filter를 작성하기 위한 기반 클래스로 사용합니다.
핵심 메서드는 다음과 같습니다.
```java
@Override
protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
) {
}
```
입문 단계에서는 Servlet API의 모든 메서드를 외울 필요가 없습니다.
<table header-row="true">
<tr>
<td>매개변수</td>
<td>역할</td>
</tr>
<tr>
<td>`request`</td>
<td>들어온 HTTP 요청에서 Header 등의 값을 읽습니다.</td>
</tr>
<tr>
<td>`response`</td>
<td>필요한 경우 HTTP 응답을 작성합니다.</td>
</tr>
<tr>
<td>`filterChain`</td>
<td>요청을 다음 Filter 또는 Controller 방향으로 전달합니다.</td>
</tr>
</table>
## 8. JWT Filter 흐름
JWT Filter는 다음 순서로 동작합니다.
1. `Authorization` Header를 읽습니다.
2. 값이 `Bearer `로 시작하는지 확인합니다.
3. Token 문자열을 추출합니다.
4. 서명과 만료를 검증합니다.
5. Token에서 `userId`를 읽습니다.
6. DB에서 User를 조회합니다.
7. `UserPrincipal`을 생성합니다.
8. `Authentication`을 생성합니다.
9. `SecurityContextHolder`에 저장합니다.
10. 요청을 다음 Filter로 전달합니다.
잘못된 토큰을 인증 성공으로 처리해서는 안 됩니다. 토큰이 없거나 유효하지 않은 요청은 인증 정보 없이 다음 단계로 이동하거나 보안 설정에 따라 즉시 실패 응답을 만들 수 있습니다.
## 9. Spring Security Filter Chain
Spring Security의 Servlet 지원은 Filter 기반으로 동작합니다. `SecurityFilterChain`은 현재 요청에 적용할 Security Filter들을 구성합니다.
```java
@Bean
public SecurityFilterChain securityFilterChain(
        HttpSecurity http
) throws Exception {
}
```
`FilterChainProxy`는 현재 요청에 맞는 `SecurityFilterChain`을 선택하고, 그 안에 등록된 Security Filter를 정해진 순서대로 실행합니다.
커스텀 JWT Filter는 인증이 필요한 적절한 위치에 추가합니다.
```java
.addFilterBefore(
        jwtAuthenticationFilter,
        UsernamePasswordAuthenticationFilter.class
)
```
이 코드는 JWT Filter를 지정한 Filter보다 앞에 배치한다는 뜻입니다.
## 10. 공개 요청과 인증 요청
```java
.requestMatchers(
        "/api/v1/users/signup",
        "/api/v1/auth/login"
).permitAll()
.anyRequest().authenticated()
```
`permitAll()`은 인증 정보 없이 접근을 허용하고, `authenticated()`는 인증된 사용자에게만 접근을 허용합니다.
회원가입과 로그인은 토큰을 받기 전 사용하는 API이므로 공개되어야 합니다.
## 11. Stateless
JWT 기반 API에서는 서버 세션에 로그인 상태를 저장하지 않는 구성을 사용할 수 있습니다.
```java
.sessionManagement(session ->
        session.sessionCreationPolicy(
                SessionCreationPolicy.STATELESS
        )
)
```
`STATELESS`는 Spring Security가 사용자 로그인 상태를 HTTP Session에 저장해 다음 요청에서 복원하는 방식을 사용하지 않도록 설정합니다.
각 요청은 자신이 필요한 인증 정보를 Token으로 전달합니다.
## 12. SecurityContextHolder
Spring Security는 현재 인증된 사용자 정보를 `SecurityContextHolder`에 저장합니다.
Spring Security의 인증 정보는 `SecurityContextHolder` 안의 `SecurityContext`에 저장됩니다. 그 안의 `Authentication`이 현재 사용자를 나타내는 `principal`과 권한인 `authorities`를 가집니다.
### Authentication
현재 인증 정보입니다.
- `principal`: 사용자를 나타내는 객체
- `credentials`: 인증에 사용한 자격 정보
- `authorities`: 사용자가 가진 권한
### Principal
현재 사용자를 표현합니다. StudyMate에서는 `UserPrincipal`에 사용자 ID와 권한을 담습니다.
## 13. `@AuthenticationPrincipal`
Controller에서는 현재 인증 객체에서 principal을 매개변수로 받을 수 있습니다.
```java
public ResponseEntity<?> create(
        @AuthenticationPrincipal UserPrincipal userPrincipal
) {
}
```
`JwtAuthenticationFilter`가 `Authentication`의 principal에 `UserPrincipal`을 저장하면, Spring MVC가 이를 `@AuthenticationPrincipal` 매개변수로 전달합니다.
Controller는 `userPrincipal.getUserId()`를 Service로 전달해 누가 작업하는지 알려 줄 수 있습니다.
## 14. 401과 403
### 401 Unauthorized
현재 사용자를 인증할 수 없습니다.
`401 Unauthorized`는 Token이 없거나, 만료되었거나, 형식이 잘못되었거나, 서명 검증에 실패해 사용자를 인증할 수 없을 때 사용합니다.
### 403 Forbidden
인증은 되었지만 요청한 작업 권한이 없습니다.
사용자 A로 인증에는 성공했지만 사용자 B의 Study를 수정하려 한다면 권한이 없으므로 `403 Forbidden`을 반환합니다.
## 15. 작성자 검증
```java
public void validateOwner(Long ownerId) {
    if (!this.owner.getId().equals(ownerId)) {
        throw new StudyForbiddenException();
    }
}
```
이 메서드는 인증이 아니라 인가를 수행합니다.
인증을 통해 `currentUserId`를 얻고, 인가 단계에서 그 값이 Study의 `ownerId`와 같은지 확인합니다.
## 16. Lambda 읽기
Security 설정에는 lambda가 많이 나옵니다.
```java
.sessionManagement(session ->
        session.sessionCreationPolicy(STATELESS)
)
```
다음처럼 읽습니다.
이 lambda는 Spring이 전달한 `session` 설정 객체의 `sessionCreationPolicy` 값을 지정하는 코드로 읽습니다.
lambda는 이름 없는 함수 표현이며 왼쪽은 전달받는 값, 오른쪽은 실행할 코드입니다.
## 17. Method Reference 읽기
```java
.csrf(AbstractHttpConfigurer::disable)
```
Method Reference는 기존 메서드를 이름으로 참조하는 축약 문법입니다.
다음 lambda와 비슷한 의미로 읽을 수 있습니다.
```java
.csrf(configurer -> configurer.disable())
```
Chapter 06에서는 문법 자체를 새로 작성하기보다 둘의 대응 관계를 보고 읽는 연습을 합니다.
## 18. Record 읽기
```java
public record TokenResponse(String accessToken) {
}
```
Record는 데이터를 전달하는 간단한 클래스를 적은 코드로 표현합니다. 컴포넌트에 대한 접근자, 생성자, `equals`, `hashCode`, `toString` 등이 자동으로 만들어집니다.
일반 Getter와 접근자 이름이 다릅니다.
```java
tokenResponse.accessToken();
```
```java
// getAccessToken()이 아님
```
Chapter 06에서 갑자기 Record로 전환하지 않도록 이 페이지에서 먼저 일반 class 버전과 비교합니다.
## 19. 직접 실습 순서
1. 인증과 인가 예시를 각각 하나씩 작성합니다.
2. 로그인 성공 후 Token이 없다면 다음 요청에서 사용자를 알 수 없는 이유를 설명합니다.
3. 가짜 JWT 문자열을 점 기준으로 나누어 Header·Payload·Signature 위치를 확인합니다.
4. Filter → Controller 흐름을 종이에 그립니다.
5. `Authorization: Bearer ...`에서 토큰만 추출하는 코드를 작성합니다.
6. lambda 설정 한 줄을 일반적인 설명 문장으로 바꿔 읽습니다.
7. `UserPrincipal`이 `SecurityContextHolder`에 들어가고 `@AuthenticationPrincipal`로 나오는 흐름을 따라갑니다.
8. 토큰 없음, 잘못된 토큰, 다른 사용자 리소스 수정 요청을 각각 보내 401과 403을 구분합니다.
## 이 단계에서 알아야 하는 범위
### 반드시 이해
- 인증과 인가의 차이
- 비밀번호는 원문 저장이나 복호화 방식으로 처리하지 않는다는 점
- JWT Payload는 비밀 공간이 아니라는 점
- Authorization Bearer Header
- Filter가 Controller보다 먼저 실행된다는 점
- SecurityContextHolder, Authentication, Principal의 관계
- 401과 403의 차이
- `@AuthenticationPrincipal`의 값이 어디에서 오는지
### 코드에서 확인
- SecurityFilterChain의 요청 허용 규칙
- JWT 검증과 사용자 조회
- custom Filter 위치
- lambda와 method reference 읽기
- record DTO
### 나중에 학습
- Refresh Token과 회전 전략
- Logout과 Token Blocklist
- 비대칭키 JWT
- OAuth 2.0과 OpenID Connect
- CSRF의 전체 공격 모델
- SecurityContext 저장 전략과 비동기 전파
- JWT BCP의 세부 보안 요구사항
## 공식 참고 문서
- [Spring Security Servlet Architecture](https://docs.spring.io/spring-security/reference/servlet/architecture.html)
- [Spring Security Authentication Architecture](https://docs.spring.io/spring-security/reference/servlet/authentication/architecture.html)
- [Spring Security MVC Integration](https://docs.spring.io/spring-security/reference/servlet/integrations/mvc.html)
- [Spring Security PasswordEncoder](https://docs.spring.io/spring-security/reference/servlet/authentication/passwords/password-encoder.html)
- [RFC 7519: JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519)
- [Java Record Classes](https://docs.oracle.com/en/java/javase/21/language/records.html)
- [Java Method References](https://docs.oracle.com/javase/tutorial/java/javaOO/methodreferences.html)
