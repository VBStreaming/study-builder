# 공유 DB 서버와 공유 테이블의 차이

**먼저 읽을 장:** [chapter-1](./chapter-1.md)

**적용 맥락:** 가상의 대출 서비스에서 대출 기록의 소유자가 누구인지 생각해 봅시다. (학습 환경: homelab, spring)

<a id="chapter-2-section-1"></a>

## 공유 DB 서버와 공유 테이블의 차이

**학습 모드:** 기초부터 학습
**목표:** 예시 DB 구성에서 서버만 공유하는 경우와 같은 테이블을 함께 읽고 쓰는 경우를 구별한다\.

여러 서비스가 하나의 물리 DB 서버를 쓰는 것과 같은 스키마나 테이블을 여러 서비스가 직접 읽고 쓰는 것은 다르다\. [출처 1](#source-azure-service-data)

**가상 예시·질문:** 공유 DB 서버와 공유 테이블의 차이\: 작은 예부터 시작해 개념을 설명합니다\. 가상 프로젝트\: 대출 서비스 \(homelab, spring\)\.

**활동:** 공유 DB 서버와 공유 테이블의 차이\: 작은 예부터 시작해 개념을 설명합니다\. 가상 프로젝트\: 대출 서비스 \(homelab, spring\)\.

<a id="chapter-2-section-2"></a>

## 데이터베이스 권한으로 지키는 서비스 경계

**학습 모드:** 아는 내용에서 이어가기
**목표:** 두 서비스에 서로 다른 DB 계정을 배정하고 각 계정이 접근할 수 있는 테이블의 범위를 정한다\.

서비스마다 별도 DB 계정을 쓰고 자기 데이터에만 권한을 주면, 다른 서비스의 API를 우회해 저장소에 직접 접근하는 일을 막을 수 있다\. [출처 2](#source-database-per-service-pattern)

**가상 예시·질문:** 데이터베이스 권한으로 지키는 서비스 경계\: 이전에 배운 개념에서 이어지는 점을 찾습니다\. 가상 프로젝트\: 대출 서비스 \(homelab, spring\)\.

**활동:** 데이터베이스 권한으로 지키는 서비스 경계\: 이전에 배운 개념에서 이어지는 점을 찾습니다\. 가상 프로젝트\: 대출 서비스 \(homelab, spring\)\.

## 참고 자료

<a id="source-azure-service-data"></a>

1. [Microsoft Learn — Data Considerations for Microservices](<https://learn.microsoft.com/en-us/azure/architecture/microservices/design/data-considerations>) — Introduction\: private data store discussion and the Note before Challenges

<a id="source-database-per-service-pattern"></a>

2. [Chris Richardson — Pattern\: Database per Service](<https://microservices.io/patterns/data/database-per-service.html>) — Solution\: API access, relational database isolation options, and access control
