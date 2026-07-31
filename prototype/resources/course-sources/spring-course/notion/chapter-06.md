<!-- notion-page-id: 3a26e559a65081a4abbac54aed375732 -->
<!-- source-title: 6️⃣ Chapter 06. JWT와 Spring Security -->
Chapter 05에서 이메일과 비밀번호가 맞는지 확인하는 로그인 기능을 만들었습니다. 그런데 로그인 요청이 끝난 뒤 새로운 요청이 들어오면 서버는 그 요청을 보낸 사람이 방금 로그인한 사용자와 같은 사람인지 알 수 없습니다.
첫 번째 요청인 `POST /api/v1/auth/login`에서 로그인에 성공했더라도, 두 번째 요청인 `POST /api/v1/studies`만 보고는 서버가 요청자를 알 수 없습니다.
HTTP 요청은 각각 독립적이기 때문에 로그인에 성공했다는 사실을 다음 요청에 직접 전달해야 합니다. 이번 챕터에서는 로그인 성공 시 JWT Access Token을 발급하고, 이후 요청마다 `Authorization` Header로 토큰을 보내도록 만들어봅시다.
Spring Security 관련 코드는 처음 보면 설정이 많아 복잡해 보입니다. 전부 한 번에 작성하지 않고 다음 흐름을 하나씩 연결합니다.
이번 Chapter에서는 먼저 JWT를 생성합니다. 이후 요청 Header에서 Token을 추출하고 Filter에서 검증한 뒤, 현재 사용자 정보를 저장합니다. Controller와 Service는 이 정보를 이용해 작성자 권한을 검사합니다.
시작하기 전에 [인증·인가·Filter·JWT](https://app.notion.com/p/3a26e559a650816cba70c6fbc57e5300)를 먼저 읽고, 요청이 Controller에 도착하기 전에 어떤 일이 일어나는지 확인하도록 합시다.
> 완성 결과는 [`chapter/06-jwt-security`](https://github.com/DUCAMI-10th/studymate-sample/tree/chapter/06-jwt-security) 브랜치에서 확인할 수 있습니다.
## 인증과 인가
### 인증, Authentication
사용자가 누구인지 확인합니다.
인증에는 이메일·비밀번호 검증, JWT 서명과 만료 검증, 토큰의 `userId`를 이용한 사용자 확인 등이 포함됩니다.
### 인가, Authorization
인증된 사용자가 요청한 작업을 수행할 권한이 있는지 판단합니다.
인가는 로그인한 사용자인지, 해당 Study나 Todo의 작성자인지, 관리자 권한을 가지고 있는지처럼 현재 사용자가 요청한 작업을 수행할 수 있는지 판단합니다.
JWT로 현재 사용자가 사용자 1임을 확인하는 과정은 **인증**입니다. Study 10의 `ownerId`도 1인지 확인해 수정 권한을 판단하는 과정은 **인가**입니다.
## 로그인 다음 요청에서 생기는 문제
HTTP 요청은 각각 독립적입니다.
<table header-row="true">
<tr>
<td>요청</td>
<td>서버가 확인할 수 있는 내용</td>
</tr>
<tr>
<td>`POST /api/v1/auth/login`</td>
<td>요청 안에서 사용자 1의 로그인 성공 여부를 확인합니다.</td>
</tr>
<tr>
<td>이후 `POST /api/v1/studies`</td>
<td>별도의 인증 정보가 없다면 누가 보낸 요청인지 알 수 없습니다.</td>
</tr>
</table>
요청 2에 사용자 식별 정보가 없다면 서버는 요청 1과 연결할 수 없습니다. 이번 프로젝트에서는 다음 방식으로 해결합니다.
로그인에 성공하면 서버가 Access Token을 발급합니다. 클라이언트는 토큰을 보관한 뒤 이후 요청마다 `Authorization` Header로 전달하고, 서버는 매 요청에서 토큰을 검증해 현재 사용자 인증 정보를 만듭니다.
## 이번 챕터의 학습 순서
1. JWT 의존성과 설정을 추가합니다.
2. `JwtProperties`를 작성합니다.
3. `JwtToken`과 `TokenResponse`를 작성합니다.
4. `JwtProvider`에 Token 생성 기능을 구현합니다.
5. 로그인 응답을 `TokenResponse`로 변경합니다.
6. JWT Payload를 확인합니다.
7. `JwtProvider`에 파싱·검증·`userId` 추출 기능을 추가합니다.
8. `UserPrincipal`을 작성합니다.
9. `JwtAuthenticationFilter`를 작성합니다.
10. `SecurityContext`에 `Authentication`을 저장합니다.
11. `SecurityFilterChain`을 설정합니다.
12. 공개 API와 인증 API 요청을 비교합니다.
13. Study owner와 Todo author 관계를 추가합니다.
14. `@AuthenticationPrincipal`로 현재 사용자를 전달받습니다.
15. Service에서 작성자 권한을 검증합니다.
16. `401`·`403` Handler를 작성합니다.
17. 전체 인증·인가 시나리오를 테스트합니다.
Security 파일을 한 번에 복사하지 않습니다. 토큰 생성만 되는 상태, Filter가 동작하는 상태, 접근 규칙이 적용된 상태, 작성자 검증까지 적용된 상태를 나누어 실행합니다.
## JWT 의존성과 설정
## JWT 라이브러리 의존성
`build.gradle`에 프로젝트에서 사용할 JWT 라이브러리를 추가합니다. 샘플은 JJWT를 사용합니다.
```javascript
dependencies {
    implementation 'io.jsonwebtoken:jjwt-api:...'
    runtimeOnly 'io.jsonwebtoken:jjwt-impl:...'
    runtimeOnly 'io.jsonwebtoken:jjwt-jackson:...'
}
```
버전은 저장소의 `build.gradle`과 Spring Boot·Java 버전에 맞는 현재 프로젝트 값을 사용합니다. 역할은 다음처럼 나뉩니다.
<table header-row="true">
<tr>
<td>의존성</td>
<td>역할</td>
</tr>
<tr>
<td>`jjwt-api`</td>
<td>코드에서 사용하는 공개 API를 제공합니다.</td>
</tr>
<tr>
<td>`jjwt-impl`</td>
<td>실행 시 실제 구현을 제공합니다.</td>
</tr>
<tr>
<td>`jjwt-jackson`</td>
<td>JSON Claim 처리를 담당합니다.</td>
</tr>
</table>
의존성을 추가한 뒤 다음 명령으로 연결 구조를 확인합니다.
```bash
./gradlew dependencies
```
## application.yaml 설정
```yaml
jwt:
  issuer: studymate
  secret: ${JWT_SECRET:local-practice-secret-key-that-is-long-enough}
  access-token-expiration: 1800000
```
<table header-row="true">
<tr>
<td>설정</td>
<td>의미</td>
</tr>
<tr>
<td>`issuer`</td>
<td>토큰 발급자</td>
</tr>
<tr>
<td>`secret`</td>
<td>서명 생성과 검증에 사용할 비밀 키 재료</td>
</tr>
<tr>
<td>`access-token-expiration`</td>
<td>Access Token 유효 시간이며 단위는 밀리초입니다.</td>
</tr>
</table>
`1800000`밀리초는 30분입니다.
### Secret 관리
로컬 실습 기본값은 개발 편의를 위한 값입니다. 실제 배포 환경에서는 충분히 긴 무작위 Secret을 환경변수나 비밀 관리 시스템에서 주입해야 합니다.
```bash
export JWT_SECRET='배포환경에서-별도로-관리하는-무작위-비밀값'
```
실제 운영 Secret을 Git 저장소, Notion 예시나 프론트엔드 코드에 기록하지 않습니다.
## `@ConfigurationProperties`
```java
@ConfigurationProperties(prefix = "jwt")
public record JwtProperties(
        String issuer,
        String secret,
        long accessTokenExpiration
) {
}
```
`jwt.*` 설정을 타입이 있는 Java 객체로 묶습니다.
`jwt.issuer`, `jwt.secret`, `jwt.access-token-expiration` 설정은 각각 `issuer`, `secret`, `accessTokenExpiration` 필드에 바인딩됩니다.
설정 객체는 `@EnableConfigurationProperties(JwtProperties.class)`를 통해 활성화합니다.
Spring Boot는 문자열 설정을 Java 타입으로 바인딩합니다. 설정 키 오타와 타입 오류를 객체 사용 지점에서 더 명확하게 관리할 수 있습니다.
## JWT 구조와 Token 생성
## JWT를 정확히 이해하기
JWT는 Claim 집합을 JSON 객체로 표현하고 JWS 또는 JWE 구조에 담을 수 있는 표준입니다. 이 프로젝트는 **서명된 JWT**, 즉 JWS 형태의 Access Token을 사용합니다.
Compact JWT는 일반적으로 `header.payload.signature`처럼 점으로 구분된 세 부분으로 표현됩니다.
### Header
토큰 타입과 서명 알고리즘 같은 정보를 담습니다.
### Payload
Claim 집합을 담습니다.
<table header-row="true">
<tr>
<td>Claim</td>
<td>저장하는 정보</td>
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
<td>`iat`</td>
<td>토큰 발급 시각</td>
</tr>
<tr>
<td>`exp`</td>
<td>토큰 만료 시각</td>
</tr>
</table>
### Signature
Header와 Payload가 발급 후 변경되지 않았는지, 서버가 가진 키로 검증할 수 있게 합니다.
> 서명은 암호화와 다릅니다. 서명된 JWT의 Payload는 Base64URL 디코딩으로 내용을 확인할 수 있으므로 비밀번호, DB 비밀번호, API Secret과 같은 민감한 값을 넣으면 안 됩니다.
## JwtToken과 TokenResponse
내부 토큰 결과:
```java
public record JwtToken(String accessToken) {
}
```
API 응답 DTO:
```java
public record TokenResponse(String accessToken) {

    public static TokenResponse from(
            JwtToken token
    ) {
        return new TokenResponse(
                token.accessToken()
        );
    }
}
```
두 타입을 나누면 JWT 생성 결과와 외부 API 응답을 구분할 수 있습니다. 현재는 필드가 같지만 이후 Refresh Token이나 만료 시간이 추가될 때 책임 차이가 드러날 수 있습니다.
### Record 복습
Record는 생성자, 접근자, `equals`, `hashCode`, `toString` 등을 제공합니다. 값을 읽을 때는 일반 class의 `getAccessToken()`이 아니라 `response.accessToken()`을 사용합니다.
## JwtProvider Bean
```java
@Component
public class JwtProvider {

    private final JwtProperties properties;
    private final SecretKey key;

    public JwtProvider(JwtProperties properties) {
        this.properties = properties;
        this.key = Keys.hmacShaKeyFor(
                properties.secret()
                        .getBytes(StandardCharsets.UTF_8)
        );
    }
}
```
`JwtProvider`는 Token 생성, Token 파싱, 서명과 만료 검증, Claim 읽기와 `userId` 추출을 담당합니다.
Controller가 JWT 라이브러리를 직접 다루지 않고 AuthService와 Filter가 Provider를 공유합니다.
## Access Token 생성
```java
public JwtToken generateToken(UserEntity user) {
    long now = System.currentTimeMillis();
    long expiresAt = now
            + properties.accessTokenExpiration();

    String accessToken = generateAccessToken(
            user,
            expiresAt
    );

    return new JwtToken(accessToken);
}
```
```java
private String generateAccessToken(
        UserEntity user,
        long expiresAt
) {
    Date issuedAt = new Date();
    Date expiration = new Date(expiresAt);

    return Jwts.builder()
            .issuer(properties.issuer())
            .subject(String.valueOf(user.getId()))
            .claim(
                    "authority",
                    user.getRole().name()
            )
            .claim("email", user.getEmail())
            .issuedAt(issuedAt)
            .expiration(expiration)
            .signWith(key)
            .compact();
}
```
사용자 ID는 표준 `subject`, 나머지는 사용자 정의 Claim에 넣습니다.
## 로그인 응답 변경
Chapter 05의 AuthService는 UserResponse를 반환했습니다. 이제 비밀번호 검증 후 JWT를 발급합니다.
```java
private final JwtProvider jwtProvider;
```
```java
public TokenResponse login(LoginRequest request) {
    UserEntity user = findUserByEmailOrThrow(
            request.email()
    );

    validatePassword(
            request.password(),
            user.getPassword()
    );

    JwtToken token = jwtProvider.generateToken(user);
    return TokenResponse.from(token);
}
```
응답:
```json
{
  "status": 200,
  "message": "로그인에 성공했습니다.",
  "data": {
    "accessToken": "eyJ..."
  }
}
```
### 토큰 확인 실습
개발용 디코더나 코드로 Header와 Payload를 확인할 수 있지만 실제 Secret을 외부 사이트에 입력하지 않습니다. 로컬에서 만든 교육용 토큰만 사용하고, Payload에 예상한 `sub`, `email`, `authority`, `exp`가 있는지 확인합니다.
## JWT 파싱과 검증
## Claim 파싱
```java
public Claims getClaims(String token) {
    try {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    } catch (ExpiredJwtException exception) {
        throw new ExpiredTokenException();
    } catch (MalformedJwtException exception) {
        throw new InvalidTokenException(
                "JWT 형식이 올바르지 않습니다."
        );
    } catch (JwtException
            | IllegalArgumentException exception) {
        throw new InvalidTokenException();
    }
}
```
검증 대상:
- 토큰 형식
- 서명
- 만료 시간
- 파싱 가능한 Claim
## 사용자 ID 추출
```java
public Long getUserId(String token) {
    String subject = getClaims(token).getSubject();
    return Long.parseLong(subject);
}
```
토큰에 User Entity 전체를 저장하지 않습니다. 식별자를 꺼내 DB의 현재 사용자 상태를 다시 조회합니다.
1. 토큰의 userId
2. `UserRepository.findById()`
3. 현재 DB 사용자 확인
권한 변경이나 사용자 삭제가 DB에 반영되어 있다면 요청 시점의 정보를 사용할 수 있다는 장점이 있지만, 매 요청 DB 조회 비용이 생깁니다. 현재 과정에서는 정확한 흐름을 우선합니다.
## `validateToken()` 설계
```java
public boolean validateToken(String token) {
    try {
        getClaims(token);
        return true;
    } catch (ExpiredTokenException
            | InvalidTokenException exception) {
        return false;
    }
}
```
이 방식은 Filter에서 유효 여부만 확인하기 쉽지만 만료와 형식 오류의 구체적인 이유가 사라집니다. 오류 원인을 구체적인 401 응답으로 전달하려면 예외를 유지해 Security Handler에 전달하는 설계도 가능합니다.
- **boolean 반환**
	- Filter 흐름 단순
	- 실패 이유 손실
- **예외 전파**
	- 세부 오류 응답 가능
	- Security 예외 흐름 설계 필요
프로젝트의 요구에 맞게 선택하되, 현재 샘플의 동작을 먼저 이해합니다.
## Filter에서 인증 처리하기
## Filter는 Controller보다 먼저 실행된다
1. 클라이언트
2. Servlet Filter Chain
3. Spring Security Filter Chain
4. `DispatcherServlet`
5. `Controller`
인증은 대부분의 보호된 API 앞에서 공통으로 실행되어야 하므로 Controller마다 토큰 검사 코드를 반복하지 않고 Filter에 둡니다.
## Spring Security Filter 구조
Spring Security의 Servlet 지원은 `FilterChainProxy`를 중심으로 동작합니다.
1. Servlet Container
2. `DelegatingFilterProxy`
3. `FilterChainProxy`
4. 현재 요청에 맞는 SecurityFilterChain
5. 여러 Security Filter 실행
6. `DispatcherServlet`
입문 단계에서 각 내부 Filter 이름을 모두 외울 필요는 없습니다.
- **`FilterChainProxy`**
	- Spring Security Filter 실행의 중심
- **`SecurityFilterChain`**
	- 현재 요청에 어떤 Security Filter를 적용할지 정의
- **`JwtAuthenticationFilter`**
	- 우리가 추가하는 토큰 인증 Filter
Filter 순서가 중요한 이유는 인증 정보를 만든 뒤 인가 판단이 이루어져야 하기 때문입니다.
## UserPrincipal 작성
```java
@Getter
public class UserPrincipal implements UserDetails {

    private final Long userId;
    private final String email;
    private final UserRole role;

    public UserPrincipal(UserEntity user) {
        this.userId = user.getId();
        this.email = user.getEmail();
        this.role = user.getRole();
    }

    @Override
    public Collection<? extends GrantedAuthority>
    getAuthorities() {
        return List.of(
                new SimpleGrantedAuthority(
                        "ROLE_" + role.name()
                )
        );
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public String getPassword() {
        return null;
    }
}
```
`UserPrincipal`은 현재 요청에서 Spring Security가 사용할 사용자 표현입니다.
- **`UserEntity`**
	- DB 영속 객체
- **`UserPrincipal`**
	- 인증된 사용자를 Security에서 표현
현재 JWT 인증은 Filter에서 이미 검증되었으므로 principal에 비밀번호를 보관하지 않습니다.
## Authentication 구조
Spring Security의 현재 인증 정보는 다음 구조로 이해합니다.
```plain text
SecurityContextHolder
└── SecurityContext
    └── Authentication
        ├── principal
        ├── credentials
        └── authorities
```
- `principal`: 현재 사용자, 여기서는 UserPrincipal
- `credentials`: 인증 자격 정보, 인증 후에는 보통 노출하지 않음
- `authorities`: ROLE_USER 같은 권한
## JwtAuthenticationFilter 작성
```java
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter
        extends OncePerRequestFilter {

    private final JwtProvider jwtProvider;
    private final UserRepository userRepository;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String token = extractToken(request);

        if (token != null
                && jwtProvider.validateToken(token)) {
            Long userId = jwtProvider.getUserId(token);

            userRepository.findById(userId)
                    .ifPresent(this::setAuthentication);
        }

        filterChain.doFilter(request, response);
    }
}
```
`OncePerRequestFilter`는 요청당 한 번 실행되는 Filter를 작성하는 기반 클래스입니다.
## Bearer Token 추출
```java
private String extractToken(
        HttpServletRequest request
) {
    String authorization = request.getHeader(
            HttpHeaders.AUTHORIZATION
    );

    if (authorization == null
            || !authorization.startsWith("Bearer ")) {
        return null;
    }

    String token = authorization
            .substring(7)
            .trim();

    if (token.isEmpty()) {
        return null;
    }

    return token;
}
```
Header 형식:
```javascript
Authorization: Bearer eyJ...
```
`Bearer `는 일곱 문자이므로 이후 문자열이 실제 토큰입니다. 공백과 빈 토큰도 검사합니다.
## Authentication 저장
```java
private void setAuthentication(UserEntity user) {
    UserPrincipal principal =
            new UserPrincipal(user);

    Authentication authentication =
            new UsernamePasswordAuthenticationToken(
                    principal,
                    null,
                    principal.getAuthorities()
            );

    SecurityContext context =
            SecurityContextHolder.createEmptyContext();
    context.setAuthentication(authentication);
    SecurityContextHolder.setContext(context);
}
```
처리 결과:
1. JWT 유효
2. DB에서 User 확인
3. UserPrincipal 생성
4. Authentication 생성
5. SecurityContext에 저장
6. 이후 인가와 Controller에서 현재 사용자 사용
Spring Security는 요청 처리가 끝날 때 SecurityContext를 정리합니다. 현재 인증 정보가 다른 요청에 잘못 남지 않도록 Filter Chain이 관리합니다.
## `filterChain.doFilter()`
```java
filterChain.doFilter(request, response);
```
다음 Filter 또는 Controller 쪽으로 요청을 계속 전달합니다. 이 호출을 빠뜨리면 요청이 Controller까지 진행되지 않습니다.
## SecurityFilterChain 설정
## PasswordEncoder Bean 중복 주의
Chapter 05에서 이미 `PasswordConfig`에 PasswordEncoder Bean을 등록했습니다. SecurityConfig에도 같은 타입 Bean을 다시 만들면 중복 후보 문제가 생길 수 있습니다.
- **선택 A**
	- PasswordConfig 유지
	- SecurityConfig에는 PasswordEncoder Bean을 만들지 않음
- **선택 B**
	- PasswordEncoder Bean을 SecurityConfig로 이동
	- 기존 PasswordConfig 제거
두 곳에 동일 Bean을 복사하지 않습니다. 이 자료에서는 Chapter 05의 `PasswordConfig`를 유지합니다.
## SecurityConfig 작성
```java
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter
            jwtAuthenticationFilter;
    private final JwtAuthenticationEntryPoint
            authenticationEntryPoint;
    private final JwtAccessDeniedHandler
            accessDeniedHandler;

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                "/error",
                                "/api/v1/users/signup",
                                "/api/v1/auth/login"
                        ).permitAll()
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/v1/studies/**"
                        ).permitAll()
                        .anyRequest().authenticated()
                )
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint(
                                authenticationEntryPoint
                        )
                        .accessDeniedHandler(
                                accessDeniedHandler
                        )
                )
                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }
}
```
## 공개 API와 보호 API
- **`permitAll`**: 인증 없이 접근할 수 있습니다.
	- `/api/v1/users/signup`
	- `/api/v1/auth/login`
	- `GET /api/v1/studies/**`
- **`authenticated`**: 유효한 인증 정보가 필요합니다.
	- Study 생성·수정·삭제
	- Todo 생성·수정·삭제
	- 그 밖의 보호된 요청
회원가입과 로그인은 토큰을 발급받기 전 호출해야 하므로 공개되어야 합니다.
## STATELESS
```java
SessionCreationPolicy.STATELESS
```
Spring Security가 HTTP Session에 인증 상태를 저장하고 다음 요청에서 복원하는 방식을 사용하지 않도록 설정합니다.
1. 요청 1의 인증 상태를 서버 Session에 저장하지 않음
2. 요청 2는 자신의 Bearer Token을 다시 보내야 함
Stateless는 서버에 어떤 데이터도 저장하지 않는다는 뜻이 아닙니다. User, Study와 Todo는 DB에 저장합니다. 여기서는 **로그인 인증 상태를 HTTP Session에 보관하지 않는다**는 의미입니다.
## CSRF를 왜 비활성화하는가
CSRF는 브라우저가 인증 정보를 자동으로 첨부하는 상황에서 중요한 공격입니다. 현재 API는 Session Cookie 대신 클라이언트가 명시적으로 넣는 Authorization Bearer Header를 사용하고, 서버 Session 인증을 사용하지 않습니다. 이 구성에서는 CSRF 보호를 비활성화하는 선택을 할 수 있습니다.
```java
.csrf(AbstractHttpConfigurer::disable)
```
하지만 다음 문장처럼 외우면 안 됩니다.
- JWT를 쓰면 무조건 CSRF를 끈다
- 부정확
JWT를 Cookie에 저장하고 브라우저가 자동 전송한다면 CSRF 고려가 다시 필요합니다. 인증 정보 전달 방식과 클라이언트 환경을 보고 판단해야 합니다.
## Lambda와 Method Reference 읽기
```java
.sessionManagement(session ->
        session.sessionCreationPolicy(STATELESS)
)
```
1. Spring이 session 설정 객체 전달
2. 오른쪽 코드로 정책 설정
```java
.csrf(AbstractHttpConfigurer::disable)
```
다음 lambda와 비슷하게 읽습니다.
```java
.csrf(configurer -> configurer.disable())
```
문법보다 “어떤 설정 객체에 어떤 옵션을 적용하는가”를 먼저 읽습니다.
## 현재 사용자 사용하기
## `@AuthenticationPrincipal`
Filter가 `Authentication.principal`에 UserPrincipal을 저장했으므로 Controller에서 받을 수 있습니다.
```java
@PostMapping
public ResponseEntity<ApiResponse<Long>> create(
        @RequestBody @Valid
        CreateStudyRequest request,
        @AuthenticationPrincipal
        UserPrincipal userPrincipal
) {
    Long studyId = studyService.save(
            request,
            userPrincipal.getUserId()
    );

    return ApiResponse.created(
            "스터디를 등록했습니다.",
            studyId
    );
}
```
전체 연결:
1. `JwtAuthenticationFilter`
2. `Authentication.principal = UserPrincipal`
3. SecurityContextHolder 저장
4. Spring MVC가 @AuthenticationPrincipal 해결
5. Controller 매개변수 전달
Controller가 Authorization Header를 다시 파싱하지 않습니다.
## 작성자 관계와 인가
## Study owner 추가
```java
@ManyToOne(fetch = FetchType.LAZY)
@JoinColumn(name = "owner_id", nullable = false)
private UserEntity owner;
```
- `tb_studies.owner_id`는 `tb_users.id`를 참조합니다.
Study 생성 시 현재 사용자를 조회해 owner로 저장합니다.
```java
@Transactional
public Long save(
        CreateStudyRequest request,
        Long currentUserId
) {
    UserEntity currentUser =
            findCurrentUserOrThrow(currentUserId);

    StudyEntity study = new StudyEntity(
            request,
            currentUser
    );

    return studyRepository.save(study).getId();
}
```
토큰의 ID를 그대로 FK 숫자로 넣는 것이 아니라 User Entity 존재를 확인한 뒤 관계를 설정합니다.
## Todo author 추가
```java
@ManyToOne(fetch = FetchType.LAZY)
@JoinColumn(name = "author_id", nullable = false)
private UserEntity author;
```
- `tb_todos.author_id`는 `tb_users.id`를 참조합니다.
Todo가 속한 Study와 Todo를 작성한 User는 서로 다른 관계입니다.
- **`Todo.study`**
	- 어느 Study의 할 일인가
- **`Todo.author`**
	- 누가 작성했는가
## Study 작성자 검증
```java
public void validateOwner(Long currentUserId) {
    if (!owner.getId().equals(currentUserId)) {
        throw new StudyForbiddenException();
    }
}
```
Service:
```java
@Transactional
public void update(
        Long id,
        UpdateStudyRequest request,
        Long currentUserId
) {
    StudyEntity study = findStudyOrThrow(id);
    study.validateOwner(currentUserId);
    study.update(request);
}
```
순서가 중요합니다.
1. Study 존재 확인
2. 작성자 권한 확인
3. 상태 변경
## Todo 작성자 검증
```java
public void validateAuthor(Long currentUserId) {
    if (!author.getId().equals(currentUserId)) {
        throw new TodoForbiddenException();
    }
}
```
내용 수정, 상태 변경과 삭제 전에 호출합니다.
- **JWT 검증**
	- 사용자 인증
- **Todo author 비교**
	- 작업 권한 인가
## 401과 403
### 401 Unauthorized
현재 사용자를 인증할 수 없는 상황입니다.
- 토큰 없음
- Bearer 형식 오류
- 서명 검증 실패
- 만료 토큰
- 토큰 사용자 ID가 DB에 없음
Spring Security에서는 `AuthenticationEntryPoint`가 인증이 필요한 요청의 실패 응답을 만들 수 있습니다.
### 403 Forbidden
인증은 되었지만 권한이 없는 상황입니다.
1. 사용자 1 인증 성공
2. 사용자 2의 Study 수정 시도
3. `403 Forbidden`
Spring Security 접근 규칙의 권한 부족은 `AccessDeniedHandler`가 처리할 수 있고, Entity의 `StudyForbiddenException` 같은 도메인 인가 실패는 GlobalExceptionHandler에서 403으로 변환할 수 있습니다. 두 경로의 응답 모양을 일치시키는 것이 중요합니다.
### Security Handler와 MVC Handler의 차이
- **Controller에 도달하기 전 Security Filter에서 실패**
	- `AuthenticationEntryPoint / AccessDeniedHandler`
- **Controller·Service 실행 중 도메인 예외**
	- `@RestControllerAdvice`
Security Filter에서 발생한 오류는 일반적인 Controller Advice 흐름에 자동으로 들어가지 않을 수 있습니다. 따라서 Security 전용 Handler가 필요합니다.
## 전체 요청 흐름
### 로그인
1. `POST /auth/login`
2. `AuthController`
3. 이메일/비밀번호 검증
4. `JwtProvider.generateToken()`
5. 서명된 Access Token
6. `TokenResponse`
### 인증된 Study 생성
1. `POST /studies + Authorization Header`
2. `FilterChainProxy`
3. `JwtAuthenticationFilter`
4. Bearer Token 추출
5. JWT 검증
6. userId 추출
7. User 조회
8. UserPrincipal과 Authentication 생성
9. SecurityContext 저장
10. 권한 규칙 통과
11. `StudyController`
12. `@AuthenticationPrincipal`
13. `StudyService`
14. owner 관계 저장
### 다른 사용자의 Study 수정
1. 사용자 2의 유효한 JWT
2. 인증 성공
3. StudyController 실행
4. StudyService가 Study 조회
5. validateOwner(사용자 2)
6. owner는 사용자 1
7. `StudyForbiddenException`
8. 403 응답
## 직접 확인하기
### 인증 흐름 네 가지 비교
1. 토큰 없이 `GET /studies`
2. 토큰 없이 `POST /studies`
3. 잘못된 토큰으로 `POST /studies`
4. 유효한 토큰으로 `POST /studies`
각 요청이 Filter, Controller 중 어디까지 도달하는지 중단점으로 확인합니다.
### Header 형식 실험
```plain text
Authorization 없음
Authorization: eyJ...
Authorization: Bearer
Authorization: Bearer eyJ...
```
`extractToken()` 결과를 비교합니다.
### JWT 변조 실험
로컬 교육용 토큰의 Payload 문자 하나를 바꿔 서명 검증이 실패하는지 확인합니다. Secret을 외부 서비스에 입력하지 않습니다.
### 만료 실험
로컬 설정에서 만료 시간을 매우 짧게 바꾸고 로그인 직후와 만료 후 요청을 비교한 뒤 원래 값으로 되돌립니다.
### `filterChain.doFilter()` 제거
임시로 호출을 제거했을 때 Controller가 실행되지 않는지 확인한 뒤 즉시 복구합니다.
### SecurityContext 확인
Filter에서 저장 직후와 Controller에서 `@AuthenticationPrincipal`을 받은 시점의 userId를 비교합니다.
### 두 사용자 인가 테스트
- **사용자 A 가입·로그인**
	- Study 생성
- **사용자 B 가입·로그인**
	- A의 Study 수정 시도
	- 403
- **사용자 A 토큰**
	- 자신의 Study 수정
	- 성공
### Session 확인
브라우저나 API 도구에서 서버 Session 없이 각 요청에 토큰을 다시 넣어야 하는지 확인합니다. `STATELESS`의 의미를 실제 요청으로 설명합니다.
## 학습 확인
- 인증과 인가를 서로 다른 코드 위치와 실패 상태로 설명할 수 있습니다.
- JWT의 서명과 암호화를 구분하고 Payload에 민감 정보를 넣지 않아야 하는 이유를 설명할 수 있습니다.
- Filter가 Controller보다 먼저 실행되는 전체 흐름을 그릴 수 있습니다.
- FilterChainProxy와 SecurityFilterChain의 기본 관계를 설명할 수 있습니다.
- SecurityContextHolder 내부의 Authentication과 principal을 설명할 수 있습니다.
- `@AuthenticationPrincipal` 값이 어디에서 만들어지는지 설명할 수 있습니다.
- `STATELESS`가 DB 비저장을 뜻하지 않는다는 점을 설명할 수 있습니다.
- 401과 403을 구분할 수 있습니다.
- PasswordEncoder Bean을 설정 클래스 두 곳에 중복 등록하지 않습니다.
- 작성자 검증이 도메인 인가 규칙이라는 점을 설명할 수 있습니다.
## 다음 학습 주제
현재 과정은 Access Token 하나로 인증 흐름을 이해하는 데 집중합니다. 이후에는 필요에 따라 다음 주제로 확장할 수 있습니다.
- Refresh Token과 재발급
- Logout과 토큰 무효화 전략
- Email Verification
- Controller·Security 통합 테스트
- N+1과 Fetch Join
- 페이지네이션
- 동시성 제어
- 배포 환경 Secret 관리
새 기능은 실제 요구와 문제가 생겼을 때 추가합니다. 처음부터 모든 보안 기능과 계층을 넣지 않습니다.
## 공식 참고 문서
- [Spring Security Servlet Architecture](https://docs.spring.io/spring-security/reference/servlet/architecture.html)
- [Spring Security Authentication Architecture](https://docs.spring.io/spring-security/reference/servlet/authentication/architecture.html)
- [Spring Security Authorization](https://docs.spring.io/spring-security/reference/servlet/authorization/index.html)
- [Spring Security CSRF](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html)
- [Spring Security Password Storage](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html)
- [RFC 7519 — JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519)
- [JJWT Documentation](https://github.com/jwtk/jjwt)
<page url="https://app.notion.com/p/3a26e559a650816cba70c6fbc57e5300">인증·인가·Filter·JWT</page>
