# REST API의 리소스

<a id="chapter-1-section-1"></a>

## REST API의 리소스

**학습 모드:** 기초부터 학습
**목표:** REST API 요청에서 리소스를 가리키는 URI와 조회에 쓰는 HTTP 메서드를 구분한다\.

REST API에서 URI는 클라이언트가 접근할 리소스를 가리킨다\. HTTP 메서드는 수행할 동작을 나타내며, GET은 리소스를 조회할 때 사용한다\. [출처 1](#source-azure-api-design)

**가상 예시·질문:** REST API의 리소스\: 작은 예부터 시작해 개념을 설명합니다\.

**활동:** REST API의 리소스\: 작은 예부터 시작해 개념을 설명합니다\.

<a id="chapter-1-section-2"></a>

## 서비스의 데이터 소유권

**학습 모드:** 기초부터 학습
**목표:** 주어진 데이터의 소유 서비스를 정하고, 다른 서비스가 데이터를 직접 수정하지 않도록 요청 경로를 제안한다\.

마이크로서비스는 자기 데이터 저장소를 관리하며, 다른 서비스가 그 저장소에 직접 접근하지 않도록 경계를 둔다\. [출처 2](#source-azure-service-data)

**가상 예시·질문:** 서비스의 데이터 소유권\: 작은 예부터 시작해 개념을 설명합니다\.

**활동:** 서비스의 데이터 소유권\: 작은 예부터 시작해 개념을 설명합니다\.

## 참고 자료

<a id="source-azure-api-design"></a>

1. [Microsoft Learn — Web API Design Best Practices](<https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design#restful-web-api-design-concepts>) — RESTful web API design concepts\: Uniform Resource Identifier \(URI\) and Uniform interface

<a id="source-azure-service-data"></a>

2. [Microsoft Learn — Data Considerations for Microservices](<https://learn.microsoft.com/en-us/azure/architecture/microservices/design/data-considerations>) — Introduction\: private data store discussion and the Note before Challenges
