# Sololite Backend

NestJS 기반의 마이크로서비스 아키텍처 백엔드 프로젝트입니다.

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
│   (Write:5432)  │    │   (Read:6432)   │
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
├── apps/                    # 애플리케이션들
│   ├── api-gateway/        # API 게이트웨이
│   └── api-bullmq/         # 큐 서비스
├── libs/                   # 공유 라이브러리들
│   ├── common/            # 공통 유틸리티
│   ├── entities/          # 데이터베이스 엔티티
│   ├── generated/         # protobuf 생성 코드
│   ├── grpc/              # gRPC 관련 코드
│   └── proto/             # Protocol Buffer 정의
├── scripts/               # 유틸리티 스크립트
└── ...
```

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
cp env.example .env
# .env 파일을 편집하여 실제 값으로 설정
```

### 개발 서버 실행

```bash
# 모든 서비스 개발 모드로 실행
pnpm dev

# 특정 서비스만 실행
pnpm serve:gateway

# 라이브러리 빌드
pnpm build:libs
```

## 🛠️ 스크립트

### 빌드

```bash
pnpm build              # 모든 프로젝트 빌드
pnpm build:gateway      # 게이트웨이만 빌드
pnpm build:libs         # 라이브러리들만 빌드
```

### 테스트

```bash
pnpm test               # 모든 테스트 실행
pnpm test:service       # 특정 서비스 테스트
```

### 코드 품질

```bash
pnpm lint               # ESLint 검사
pnpm format             # Prettier 포맷팅
```

### Protocol Buffers

```bash
pnpm proto:gen          # proto 파일에서 TypeScript 코드 생성
```

## 🔧 설정 파일

- `pnpm-workspace.yaml`: pnpm 워크스페이스 설정
- `nx.json`: Nx 모노레포 설정
- `tsconfig.base.json`: TypeScript 기본 설정
- `eslint.config.mjs`: ESLint 설정
- `jest.config.ts`: Jest 테스트 설정

## 📝 환경변수

`env.example` 파일을 참고하여 필요한 환경변수를 설정하세요:

- **Database**: HAProxy 엔드포인트를 통한 PostgreSQL 클러스터 연결
  - `DB_WRITE_HOST`: 쓰기 전용 HAProxy 엔드포인트 (포트 5432)
  - `DB_READ_HOST`: 읽기 전용 HAProxy 엔드포인트 (포트 6432)
- **PgBouncer**: 연결 풀링 및 인증 설정
  - `PGBOUNCER_WRITE_USER`: 애플리케이션 쓰기 사용자
  - `PGBOUNCER_READ_USER`: 애플리케이션 읽기 사용자
  - `PGBOUNCER_SUPER_USER`: 관리용 슈퍼 유저
- **Patroni**: 클러스터 설정 (애플리케이션명, 연결 타임아웃 등)
- **Redis**: Redis 연결 정보 (인증 비밀번호 포함)
- **JWT**: JWT 시크릿 키
- **gRPC**: gRPC 서비스 설정

## 🧪 테스트

```bash
# 전체 테스트 실행
pnpm test

# 특정 프로젝트 테스트
nx test api-gateway
```

## 📦 배포

```bash
# 프로덕션 빌드
pnpm build

# Docker 이미지 빌드 (Dockerfile이 있는 경우)
docker build -t sololite-backend .
```

## 🤝 기여하기

1. 이슈를 생성하거나 기존 이슈를 확인하세요
2. 새로운 브랜치를 생성하세요
3. 변경사항을 커밋하세요
4. 풀 리퀘스트를 생성하세요

## 📄 라이선스

이 프로젝트는 MIT 라이선스 하에 있습니다.
