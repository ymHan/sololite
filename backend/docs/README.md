# SoloLite Backend System

SoloLite는 AI 스포츠 TV 플랫폼을 위한 마이크로서비스 기반 백엔드 시스템입니다.

## 🏗️ 시스템 아키텍처

### 마이크로서비스 구조
SoloLite는 7개의 독립적인 마이크로서비스로 구성되어 있습니다:

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   API Gateway   │    │   Auth Service  │    │  Admin Service  │
│   (포트: 3000)   │    │   (포트: 3001)   │    │   (포트: 3002)   │
│                 │    │                 │    │                 │
│ • 라우팅        │    │ • 인증/인가      │    │ • 관리자 기능    │
│ • 로드밸런싱    │    │ • API 키 관리    │    │ • 사용자 관리    │
│ • 요청 검증     │    │ • JWT 토큰      │    │ • 시스템 설정    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
         ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
         │ Camera Service  │    │ Partner Service │    │ WZA Monitor     │
         │   (포트: 3003)   │    │   (포트: 3004)   │    │   (포트: 3005)   │
         │                 │    │                 │    │                 │
         │ • 카메라 관리   │    │ • 파트너 관리   │    │ • 모니터링      │
         │ • 스트리밍      │    │ • 계약 관리     │    │ • 알림 시스템   │
         │ • 녹화 기능     │    │ • 수익 관리     │    │ • 성능 추적     │
         └─────────────────┘    └─────────────────┘    └─────────────────┘
                                 │
                    ┌─────────────────┐
                    │  BullMQ Service │
                    │   (포트: 3006)   │
                    │                 │
                    │ • 백그라운드 작업│
                    │ • 큐 관리       │
                    │ • 스케줄링      │
                    └─────────────────┘
```

### 데이터베이스 구조
각 서비스는 독립적인 PostgreSQL 데이터베이스를 사용합니다:

- **auth_service**: 인증, 사용자, API 키 관리
- **admin_service**: 관리자 기능, 시스템 설정
- **camera_service**: 카메라, 스트리밍, 녹화 관리
- **partner_service**: 파트너, 계약, 수익 관리
- **wza_service**: 모니터링, 알림, 성능 데이터
- **bullmq_service**: 백그라운드 작업 큐
- **saga_service**: 분산 트랜잭션 관리

## 🚀 핵심 기능

### 1. 인증 및 보안
- **JWT 기반 인증**: 안전한 토큰 기반 인증
- **API 키 시스템**: SHA-256 해싱, 스코프 기반 권한 관리
- **역할 기반 접근 제어**: 사용자, 파트너, 관리자, 시스템 권한
- **환경변수 암호화**: OpenSSL AES-256-CBC 암호화

### 2. 카메라 및 스트리밍
- **실시간 스트리밍**: RTMP/WebRTC 지원
- **녹화 기능**: 자동/수동 녹화 관리
- **카메라 제어**: 원격 카메라 설정 및 관리
- **미디어 라우팅**: 효율적인 스트림 라우팅

### 3. 파트너 관리
- **파트너 등록**: 파트너 계정 생성 및 관리
- **계약 관리**: 파트너 계약 및 수익 분배
- **수익 추적**: 실시간 수익 모니터링
- **결제 시스템**: 자동화된 수익 정산

### 4. 모니터링 및 알림
- **실시간 모니터링**: 시스템 상태 및 성능 추적
- **알림 시스템**: 이메일, SMS, 푸시 알림
- **성능 분석**: 서비스별 성능 지표 수집
- **장애 대응**: 자동 장애 감지 및 알림

### 5. 백그라운드 작업
- **작업 큐**: BullMQ 기반 비동기 작업 처리
- **스케줄링**: Cron 기반 정기 작업
- **배치 처리**: 대용량 데이터 처리
- **재시도 메커니즘**: 실패한 작업 자동 재시도

## 🛠️ 기술 스택

### 백엔드 프레임워크
- **NestJS**: Node.js 기반 마이크로서비스 프레임워크
- **TypeScript**: 타입 안전성과 개발 생산성
- **Nx Monorepo**: 단일 저장소에서 여러 서비스 관리

### 데이터베이스
- **PostgreSQL**: 메인 데이터베이스
- **TypeORM**: ORM 및 마이그레이션
- **Redis**: 캐싱 및 세션 관리

### 통신 및 메시징
- **gRPC**: 서비스 간 통신
- **BullMQ**: 백그라운드 작업 큐
- **WebSocket**: 실시간 통신

### 인프라 및 배포
- **Nginx**: 리버스 프록시 및 로드밸런싱
- **HAProxy**: 데이터베이스 로드밸런싱

## 📁 프로젝트 구조

```
backend/
├── apps/                    # 마이크로서비스 애플리케이션
│   ├── api-gateway/        # API 게이트웨이
│   ├── api-auth/          # 인증 서비스
│   ├── api-admin/         # 관리자 서비스
│   ├── api-camera/        # 카메라 서비스
│   ├── api-partner/       # 파트너 서비스
│   ├── api-wza-monitor/   # 모니터링 서비스
│   └── api-bullmq/        # 백그라운드 작업 서비스
├── libs/                   # 공유 라이브러리
│   ├── shared/            # 공통 유틸리티
│   ├── entities/          # 데이터베이스 엔티티
│   ├── database/          # 데이터베이스 설정
│   └── config/            # 설정 관리
├── scripts/               # 관리 스크립트
├── docs/                  # 문서
├── sql/                   # 데이터베이스 스키마
└── infra/                  # 인프라 설정
```

## 🔧 개발 환경 설정

### 1. 사전 요구사항
- Node.js 18.x 이상
- pnpm 8.x 이상
- PostgreSQL 13.x 이상
- Redis 6.x 이상

### 2. 로컬 개발 환경
```bash
# 저장소 클론
git clone <repository-url>
cd sololite/backend

# 의존성 설치
pnpm install

# 환경변수 설정
# 암호화된 환경변수 파일 복호화
./scripts/decrypt-env.sh

# PostgreSQL 서비스 시작
sudo systemctl start postgresql

# 모든 서비스 시작
./scripts/service-manager.sh start dev
```

### 3. 서비스별 개발
```bash
# 개별 서비스 시작
pnpm run start:gateway
pnpm run start:auth
pnpm run start:admin
pnpm run start:camera
pnpm run start:partner
pnpm run start:wza-monitor
pnpm run start:bullmq

# 서비스 상태 확인
./scripts/service-manager.sh status
```

## 📚 추가 문서

- [개발자 가이드](./DEVELOPER_GUIDE.md) - 상세한 개발 가이드
- [API 문서](./API_DOCUMENTATION.md) - API 엔드포인트 문서
- [아키텍처 가이드](./ARCHITECTURE.md) - 시스템 아키텍처 상세 설명
- [API 키 가이드](./API_KEY_GUIDE.md) - API 키 시스템 사용법
- [배포 가이드](./DEPLOYMENT.md) - 프로덕션 배포 가이드
- [온프레미스 가이드](./ON_PREMISES_GUIDE.md) - 온프레미스 환경 설정 가이드
- [문제 해결](./TROUBLESHOOTING.md) - 일반적인 문제 해결 방법

## 🤝 기여하기

1. 이슈 생성 또는 기존 이슈 확인
2. 기능 브랜치 생성 (`git checkout -b feature/amazing-feature`)
3. 변경사항 커밋 (`git commit -m 'Add amazing feature'`)
4. 브랜치 푸시 (`git push origin feature/amazing-feature`)
5. Pull Request 생성

## 📞 지원

- **문서**: [docs/](./) 디렉토리 참조
- **이슈**: GitHub Issues 사용
- **문의**: 개발팀에 직접 문의