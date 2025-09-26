# SoloLite 아키텍처 가이드

이 문서는 SoloLite 백엔드 시스템의 상세한 아키텍처와 설계 원칙을 설명합니다.

## 🏗️ 전체 아키텍처

### 시스템 개요
SoloLite는 **마이크로서비스 아키텍처**를 기반으로 한 AI 스포츠 TV 플랫폼입니다. 각 서비스는 독립적으로 배포되고 확장 가능하며, 서비스 간 통신은 gRPC를 통해 이루어집니다.

```
                    ┌─────────────────────────────────────────┐
                    │              Client Applications         │
                    │  (Web App, Mobile App, Partner Portal)  │
                    └─────────────────┬───────────────────────┘
                                      │ HTTPS/REST API
                    ┌─────────────────┴───────────────────────┐
                    │            API Gateway                │
                    │         (Load Balancer)               │
                    │         Port: 3000                    │
                    └─────────────────┬───────────────────────┘
                                      │ gRPC
                    ┌─────────────────┴───────────────────────┐
                    │            Microservices              │
                    │  ┌─────────┐ ┌─────────┐ ┌─────────┐  │
                    │  │  Auth   │ │  Admin  │ │ Camera  │  │
                    │  │ :3001   │ │ :3002   │ │ :3003   │  │
                    │  └─────────┘ └─────────┘ └─────────┘  │
                    │  ┌─────────┐ ┌─────────┐ ┌─────────┐  │
                    │  │Partner  │ │WZA-Mon  │ │ BullMQ  │  │
                    │  │ :3004   │ │ :3005   │ │ :3006   │  │
                    │  └─────────┘ └─────────┘ └─────────┘  │
                    │  ┌─────────┐ ┌─────────┐              │
                    │  │Media-R  │ │ Saga    │              │
                    │  │ :3007   │ │ :3008   │              │
                    │  └─────────┘ └─────────┘              │
                    └─────────────────┬───────────────────────┘
                                      │
                    ┌─────────────────┴───────────────────────┐
                    │            Data Layer                   │
                    │  ┌─────────┐ ┌─────────┐ ┌─────────┐  │
                    │  │PostgreSQL│ │ Redis   │ │  etcd   │  │
                    │  │Cluster  │ │ Cache   │ │ Config  │  │
                    │  └─────────┘ └─────────┘ └─────────┘  │
                    └─────────────────────────────────────────┘
```

## 🔧 서비스별 상세 아키텍처

### 1. API Gateway (포트: 3000)
**역할**: 모든 클라이언트 요청의 진입점

```
┌─────────────────────────────────────────────────────────┐
│                    API Gateway                          │
├─────────────────────────────────────────────────────────┤
│  • 라우팅 및 로드밸런싱                                 │
│  • 요청 검증 및 필터링                                   │
│  • 인증 토큰 검증                                        │
│  • API 키 검증                                          │
│  • 요청 로깅 및 모니터링                                 │
│  • CORS 처리                                            │
│  • Rate Limiting                                        │
│  • Circuit Breaker                                      │
│  • Request/Response Transformation                      │
└─────────────────────────────────────────────────────────┘
```

**주요 기능**:
- 클라이언트 요청을 적절한 마이크로서비스로 라우팅
- JWT 토큰 및 API 키 기반 인증
- 요청/응답 로깅 및 모니터링
- CORS 정책 적용
- Rate Limiting 및 Circuit Breaker 패턴 구현

### 2. Auth Service (포트: 3001)
**역할**: 인증, 인가, 사용자 관리

```
┌─────────────────────────────────────────────────────────┐
│                    Auth Service                          │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   JWT       │ │   API Key   │ │   User      │        │
│  │ Management  │ │ Management  │ │ Management  │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   OAuth     │ │   Session   │ │   Security  │        │
│  │ Integration │ │ Management  │ │   Policies  │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Role      │ │   Permission│ │   Audit     │        │
│  │ Management  │ │ Management  │ │   Logging   │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
└─────────────────────────────────────────────────────────┘
```

**데이터베이스**: `auth_service`
- **auth 스키마**: `users`, `user_sessions`, `roles`, `permissions`, `cameras`, `camera_credentials`, `user_roles`, `role_permissions`
- **security 스키마**: `api_keys`, `revoked_tokens`, `login_attempts`, `ip_access_control`, `security_policies`
- **audit 스키마**: `audit_logs`

### 3. Admin Service (포트: 3002)
**역할**: 관리자 기능 및 시스템 설정

```
┌─────────────────────────────────────────────────────────┐
│                    Admin Service                         │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   User      │ │   System    │ │   Content   │        │
│  │ Management  │ │   Settings  │ │ Management  │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Audit     │ │   Reports   │ │   Analytics │        │
│  │   Logs      │ │   & Stats   │ │   Dashboard  │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Partner   │ │   Security  │ │   Backup    │        │
│  │ Management  │ │   Policies  │ │   Management│        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
└─────────────────────────────────────────────────────────┘
```

**데이터베이스**: `admin_service`
- **admin 스키마**: `admins`, `admin_users`, `admin_sessions`, `roles`, `permissions`, `admin_roles`, `role_permissions`, `partners`
- **security 스키마**: `admin_api_keys`, `api_keys`, `admin_login_attempts`, `ip_access_control`, `security_policies`
- **audit 스키마**: `admin_audit_logs`, `audit_logs`
- **system 스키마**: `system_configs`

### 4. Camera Service (포트: 3003)
**역할**: 카메라 및 스트리밍 관리

```
┌─────────────────────────────────────────────────────────┐
│                    Camera Service                       │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Camera    │ │  Streaming  │ │   Recording │        │
│  │ Management  │ │   Control   │ │   Control   │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Media     │ │   Storage   │ │   Quality   │        │
│  │   Router    │ │ Management  │ │   Control   │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   PTZ       │ │   ONVIF     │ │   Health    │        │
│  │   Control   │ │   Protocol  │ │   Check     │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
└─────────────────────────────────────────────────────────┘
```

**데이터베이스**: `camera_service`
- **camera 스키마**: `models`, `devices`, `model_capabilities`, `firmwares`, `network_interfaces`, `stream_profiles`, `publish_targets`
- **monitoring 스키마**: `health_checks`, `device_status_history`
- **audit 스키마**: `audit_logs`

### 5. Partner Service (포트: 3004)
**역할**: 파트너 관리 및 수익 분배

```
┌─────────────────────────────────────────────────────────┐
│                    Partner Service                      │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Partner   │ │   Contract  │ │   Revenue   │        │
│  │ Management  │ │ Management  │ │ Management  │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Payment   │ │   Analytics │ │   Reports   │        │
│  │   System    │ │   & Stats   │ │   & Export  │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   API Key   │ │   Usage     │ │   Billing   │        │
│  │ Management  │ │   Tracking  │ │   System    │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
└─────────────────────────────────────────────────────────┘
```

**데이터베이스**: `partner_service`
- **partner 스키마**: `partners`, `partner_settings`, `partner_permissions`, `partner_usage`, `api_keys`
- **audit 스키마**: `partner_audit_logs`

### 6. WZA Monitor Service (포트: 3005)
**역할**: 시스템 모니터링 및 알림

```
┌─────────────────────────────────────────────────────────┐
│                  WZA Monitor Service                    │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   System    │ │   Service   │ │   Resource  │        │
│  │ Monitoring  │ │ Monitoring  │ │ Monitoring  │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Alert     │ │   Metrics   │ │   Dashboard │        │
│  │   System    │ │ Collection  │ │   & Reports │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Wowza     │ │   Stream    │ │   Health    │        │
│  │   Server    │ │   Health    │ │   Check     │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
└─────────────────────────────────────────────────────────┘
```

**데이터베이스**: `wza_monitor_service`
- **servers 스키마**: `wowza_servers`
- **streams 스키마**: `streams`
- **monitoring 스키마**: `server_health`, `stream_health`, `metrics`, `monitoring_configs`
- **alerts 스키마**: `alerts`
- **audit 스키마**: `audit_logs`

### 7. BullMQ Service (포트: 3006)
**역할**: 백그라운드 작업 및 스케줄링

```
┌─────────────────────────────────────────────────────────┐
│                    BullMQ Service                       │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Job       │ │   Queue     │ │   Worker    │        │
│  │ Management  │ │ Management  │ │ Management  │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Cron      │ │   Retry     │ │   Priority  │        │
│  │   Jobs      │ │   Logic     │ │   Queues    │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Recording │ │   Logging   │ │   Metrics   │        │
│  │   Jobs      │ │   System    │ │   Collection │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
└─────────────────────────────────────────────────────────┘
```

**데이터베이스**: `bullmq_service`
- **queue 스키마**: `channels`, `job_metadata`, `queue_settings`, `queue_statistics`
- **recording 스키마**: `recording_reservations`, `reservation_logs`
- **monitoring 스키마**: 모니터링 관련 테이블들

### 8. Media Router Service (포트: 3007)
**역할**: 미디어 라우팅 및 스트림 관리

```
┌─────────────────────────────────────────────────────────┐
│                 Media Router Service                    │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Media     │ │   Stream    │ │   Route     │        │
│  │   Routing   │ │ Management  │ │ Management  │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   CDN       │ │   Load      │ │   Quality   │        │
│  │   Integration│ │ Balancing  │ │   Control   │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Protocol  │ │   Format    │ │   Monitoring│        │
│  │   Support   │ │   Conversion│ │   & Metrics │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
└─────────────────────────────────────────────────────────┘
```

**데이터베이스**: `media_router_service`
- **routing 스키마**: `media_routes`
- **media 스키마**: `media_streams`
- **monitoring 스키마**: `route_logs`, `route_metrics`, `stream_logs`, `stream_metrics`

### 9. Saga Service (포트: 3008)
**역할**: 분산 트랜잭션 관리

```
┌─────────────────────────────────────────────────────────┐
│                    Saga Service                         │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Saga      │ │   State     │ │   Compensation│       │
│  │ Orchestrator│ │ Management  │ │   Engine    │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Event     │ │   Retry     │ │   Monitoring│        │
│  │   Sourcing  │ │   Logic     │ │   & Logging │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
└─────────────────────────────────────────────────────────┘
```

**데이터베이스**: `saga_service`
- **saga 스키마**: `saga_states` (중앙 집중식 분산 트랜잭션 상태 관리)

## 🔄 서비스 간 통신

### gRPC 통신 패턴
```
Client Request → API Gateway → Target Service
                     ↓
              Service Discovery
                     ↓
              Load Balancing
                     ↓
              Circuit Breaker
                     ↓
              Target Service Response
```

### 통신 프로토콜
- **HTTP/REST**: 클라이언트 ↔ API Gateway
- **gRPC**: 서비스 간 통신
- **WebSocket**: 실시간 통신
- **Redis Pub/Sub**: 이벤트 기반 통신

### 서비스 디스커버리
- **정적 설정**: 환경변수 기반 서비스 엔드포인트
- **헬스 체크**: 각 서비스의 상태 모니터링
- **로드밸런싱**: 요청 분산 처리

## 🗄️ 데이터베이스 아키텍처

### PostgreSQL 클러스터 구조
```
┌─────────────────────────────────────────────────────────┐
│                PostgreSQL Cluster                       │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   HAProxy   │ │   PgBouncer │ │   Patroni   │        │
│  │ Load Balancer│ │Connection  │ │   Cluster   │        │
│  │             │ │   Pooler    │ │  Manager    │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Primary   │ │   Replica   │ │    etcd     │        │
│  │ PostgreSQL  │ │ PostgreSQL  │ │   Config    │        │
│  │   :5432     │ │   :5433     │ │   Store     │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
└─────────────────────────────────────────────────────────┘
```

### 데이터베이스별 역할 및 스키마 구조

#### 1. auth_service
- **auth 스키마**: 사용자, 세션, 역할, 권한, 카메라, 카메라 인증 정보
- **security 스키마**: API 키, 폐기된 토큰, 로그인 시도, IP 접근 제어, 보안 정책
- **audit 스키마**: 감사 로그

#### 2. admin_service
- **admin 스키마**: 관리자, 관리자 사용자, 세션, 역할, 권한, 파트너
- **security 스키마**: 관리자 API 키, 일반 API 키, 로그인 시도, IP 접근 제어, 보안 정책
- **audit 스키마**: 관리자 감사 로그, 일반 감사 로그
- **system 스키마**: 시스템 설정

#### 3. camera_service
- **camera 스키마**: 모델, 디바이스, 모델 기능, 펌웨어, 네트워크 인터페이스, 스트림 프로필, 퍼블리시 타겟
- **monitoring 스키마**: 헬스 체크, 디바이스 상태 히스토리
- **audit 스키마**: 감사 로그

#### 4. partner_service
- **partner 스키마**: 파트너, 파트너 설정, 파트너 권한, 파트너 사용량, API 키
- **audit 스키마**: 파트너 감사 로그

#### 5. wza_monitor_service
- **servers 스키마**: Wowza 서버
- **streams 스키마**: 스트림
- **monitoring 스키마**: 서버 헬스, 스트림 헬스, 메트릭, 모니터링 설정
- **alerts 스키마**: 알림
- **audit 스키마**: 감사 로그

#### 6. bullmq_service
- **queue 스키마**: 채널, 작업 메타데이터, 큐 설정, 큐 통계
- **recording 스키마**: 녹화 예약, 예약 로그
- **monitoring 스키마**: 모니터링 관련 테이블들

#### 7. media_router_service
- **routing 스키마**: 미디어 라우트
- **media 스키마**: 미디어 스트림
- **monitoring 스키마**: 라우트 로그, 라우트 메트릭, 스트림 로그, 스트림 메트릭

#### 8. saga_service
- **saga 스키마**: 분산 트랜잭션 상태 (중앙 집중식 관리)

### 상세 데이터베이스 아키텍처

#### PostgreSQL 클러스터 구성 요소

##### 1. HAProxy (Load Balancer)
```
┌─────────────────────────────────────────────────────────┐
│                    HAProxy Configuration                │
├─────────────────────────────────────────────────────────┤
│  • TCP/HTTP Load Balancing                              │
│  • Health Check Monitoring                             │
│  • Failover Management                                 │
│  • SSL Termination                                     │
│  • Connection Pooling                                  │
│  • Statistics Dashboard                                │
└─────────────────────────────────────────────────────────┘
```

**주요 기능**:
- **로드밸런싱**: 읽기/쓰기 요청 분산
- **헬스 체크**: PostgreSQL 노드 상태 모니터링
- **장애 조치**: Primary 노드 장애 시 자동 전환
- **SSL 종료**: 클라이언트 연결 암호화
- **통계 수집**: 연결 수, 응답 시간, 에러율 모니터링

##### 2. PgBouncer (Connection Pooler)
```
┌─────────────────────────────────────────────────────────┐
│                  PgBouncer Configuration                │
├─────────────────────────────────────────────────────────┤
│  • Connection Pool Management                           │
│  • Transaction-level Pooling                           │
│  • Session-level Pooling                               │
│  • Statement-level Pooling                             │
│  • Authentication Proxy                                 │
│  • Query Routing                                        │
└─────────────────────────────────────────────────────────┘
```

**주요 기능**:
- **연결 풀 관리**: 데이터베이스 연결 수 제한 및 재사용
- **트랜잭션 레벨 풀링**: 트랜잭션 단위로 연결 관리
- **세션 레벨 풀링**: 세션 단위로 연결 관리
- **인증 프록시**: 사용자 인증 처리
- **쿼리 라우팅**: 읽기/쓰기 쿼리 분리

##### 3. Patroni (Cluster Manager)
```
┌─────────────────────────────────────────────────────────┐
│                  Patroni Configuration                  │
├─────────────────────────────────────────────────────────┤
│  • High Availability Management                        │
│  • Automatic Failover                                  │
│  • Configuration Management                            │
│  • Health Monitoring                                   │
│  • etcd Integration                                    │
│  • Rest API                                            │
└─────────────────────────────────────────────────────────┘
```

**주요 기능**:
- **고가용성 관리**: Primary/Replica 노드 관리
- **자동 장애 조치**: Primary 노드 장애 시 자동 전환
- **설정 관리**: 클러스터 설정 중앙 관리
- **헬스 모니터링**: 노드 상태 지속적 모니터링
- **etcd 통합**: 분산 설정 저장소 연동

##### 4. etcd (Configuration Store)
```
┌─────────────────────────────────────────────────────────┐
│                    etcd Configuration                   │
├─────────────────────────────────────────────────────────┤
│  • Distributed Key-Value Store                         │
│  • Cluster State Management                            │
│  • Configuration Storage                               │
│  • Leader Election                                     │
│  • Watch API                                           │
│  • Raft Consensus Algorithm                            │
└─────────────────────────────────────────────────────────┘
```

**주요 기능**:
- **분산 키-값 저장소**: 클러스터 상태 정보 저장
- **클러스터 상태 관리**: 노드 상태 및 역할 정보 관리
- **설정 저장소**: 클러스터 설정 정보 중앙 저장
- **리더 선출**: Primary 노드 선출 및 관리
- **Watch API**: 상태 변경 실시간 모니터링

#### 데이터베이스 연결 아키텍처

##### 1. 연결 흐름
```
Application → HAProxy → PgBouncer → PostgreSQL
     ↓           ↓          ↓           ↓
   Connection  Load      Pooling    Database
   Request     Balance   Management  Processing
```

##### 2. 읽기/쓰기 분리
```
┌─────────────────────────────────────────────────────────┐
│                Read/Write Separation                    │
├─────────────────────────────────────────────────────────┤
│  Write Operations:                                      │
│  Application → HAProxy → PgBouncer → Primary PostgreSQL │
│                                                         │
│  Read Operations:                                       │
│  Application → HAProxy → PgBouncer → Replica PostgreSQL│
│                                                         │
│  Failover:                                              │
│  Primary Down → Patroni → Automatic → Replica → Primary │
└─────────────────────────────────────────────────────────┘
```

#### 데이터베이스 스키마 상세 구조

##### 1. auth_service 데이터베이스

**auth 스키마 (8개 테이블)**:
```
┌─────────────────────────────────────────────────────────┐
│                    auth 스키마                          │
├─────────────────────────────────────────────────────────┤
│  users (사용자 정보)                                    │
│  ├── id (UUID, PK)                                      │
│  ├── email (VARCHAR, UNIQUE)                           │
│  ├── password_hash (VARCHAR)                           │
│  ├── first_name (VARCHAR)                              │
│  ├── last_name (VARCHAR)                               │
│  ├── phone (VARCHAR)                                    │
│  ├── is_active (BOOLEAN)                               │
│  ├── email_verified (BOOLEAN)                          │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
│                                                         │
│  user_sessions (사용자 세션)                            │
│  ├── id (UUID, PK)                                      │
│  ├── user_id (UUID, FK)                                 │
│  ├── session_token (VARCHAR)                            │
│  ├── expires_at (TIMESTAMP)                            │
│  ├── ip_address (INET)                                  │
│  ├── user_agent (TEXT)                                  │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
│                                                         │
│  roles (역할 정의)                                      │
│  ├── id (UUID, PK)                                      │
│  ├── name (VARCHAR, UNIQUE)                            │
│  ├── description (TEXT)                                │
│  ├── is_system_role (BOOLEAN)                          │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
│                                                         │
│  permissions (권한 정의)                                │
│  ├── id (UUID, PK)                                      │
│  ├── name (VARCHAR, UNIQUE)                            │
│  ├── resource (VARCHAR)                                │
│  ├── action (VARCHAR)                                   │
│  ├── description (TEXT)                                │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
│                                                         │
│  user_roles (사용자-역할 매핑)                          │
│  ├── id (UUID, PK)                                      │
│  ├── user_id (UUID, FK)                                 │
│  ├── role_id (UUID, FK)                                 │
│  ├── assigned_at (TIMESTAMP)                           │
│  └── assigned_by (UUID, FK)                            │
│                                                         │
│  role_permissions (역할-권한 매핑)                      │
│  ├── id (UUID, PK)                                      │
│  ├── role_id (UUID, FK)                                 │
│  ├── permission_id (UUID, FK)                           │
│  ├── granted_at (TIMESTAMP)                            │
│  └── granted_by (UUID, FK)                              │
│                                                         │
│  cameras (카메라 정보)                                  │
│  ├── id (UUID, PK)                                      │
│  ├── name (VARCHAR)                                     │
│  ├── model (VARCHAR)                                    │
│  ├── ip_address (INET)                                  │
│  ├── port (INTEGER)                                     │
│  ├── status (VARCHAR)                                   │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
│                                                         │
│  camera_credentials (카메라 인증 정보)                   │
│  ├── id (UUID, PK)                                      │
│  ├── camera_id (UUID, FK)                               │
│  ├── username (VARCHAR)                                │
│  ├── password_hash (VARCHAR)                            │
│  ├── auth_type (VARCHAR)                               │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
└─────────────────────────────────────────────────────────┘
```

**security 스키마 (5개 테이블)**:
```
┌─────────────────────────────────────────────────────────┐
│                  security 스키마                        │
├─────────────────────────────────────────────────────────┤
│  api_keys (API 키 관리)                                │
│  ├── id (UUID, PK)                                      │
│  ├── key_id (VARCHAR, UNIQUE)                          │
│  ├── key_secret_hash (VARCHAR)                          │
│  ├── name (VARCHAR)                                     │
│  ├── description (TEXT)                                │
│  ├── scopes (TEXT[])                                    │
│  ├── is_active (BOOLEAN)                               │
│  ├── expires_at (TIMESTAMP)                            │
│  ├── last_used_at (TIMESTAMP)                          │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
│                                                         │
│  revoked_tokens (폐기된 토큰)                           │
│  ├── id (UUID, PK)                                      │
│  ├── token_hash (VARCHAR)                               │
│  ├── revoked_at (TIMESTAMP)                            │
│  ├── reason (VARCHAR)                                  │
│  └── revoked_by (UUID, FK)                             │
│                                                         │
│  login_attempts (로그인 시도 기록)                       │
│  ├── id (UUID, PK)                                      │
│  ├── user_id (UUID, FK)                                 │
│  ├── ip_address (INET)                                  │
│  ├── user_agent (TEXT)                                  │
│  ├── success (BOOLEAN)                                  │
│  ├── failure_reason (VARCHAR)                           │
│  ├── attempted_at (TIMESTAMP)                          │
│  └── created_at (TIMESTAMP)                            │
│                                                         │
│  ip_access_control (IP 접근 제어)                       │
│  ├── id (UUID, PK)                                      │
│  ├── ip_address (INET)                                  │
│  ├── ip_range (CIDR)                                    │
│  ├── action (VARCHAR)                                   │
│  ├── description (TEXT)                                │
│  ├── is_active (BOOLEAN)                               │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
│                                                         │
│  security_policies (보안 정책)                          │
│  ├── id (UUID, PK)                                      │
│  ├── name (VARCHAR, UNIQUE)                            │
│  ├── policy_type (VARCHAR)                             │
│  ├── configuration (JSONB)                             │
│  ├── is_active (BOOLEAN)                               │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
└─────────────────────────────────────────────────────────┘
```

**audit 스키마 (1개 테이블)**:
```
┌─────────────────────────────────────────────────────────┐
│                    audit 스키마                         │
├─────────────────────────────────────────────────────────┤
│  audit_logs (감사 로그)                                 │
│  ├── id (UUID, PK)                                      │
│  ├── user_id (UUID, FK)                                 │
│  ├── action (VARCHAR)                                   │
│  ├── resource_type (VARCHAR)                            │
│  ├── resource_id (UUID)                                 │
│  ├── old_values (JSONB)                                 │
│  ├── new_values (JSONB)                                 │
│  ├── ip_address (INET)                                  │
│  ├── user_agent (TEXT)                                  │
│  ├── created_at (TIMESTAMP)                            │
│  └── metadata (JSONB)                                   │
└─────────────────────────────────────────────────────────┘
```

##### 2. camera_service 데이터베이스

**camera 스키마 (7개 테이블)**:
```
┌─────────────────────────────────────────────────────────┐
│                    camera 스키마                        │
├─────────────────────────────────────────────────────────┤
│  models (카메라 모델 정보)                              │
│  ├── id (UUID, PK)                                      │
│  ├── model_code (VARCHAR, UNIQUE)                      │
│  ├── manufacturer (VARCHAR)                             │
│  ├── model_name (VARCHAR)                              │
│  ├── description (TEXT)                                │
│  ├── specifications (JSONB)                            │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
│                                                         │
│  devices (카메라 디바이스)                              │
│  ├── id (UUID, PK)                                      │
│  ├── model_id (UUID, FK)                                │
│  ├── serial_number (VARCHAR, UNIQUE)                   │
│  ├── ip_address (INET)                                  │
│  ├── port (INTEGER)                                     │
│  ├── mac_address (MACADDR)                              │
│  ├── firmware_version (VARCHAR)                         │
│  ├── status (VARCHAR)                                   │
│  ├── location (VARCHAR)                                 │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
│                                                         │
│  model_capabilities (모델 기능 정의)                     │
│  ├── id (UUID, PK)                                      │
│  ├── model_id (UUID, FK)                                │
│  ├── capabilities (JSONB)                               │
│  ├── max_resolution (VARCHAR)                           │
│  ├── supported_formats (TEXT[])                        │
│  ├── ptz_support (BOOLEAN)                             │
│  ├── night_vision (BOOLEAN)                            │
│  ├── audio_support (BOOLEAN)                           │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
│                                                         │
│  firmwares (펌웨어 정보)                                │
│  ├── id (UUID, PK)                                      │
│  ├── model_id (UUID, FK)                                │
│  ├── version (VARCHAR)                                  │
│  ├── release_date (DATE)                                │
│  ├── download_url (VARCHAR)                             │
│  ├── checksum (VARCHAR)                                 │
│  ├── is_latest (BOOLEAN)                               │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
│                                                         │
│  network_interfaces (네트워크 인터페이스)               │
│  ├── id (UUID, PK)                                      │
│  ├── device_id (UUID, FK)                               │
│  ├── interface_name (VARCHAR)                           │
│  ├── ip_address (INET)                                  │
│  ├── subnet_mask (INET)                                 │
│  ├── gateway (INET)                                     │
│  ├── dns_servers (INET[])                               │
│  ├── is_primary (BOOLEAN)                               │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
│                                                         │
│  stream_profiles (스트림 프로필)                        │
│  ├── id (UUID, PK)                                      │
│  ├── device_id (UUID, FK)                               │
│  ├── profile_name (VARCHAR)                            │
│  ├── resolution (VARCHAR)                              │
│  ├── frame_rate (INTEGER)                               │
│  ├── bitrate (INTEGER)                                  │
│  ├── codec (VARCHAR)                                    │
│  ├── is_active (BOOLEAN)                               │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
│                                                         │
│  publish_targets (퍼블리시 타겟)                        │
│  ├── id (UUID, PK)                                      │
│  ├── device_id (UUID, FK)                               │
│  ├── target_name (VARCHAR)                             │
│  ├── target_url (VARCHAR)                              │
│  ├── target_type (VARCHAR)                             │
│  ├── is_active (BOOLEAN)                               │
│  ├── created_at (TIMESTAMP)                            │
│  └── updated_at (TIMESTAMP)                            │
└─────────────────────────────────────────────────────────┘
```

**monitoring 스키마 (2개 테이블)**:
```
┌─────────────────────────────────────────────────────────┐
│                  monitoring 스키마                      │
├─────────────────────────────────────────────────────────┤
│  health_checks (헬스 체크)                              │
│  ├── id (UUID, PK)                                      │
│  ├── device_id (UUID, FK)                               │
│  ├── check_type (VARCHAR)                               │
│  ├── status (VARCHAR)                                   │
│  ├── response_time (INTEGER)                            │
│  ├── error_message (TEXT)                               │
│  ├── checked_at (TIMESTAMP)                            │
│  └── created_at (TIMESTAMP)                            │
│                                                         │
│  device_status_history (디바이스 상태 히스토리)         │
│  ├── id (UUID, PK)                                      │
│  ├── device_id (UUID, FK)                               │
│  ├── status (VARCHAR)                                   │
│  ├── previous_status (VARCHAR)                          │
│  ├── changed_at (TIMESTAMP)                            │
│  ├── reason (TEXT)                                      │
│  └── created_at (TIMESTAMP)                            │
└─────────────────────────────────────────────────────────┘
```

##### 3. saga_service 데이터베이스

**saga 스키마 (1개 테이블)**:
```
┌─────────────────────────────────────────────────────────┐
│                    saga 스키마                          │
├─────────────────────────────────────────────────────────┤
│  saga_states (분산 트랜잭션 상태)                       │
│  ├── id (UUID, PK)                                      │
│  ├── saga_id (VARCHAR, UNIQUE)                         │
│  ├── current_step (INTEGER)                             │
│  ├── executed_steps (TEXT[])                            │
│  ├── status (ENUM)                                      │
│  ├── data (JSONB)                                       │
│  ├── error (TEXT)                                       │
│  ├── metadata (JSONB)                                   │
│  ├── created_at (TIMESTAMP)                            │
│  ├── updated_at (TIMESTAMP)                            │
│  └── deleted_at (TIMESTAMP)                            │
└─────────────────────────────────────────────────────────┘
```

#### 데이터베이스 성능 최적화

##### 1. 인덱스 전략
```
┌─────────────────────────────────────────────────────────┐
│                    인덱스 전략                           │
├─────────────────────────────────────────────────────────┤
│  Primary Key Indexes:                                   │
│  • 모든 테이블의 id 컬럼에 자동 생성                    │
│                                                         │
│  Unique Indexes:                                        │
│  • users.email                                          │
│  • api_keys.key_id                                      │
│  • devices.serial_number                                │
│  • saga_states.saga_id                                  │
│                                                         │
│  Foreign Key Indexes:                                   │
│  • 모든 FK 컬럼에 자동 생성                             │
│                                                         │
│  Composite Indexes:                                      │
│  • (user_id, created_at) - 사용자별 시간순 조회        │
│  • (status, created_at) - 상태별 시간순 조회            │
│  • (ip_address, attempted_at) - IP별 로그인 시도        │
│                                                         │
│  Partial Indexes:                                       │
│  • WHERE is_active = true - 활성 레코드만 인덱스        │
│  • WHERE deleted_at IS NULL - 삭제되지 않은 레코드     │
│                                                         │
│  JSONB Indexes:                                         │
│  • GIN 인덱스 - JSONB 컬럼의 효율적 검색               │
│  • 특정 키에 대한 인덱스 - 특정 JSON 키 검색 최적화     │
└─────────────────────────────────────────────────────────┘
```

##### 2. 파티셔닝 전략
```
┌─────────────────────────────────────────────────────────┐
│                  파티셔닝 전략                          │
├─────────────────────────────────────────────────────────┤
│  Time-based Partitioning:                               │
│  • audit_logs - 월별 파티션                            │
│  • device_status_history - 월별 파티션                 │
│  • login_attempts - 월별 파티션                        │
│                                                         │
│  Hash Partitioning:                                     │
│  • users - 사용자 ID 해시 기반 파티션                   │
│  • devices - 디바이스 ID 해시 기반 파티션              │
│                                                         │
│  Range Partitioning:                                    │
│  • saga_states - 생성일 범위 기반 파티션               │
│                                                         │
│  List Partitioning:                                     │
│  • health_checks - 상태별 파티션                       │
└─────────────────────────────────────────────────────────┘
```

##### 3. 연결 풀 최적화
```
┌─────────────────────────────────────────────────────────┐
│                연결 풀 최적화                           │
├─────────────────────────────────────────────────────────┤
│  PgBouncer Configuration:                              │
│  • pool_mode = transaction                              │
│  • max_client_conn = 1000                               │
│  • default_pool_size = 25                              │
│  • reserve_pool_size = 5                               │
│  • reserve_pool_timeout = 5                             │
│  • max_db_connections = 100                            │
│                                                         │
│  Application Connection Pool:                           │
│  • min_connections = 5                                  │
│  • max_connections = 20                                │
│  • connection_timeout = 30s                            │
│  • idle_timeout = 10m                                   │
│  • max_lifetime = 1h                                   │
└─────────────────────────────────────────────────────────┘
```

#### 데이터베이스 모니터링

##### 1. 성능 메트릭
```
┌─────────────────────────────────────────────────────────┐
│                  성능 메트릭                            │
├─────────────────────────────────────────────────────────┤
│  Connection Metrics:                                    │
│  • Active connections                                  │
│  • Idle connections                                    │
│  • Connection pool utilization                         │
│  • Connection wait time                                │
│                                                         │
│  Query Performance:                                     │
│  • Query execution time                                │
│  • Slow query count                                    │
│  • Query frequency                                     │
│  • Lock wait time                                      │
│                                                         │
│  Database Health:                                       │
│  • Database size                                       │
│  • Table size growth                                   │
│  • Index usage statistics                              │
│  • Cache hit ratio                                     │
│                                                         │
│  Replication Lag:                                       │
│  • Replication delay                                   │
│  • WAL lag                                             │
│  • Replication status                                  │
└─────────────────────────────────────────────────────────┘
```

##### 2. 알림 설정
```
┌─────────────────────────────────────────────────────────┐
│                    알림 설정                            │
├─────────────────────────────────────────────────────────┤
│  Critical Alerts:                                       │
│  • Database connection failure                          │
│  • Replication lag > 1 minute                          │
│  • Disk space < 10%                                     │
│  • Query execution time > 30s                           │
│                                                         │
│  Warning Alerts:                                        │
│  • Connection pool utilization > 80%                  │
│  • Slow query count > 100/hour                          │
│  • Cache hit ratio < 90%                               │
│  • Database size growth > 1GB/day                     │
│                                                         │
│  Info Alerts:                                           │
│  • Backup completion                                    │
│  • Maintenance window start/end                        │
│  • Configuration changes                               │
└─────────────────────────────────────────────────────────┘
```

#### 백업 및 복구 전략

##### 1. 백업 전략
```
┌─────────────────────────────────────────────────────────┐
│                    백업 전략                            │
├─────────────────────────────────────────────────────────┤
│  Full Backup:                                           │
│  • Weekly full backup                                  │
│  • pg_dump with custom format                          │
│  • Compressed backup files                              │
│  • Retention: 4 weeks                                  │
│                                                         │
│  Incremental Backup:                                    │
│  • Daily incremental backup                             │
│  • WAL archiving                                        │
│  • Point-in-time recovery support                      │
│  • Retention: 30 days                                  │
│                                                         │
│  Continuous Backup:                                     │
│  • WAL streaming to backup server                      │
│  • Real-time replication                               │
│  • Cross-region backup                                  │
│  • Retention: 90 days                                  │
└─────────────────────────────────────────────────────────┘
```

##### 2. 복구 전략
```
┌─────────────────────────────────────────────────────────┐
│                    복구 전략                            │
├─────────────────────────────────────────────────────────┤
│  RTO (Recovery Time Objective):                         │
│  • Critical services: < 15 minutes                     │
│  • Standard services: < 1 hour                          │
│  • Non-critical services: < 4 hours                     │
│                                                         │
│  RPO (Recovery Point Objective):                        │
│  • Critical data: < 5 minutes                           │
│  • Standard data: < 1 hour                              │
│  • Non-critical data: < 24 hours                        │
│                                                         │
│  Recovery Procedures:                                   │
│  • Automated failover for Primary node                 │
│  • Manual failover procedures                           │
│  • Point-in-time recovery scripts                      │
│  • Disaster recovery playbook                          │
└─────────────────────────────────────────────────────────┘
```

## 🔒 보안 아키텍처

### 인증 및 인가
```
┌─────────────────────────────────────────────────────────┐
│                    Security Layer                        │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   JWT       │ │   API Key   │ │   RBAC      │        │
│  │   Tokens    │ │   System    │ │   System    │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   OAuth2    │ │   Session   │ │   Audit    │        │
│  │   Provider  │ │ Management  │ │   Logging  │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   IP        │ │   Rate      │ │   Encryption│        │
│  │   Filtering │ │   Limiting  │ │   & Hashing │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
└─────────────────────────────────────────────────────────┘
```

### 보안 정책
- **API 키 기반 인증**: SHA-256 해싱, 스코프 기반 권한
- **JWT 토큰**: 안전한 세션 관리
- **역할 기반 접근 제어**: 세밀한 권한 관리
- **환경변수 암호화**: OpenSSL AES-256-CBC
- **HTTPS 강제**: 모든 통신 암호화
- **IP 접근 제어**: 화이트리스트/블랙리스트 기반 접근 제어
- **Rate Limiting**: API 호출 빈도 제한

## 📊 모니터링 아키텍처

### 모니터링 스택
```
┌─────────────────────────────────────────────────────────┐
│                Monitoring Stack                         │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Metrics   │ │   Logs      │ │   Traces    │        │
│  │ Collection  │ │ Collection  │ │ Collection  │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Alerting  │ │   Dashboard │ │   Reports   │        │
│  │   System    │ │   System    │ │   System    │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Health    │ │   Performance│ │   Business  │        │
│  │   Checks    │ │   Metrics   │ │   Metrics   │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
└─────────────────────────────────────────────────────────┘
```

### 모니터링 지표
- **시스템 메트릭**: CPU, 메모리, 디스크, 네트워크
- **애플리케이션 메트릭**: 응답 시간, 처리량, 에러율
- **비즈니스 메트릭**: 사용자 수, 수익, 파트너 활동
- **인프라 메트릭**: 데이터베이스 성능, 캐시 히트율
- **서비스 메트릭**: 각 마이크로서비스별 성능 지표

## 🚀 확장성 및 성능

### 수평적 확장
- **서비스별 독립 확장**: 각 서비스는 독립적으로 스케일링
- **데이터베이스 샤딩**: 서비스별 데이터베이스 분리
- **캐싱 전략**: Redis 기반 다층 캐싱
- **로드밸런싱**: 서비스 인스턴스 간 요청 분산

### 성능 최적화
- **연결 풀링**: PgBouncer를 통한 데이터베이스 연결 최적화
- **비동기 처리**: BullMQ를 통한 백그라운드 작업 처리
- **CDN 활용**: 정적 자원 전송 최적화
- **인덱스 최적화**: 데이터베이스 쿼리 성능 향상
- **캐시 전략**: Redis를 활용한 다층 캐싱

### 확장성 고려사항
- **마이크로서비스 독립성**: 각 서비스의 독립적 배포 및 확장
- **데이터베이스 분리**: 서비스별 데이터베이스로 의존성 최소화
- **이벤트 기반 아키텍처**: 서비스 간 느슨한 결합
- **API 버전 관리**: 하위 호환성 유지

## 🔄 배포 아키텍처

### 배포 전략
- **Blue-Green 배포**: 무중단 배포
- **Canary 배포**: 점진적 배포
- **롤백 전략**: 빠른 롤백 메커니즘
- **서비스별 독립 배포**: 각 서비스의 독립적 배포

### CI/CD 파이프라인
```
Code Commit → Build → Test → Deploy → Monitor
     ↓           ↓       ↓       ↓        ↓
   Git Hook   Docker   Unit    Staging  Health
              Build    Tests   Deploy   Check
```

### 배포 환경
- **Development**: 개발 환경
- **Staging**: 스테이징 환경
- **Production**: 프로덕션 환경

## 🔧 개발 및 운영 도구

### 개발 도구
- **Nx Monorepo**: 모노레포 관리
- **TypeScript**: 타입 안전성
- **NestJS**: Node.js 프레임워크
- **TypeORM**: ORM
- **Jest**: 테스트 프레임워크

### 운영 도구
- **Docker**: 컨테이너화
- **PM2**: 프로세스 관리
- **Nginx**: 리버스 프록시
- **Redis**: 캐싱 및 세션 저장
- **PostgreSQL**: 메인 데이터베이스

### 모니터링 도구
- **Winston**: 로깅
- **Prometheus**: 메트릭 수집
- **Grafana**: 대시보드
- **AlertManager**: 알림 관리

## 📋 아키텍처 원칙

### 설계 원칙
1. **단일 책임 원칙**: 각 서비스는 하나의 비즈니스 도메인만 담당
2. **느슨한 결합**: 서비스 간 의존성 최소화
3. **높은 응집성**: 관련 기능들을 하나의 서비스에 집중
4. **확장성**: 수평적 확장 가능한 설계
5. **장애 격리**: 한 서비스의 장애가 다른 서비스에 영향 없음

### 운영 원칙
1. **자동화**: 배포, 모니터링, 알림 자동화
2. **가시성**: 모든 시스템 상태의 가시성 확보
3. **복구성**: 장애 발생 시 빠른 복구 가능
4. **보안성**: 모든 레벨에서 보안 강화
5. **성능**: 지속적인 성능 최적화

## 🎯 향후 계획

### 단기 계획
- **API 문서화**: Swagger/OpenAPI 기반 API 문서 자동 생성
- **테스트 커버리지**: 단위 테스트 및 통합 테스트 확대
- **모니터링 강화**: 더 상세한 메트릭 및 알림 설정

### 중기 계획
- **마이크로서비스 확장**: 새로운 비즈니스 도메인 서비스 추가
- **성능 최적화**: 캐싱 전략 및 데이터베이스 최적화
- **보안 강화**: 추가적인 보안 레이어 구현

### 장기 계획
- **AI/ML 통합**: AI 기반 기능 추가
- **국제화**: 다국어 지원
- **클라우드 마이그레이션**: 클라우드 네이티브 아키텍처로 전환

---

이 아키텍처는 SoloLite 시스템의 확장성, 안정성, 보안성을 보장하며, 개발팀이 효율적으로 개발하고 운영할 수 있도록 설계되었습니다. 각 서비스는 독립적으로 개발, 배포, 확장 가능하며, 전체 시스템의 안정성과 성능을 최적화할 수 있습니다.