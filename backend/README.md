# SoloLite Backend

NestJS 기반의 마이크로서비스 아키텍처 백엔드 프로젝트입니다.

## 📚 문서

자세한 문서는 [docs/](./docs/) 디렉토리를 참조하세요:

- [로컬 개발 가이드](./docs/README-LOCAL.md) - 로컬 개발 환경 설정
- [배포 가이드](./docs/DEPLOYMENT.md) - 배포 및 운영 매뉴얼  
- [스크립트 가이드](./docs/SCRIPTS.md) - 스크립트 사용법

## 🚀 빠른 시작

### Docker 개발 환경 (권장) 🐳

로컬에 PostgreSQL이 없는 경우 Docker로 간편하게 시작:

```bash
# Docker 환경 시작 (PostgreSQL + Redis)
./docker-start.sh

# 도구 포함 시작 (pgAdmin + Redis Commander)
./docker-start.sh --tools

# 환경변수 설정 (자동으로 .env.docker에서 복사됨)
# .env.local 파일이 자동 생성됩니다

# 애플리케이션 시작
pnpm start:dev

# Docker 환경 중지
./docker-stop.sh

# 데이터 초기화 (볼륨 삭제)
./docker-stop.sh --clean
```

### 기존 환경 (PostgreSQL 설치된 경우)

```bash
# 개발 환경 시작
./start.sh

# 프로덕션 환경 시작
./prod.sh

# 서비스 중지
./stop.sh
```

## 🏗️ 아키텍처

- **Framework**: NestJS
- **Monorepo**: Nx + pnpm
- **Database**: PostgreSQL 클러스터 (HAProxy + PgBouncer + etcd + Patroni) + TypeORM
- **Cache**: Redis
- **Queue**: BullMQ
- **gRPC**: Protocol Buffers
- **Testing**: Jest
- **Code Quality**: ESLint + Prettier

### 🗄️ 데이터베이스 아키텍처

```
┌─────────────────┐    ┌─────────────────┐
│   Application   │    │   Application   │
│   (Write)       │    │   (Read)        │
└─────────┬───────┘    └─────────┬───────┘
          │                      │
          ▼                      ▼
┌─────────────────┐    ┌─────────────────┐
│   HAProxy       │    │   HAProxy       │
│   (Write:5432)  │    │   (Read:5433)   │
└─────────┬───────┘    └─────────┬───────┘
          │                      │
          ▼                      ▼
┌─────────────────┐    ┌─────────────────┐
│   PgBouncer     │    │   PgBouncer     │
│   (Connection   │    │   (Connection   │
│    Pooling)     │    │    Pooling)     │
└─────────┬───────┘    └─────────┬───────┘
          │                      │
          ▼                      ▼
┌─────────────────────────────────────────┐
│         Patroni Cluster                 │
│  ┌─────────────┐  ┌─────────────┐      │
│  │   Master    │  │   Replica   │      │
│  │ PostgreSQL  │  │ PostgreSQL  │      │
│  │  (postgres) │  │ (replicator)│      │
│  └─────────────┘  └─────────────┘      │
└─────────────────────────────────────────┘
          │
          ▼
┌─────────────────┐
│      etcd       │
│ (Configuration  │
│  Management)    │
└─────────────────┘
```

**구성 요소 설명:**
- **HAProxy**: 로드 밸런싱 및 고가용성
- **PgBouncer**: 연결 풀링으로 성능 최적화
- **Patroni**: PostgreSQL 클러스터 자동 관리
- **etcd**: 클러스터 설정 및 상태 관리

## 📁 프로젝트 구조

```
backend/
├── apps/                           # 애플리케이션들
│   ├── api-gateway/               # API 게이트웨이
│   ├── api-bullmq/                # 큐 서비스
│   ├── api-partner/               # 파트너 관리 서비스
│   ├── api-wza-monitor/           # Wowza 모니터링 서비스
│   └── api-media-router/           # 미디어 라우팅 서비스
├── libs/                          # 공유 라이브러리들
│   ├── common/                    # 공통 유틸리티
│   ├── entities/                  # 데이터베이스 엔티티
│   │   ├── admin-service/         # 관리자 서비스 엔티티
│   │   ├── auth-service/          # 인증 서비스 엔티티
│   │   ├── bullmq-service/        # 큐 서비스 엔티티
│   │   ├── camera-service/        # 카메라 서비스 엔티티
│   │   ├── media-service/         # 미디어 서비스 엔티티
│   │   └── partner-service/       # 파트너 서비스 엔티티
│   ├── generated/                 # protobuf 생성 코드
│   ├── grpc/                      # gRPC 관련 코드
│   └── proto/                     # Protocol Buffer 정의
│       ├── admin-service/         # 관리자 서비스 proto
│       ├── auth-service/          # 인증 서비스 proto
│       ├── basic-service/         # 기본 서비스 proto
│       ├── bullmq-service/        # 큐 서비스 proto
│       ├── camera-service/        # 카메라 서비스 proto
│       ├── common/                # 공통 proto
│       ├── media-router-service/  # 미디어 라우터 proto
│       ├── media-service/         # 미디어 서비스 proto
│       ├── partner-service/       # 파트너 서비스 proto
│       ├── queue-service/         # 큐 서비스 proto
│       └── wza-service/           # Wowza 서비스 proto
├── scripts/                       # 유틸리티 스크립트
└── ...
```

## 🚀 마이크로서비스 개요

### 🔐 **api-gateway**
- **역할**: API 게이트웨이 및 라우팅
- **기능**: 인증, 권한 관리, 요청 라우팅, 레이트 리미팅
- **포트**: HTTP API

### 📋 **api-bullmq**
- **역할**: 백그라운드 작업 큐 관리
- **기능**: 작업 스케줄링, 큐 모니터링, 실패 처리
- **기술**: BullMQ, Redis

### 🤝 **api-partner**
- **역할**: 파트너 관리 서비스
- **기능**: 파트너 등록, 권한 관리, 사용량 추적
- **데이터**: 파트너 정보, 권한, 감사 로그

### 📊 **api-wza-monitor**
- **역할**: Wowza 서버 모니터링 및 최적 노드 선택
- **기능**: 
  - 10초 주기 메트릭 수집 (BullMQ)
  - 라우터 점수 계산 및 업데이트
  - gRPC를 통한 최적 노드 제공
- **데이터**: Wowza 메트릭, 노드 상태, 라우터 점수
- **포트**: gRPC (50058), HTTP (3005)

### 🌐 **api-media-router**
- **역할**: 미디어 스트리밍 라우팅 서비스
- **기능**:
  - 파트너 요청 처리
  - gRPC로 최적 노드 요청
  - ACL 및 상태 확인
  - RTMP/HLS URL 생성 및 반환
  - 캐싱, 레이트 리미팅, URL 서명
- **포트**: gRPC (50057), HTTP (3006)

## 🚀 시작하기

### 필수 요구사항

- Node.js 18+
- pnpm
- PostgreSQL 클러스터 (HAProxy + PgBouncer + etcd + Patroni)
- Redis

### 설치

```bash
# 의존성 설치
pnpm install

# 환경변수 설정
cp .env.local .env.local.backup
# .env.local 파일을 편집하여 실제 값으로 설정
```

### 개발 서버 실행

```bash
# 모든 서비스 개발 모드로 실행
pnpm dev

# 특정 서비스만 실행
pnpm serve:gateway
pnpm serve:bullmq
pnpm serve:partner
pnpm serve:wza-monitor
pnpm serve:media-router

# 라이브러리 빌드
pnpm build:libs
```

## 🛠️ 스크립트

### 빌드

```bash
pnpm build                    # 모든 프로젝트 빌드
pnpm build:gateway            # 게이트웨이만 빌드
pnpm build:bullmq             # BullMQ 서비스만 빌드
pnpm build:partner            # 파트너 서비스만 빌드
pnpm build:wza-monitor        # Wowza 모니터만 빌드
pnpm build:media-router       # 미디어 라우터만 빌드
pnpm build:libs               # 라이브러리들만 빌드
```

### 테스트

```bash
pnpm test                     # 모든 테스트 실행
pnpm test:gateway             # 게이트웨이 테스트
pnpm test:bullmq              # BullMQ 서비스 테스트
pnpm test:partner              # 파트너 서비스 테스트
pnpm test:wza-monitor         # Wowza 모니터 테스트
pnpm test:media-router        # 미디어 라우터 테스트
```

### 코드 품질

```bash
pnpm lint                     # ESLint 검사
pnpm format                   # Prettier 포맷팅
```

### Protocol Buffers

```bash
# proto 파일에서 TypeScript 코드 생성
cd libs/proto
./compile.sh

# 또는 개별 컴파일
protoc --plugin=./node_modules/.bin/protoc-gen-ts_proto \
  --ts_proto_out=../generated \
  --ts_proto_opt=nestJs=true \
  *.proto
```

## 🔧 설정 파일

- `pnpm-workspace.yaml`: pnpm 워크스페이스 설정
- `nx.json`: Nx 모노레포 설정
- `tsconfig.base.json`: TypeScript 기본 설정
- `eslint.config.mjs`: ESLint 설정
- `jest.config.ts`: Jest 테스트 설정

## 📝 환경변수

### 공통 환경변수 (`.env.local`)

```bash
# Database (HAProxy를 통한 PostgreSQL 클러스터)
DB_WRITE_HOST=192.168.1.123    # 쓰기 전용 HAProxy 엔드포인트
DB_WRITE_PORT=5432
DB_READ_HOST=192.168.1.124     # 읽기 전용 HAProxy 엔드포인트
DB_READ_PORT=5433
DB_USER=postgres
DB_PASS=Z8tQmV4zYc7xJ2rN_9dLf0aB

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

# JWT
JWT_SECRET=your_jwt_secret_key

# gRPC
GRPC_BIND=0.0.0.0:50058
```

### 서비스별 환경변수 (`env.services.example`)

각 서비스별로 필요한 환경변수를 설정할 수 있습니다:

- **api-gateway**: 게이트웨이 설정
- **api-bullmq**: 큐 서비스 설정
- **api-partner**: 파트너 서비스 설정
- **api-wza-monitor**: Wowza 모니터링 설정
- **api-media-router**: 미디어 라우팅 설정

## 🧪 테스트

```bash
# 전체 테스트 실행
pnpm test

# 특정 프로젝트 테스트
nx test api-gateway
nx test api-bullmq
nx test api-partner
nx test api-wza-monitor
nx test api-media-router

# 테스트 커버리지
pnpm test:coverage
```

## 📦 배포

```bash
# 프로덕션 빌드
pnpm build

# 서비스 시작
./scripts/service-manager.sh start prod
```

## 🔄 서비스 간 통신

### gRPC 통신 흐름

```
┌─────────────────┐    gRPC     ┌─────────────────┐
│ api-media-router│ ──────────►│ api-wza-monitor │
│                 │            │                 │
│ • URL 생성 요청  │            │ • 최적 노드 제공 │
│ • 노드 상태 확인 │            │ • 메트릭 조회   │
└─────────────────┘            └─────────────────┘
```

### 데이터 흐름

```
┌─────────────────┐    BullMQ    ┌─────────────────┐
│ api-wza-monitor │ ──────────►  │ api-bullmq      │
│                 │              │                 │
│ • 메트릭 수집      │              │ • 작업 스케줄링    │
│ • 점수 계산       │              │ • 큐 관리         │
└─────────────────┘              └─────────────────┘
```

## 🗄️ 데이터베이스 스키마

### 주요 테이블들

- **wowza_node**: Wowza 서버 노드 정보
- **wowza_metric**: 메트릭 히스토리 데이터
- **wowza_metric_latest**: 최신 메트릭 데이터
- **wowza_app_metric**: 앱별 메트릭 데이터
- **wowza_node_partner_acl**: 노드-파트너 ACL 설정

### 트리거 함수들

- **fn_upsert_wowza_metric_latest()**: 메트릭 삽입 시 최신 테이블 자동 업데이트
- **fn_upsert_wowza_app_metric_latest()**: 앱 메트릭 삽입 시 최신 테이블 자동 업데이트

## 🤝 기여하기

1. 이슈를 생성하거나 기존 이슈를 확인하세요
2. 새로운 브랜치를 생성하세요
3. 변경사항을 커밋하세요
4. 풀 리퀘스트를 생성하세요

## 📄 라이선스

이 프로젝트는 MIT 라이선스 하에 있습니다.