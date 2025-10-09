# 🤖 Cursor AI 개발 가이드

## 📋 개요

이 문서는 Cursor AI가 Hogak Arena 프로젝트를 더 효과적으로 이해하고 도움을 줄 수 있도록 작성된 개발 가이드입니다.

## 🏗️ 프로젝트 아키텍처

### 전체 구조
```
Hogak Arena Backend (Nx Monorepo)
├── apps/                    # 마이크로서비스 애플리케이션
│   ├── api-gateway         # API 게이트웨이 (포트 3000)
│   ├── api-auth            # 인증 서비스 (포트 3001)
│   ├── api-camera          # 카메라 관리 서비스 (포트 3002)
│   ├── api-bullmq          # 큐 관리 서비스 (포트 3003)
│   ├── api-wza-monitor     # Wowza 모니터링 서비스 (포트 3004)
│   ├── api-media-router    # 미디어 라우터 서비스 (포트 3005)
│   ├── api-file-upload     # 파일 업로드 서비스 (포트 3006)
│   ├── api-partner         # 파트너 관리 서비스 (포트 3007)
│   └── api-admin           # 관리자 서비스 (포트 3008)
├── libs/                   # 공유 라이브러리
│   ├── shared/             # 공통 유틸리티 및 서비스
│   ├── common/             # 공통 모듈 (보안, 설정 등)
│   ├── entities/           # TypeORM 엔티티
│   ├── grpc/               # gRPC 통신
│   ├── saga/               # Saga 패턴 구현
│   └── database/           # 데이터베이스 모듈
└── scripts/                # 배포 및 관리 스크립트
```

### 기술 스택
- **Framework**: NestJS
- **Language**: TypeScript (Strict Mode)
- **Database**: PostgreSQL (8개 독립 데이터베이스)
- **ORM**: TypeORM with Migrations
- **Communication**: gRPC
- **Queue**: BullMQ + Redis
- **Cache**: Redis
- **Security**: Helmet, Rate Limiting, JWT, bcrypt
- **Monitoring**: Winston Logger
- **Deployment**: Docker, Nginx

## 🗄️ 데이터베이스 구조

### 서비스별 독립 데이터베이스
1. **auth_service** - 사용자 인증 및 권한 관리
2. **partner_service** - 파트너 관리
3. **camera_service** - 카메라 및 디바이스 관리
4. **bullmq_service** - 큐 및 작업 관리
5. **wza_monitor_service** - Wowza 서버 모니터링
6. **media_router_service** - 미디어 라우팅
7. **file_upload_service** - 파일 업로드 관리
8. **admin_service** - 관리자 기능
9. **saga_service** - 분산 트랜잭션 관리

### 주요 특징
- **UUID 기반**: 모든 엔티티는 UUID 사용
- **스키마 분리**: 각 서비스는 독립된 스키마 사용
- **마이그레이션**: TypeORM 마이그레이션으로 버전 관리
- **인덱스 최적화**: 143개의 최적화된 인덱스 적용

## 🔐 보안 구현

### 인증 및 권한
- **JWT 토큰**: Access Token + Refresh Token
- **API Key**: bcrypt 해시화된 API 키 시스템
- **Role-based Access**: 사용자 역할 기반 접근 제어
- **Rate Limiting**: 다층 Rate Limiting (Throttler)

### 보안 헤더
- **HSTS**: HTTP Strict Transport Security
- **CSP**: Content Security Policy
- **CORS**: 환경변수 기반 CORS 설정
- **Helmet**: 보안 헤더 자동 설정

## 🌐 네트워크 및 통신

### gRPC 통신
- **포트**: 50051 (모든 서비스)
- **Protocol Buffers**: `libs/generated/` 디렉토리
- **서비스 간 통신**: gRPC를 통한 마이크로서비스 통신

### HTTP API
- **API Gateway**: 모든 HTTP 요청의 진입점
- **RESTful API**: 표준 REST API 설계
- **Swagger**: API 문서 자동 생성

## 🚀 배포 환경

### 프로덕션 서버
- **API 서버**: `sl-v20-gateway-prd-01.api.aisportstv.co.kr`
- **CMS Nginx 서버**: `sl-v20-nginx-prd-01.cms.aisportstv.co.kr`
- **CMS 애플리케이션 서버**: `sl-v20-cms-prd-01.cms.aisportstv.co.kr`
- **도메인**: 
  - `api.aisportstv.co.kr` - API 서버
  - `cms.aisportstv.co.kr` - CMS 관리자 패널

### SSL/TLS
- **인증서**: Let's Encrypt 와일드카드 (*.aisportstv.co.kr)
- **파일**: `/etc/ssl/aisportstv.co.kr/fullchain.pem`, `privkey.pem`
- **자동 관리**: Ansible을 통한 인증서 자동 배포

### Nginx 설정
- **API 프록시**: API 서버에서 3000 포트 프록시
- **CMS 프록시**: CMS Nginx 서버에서 CMS 애플리케이션 서버로 프록시
- **SSL 터미네이션**: 각 Nginx에서 SSL 처리
- **보안 헤더**: 모든 보안 헤더 자동 적용

## 📁 주요 디렉토리 구조

### apps/ 디렉토리
각 마이크로서비스는 동일한 구조를 가집니다:
```
api-{service-name}/
├── src/
│   ├── main.ts              # 애플리케이션 진입점
│   ├── app.module.ts        # 루트 모듈
│   ├── modules/             # 기능별 모듈
│   ├── controllers/         # REST API 컨트롤러
│   ├── services/            # 비즈니스 로직
│   └── dto/                 # 데이터 전송 객체
├── project.json             # Nx 프로젝트 설정
└── tsconfig.json            # TypeScript 설정
```

### libs/ 디렉토리
```
libs/
├── shared/                  # 공유 유틸리티
│   ├── services/            # 공통 서비스 (Logger, Exception Filter 등)
│   ├── utils/               # 유틸리티 함수
│   └── constants/           # 상수 정의
├── common/                  # 공통 모듈
│   ├── security/            # 보안 모듈 (CORS, Rate Limiting)
│   └── config/              # 설정 모듈
├── entities/                # TypeORM 엔티티
│   ├── auth-service/        # 인증 서비스 엔티티
│   ├── partner-service/     # 파트너 서비스 엔티티
│   └── ...                  # 기타 서비스 엔티티
├── database/                # 데이터베이스 모듈
├── grpc/                    # gRPC 통신
└── saga/                    # Saga 패턴
```

## 🔧 개발 가이드라인

### TypeScript 설정
- **Strict Mode**: 모든 strict 옵션 활성화
- **Null Safety**: null/undefined 타입 안전성 보장
- **Type Guards**: 런타임 타입 검증

### 코딩 컨벤션
- **파일명**: kebab-case
- **클래스명**: PascalCase
- **함수/변수명**: camelCase
- **상수**: UPPER_SNAKE_CASE

### 에러 처리
- **Exception Filter**: 글로벌 예외 처리
- **Logging**: Winston을 통한 구조화된 로깅
- **Validation**: class-validator를 통한 DTO 검증

### 테스트 전략
- **Unit Tests**: 개별 컴포넌트 테스트
- **Integration Tests**: 서비스 간 통합 테스트
- **E2E Tests**: 전체 워크플로우 테스트

## 📊 모니터링 및 로깅

### 로깅 시스템
- **Winston Logger**: 구조화된 로깅
- **Log Levels**: error, warn, info, debug
- **Log Rotation**: 자동 로그 로테이션
- **Log Location**: `/opt/sololite/backend/logs/`

### 헬스체크
- **Health Endpoints**: 모든 서비스에 `/health` 엔드포인트
- **Database Health**: 데이터베이스 연결 상태 확인
- **Service Health**: 각 서비스의 상태 모니터링

## 🛠️ 개발 도구

### 스크립트
- **Service Manager**: `scripts/service-manager.sh` - 서비스 시작/중지/관리
- **SSL Manager**: `scripts/ssl-certificate-manager.sh` - SSL 인증서 관리
- **Migration**: TypeORM CLI를 통한 데이터베이스 마이그레이션

### 환경 설정
- **Environment Files**: `.env.production`, `.env.local`
- **Configuration**: `libs/config/` 모듈을 통한 중앙화된 설정
- **Validation**: 환경변수 검증 스키마

## 🔄 마이그레이션 및 배포

### 데이터베이스 마이그레이션
- **TypeORM Migrations**: 모든 스키마 변경사항 버전 관리
- **Migration Files**: `migrations/` 디렉토리에 저장
- **Rollback Support**: 마이그레이션 롤백 지원

### 배포 프로세스
1. **소스 코드 배포**: GitHub (github.com/HOGAKCORP/hogak_arena)를 통한 코드 배포
2. **의존성 설치**: `pnpm install`
3. **빌드**: `pnpm run build:all`
4. **마이그레이션**: 데이터베이스 스키마 업데이트
5. **서비스 시작**: `scripts/service-manager.sh start prod`

## 📚 문서 구조

### 핵심 문서
- `PROJECT_EVALUATION.md` - 프로젝트 전체 평가
- `ARCHITECTURE.md` - 시스템 아키텍처
- `PRODUCTION-DEPLOYMENT-GUIDE.md` - 프로덕션 배포 가이드

### 보안 문서
- `HTTPS-TLS-SETUP-GUIDE.md` - HTTPS/TLS 설정
- `EXISTING-SSL-SETUP-GUIDE.md` - 기존 SSL 활용
- `ANSIBLE-SSL-INTEGRATION-GUIDE.md` - Ansible SSL 통합

### 데이터베이스 문서
- `DATABASE_INDEX_STRATEGY.md` - 인덱스 전략
- `DATABASE_MIGRATION_STRATEGY.md` - 마이그레이션 전략
- `DATABASE_INITIAL_SETUP.md` - 초기 설정
- `MIGRATION_WORKFLOW.md` - 마이그레이션 워크플로우

## 🎯 Cursor AI 활용 팁

### 코드 수정 시 주의사항
1. **TypeScript Strict Mode**: null/undefined 처리 주의
2. **Entity Relationships**: TypeORM 관계 설정 확인
3. **gRPC Compatibility**: Protocol Buffer 호환성 유지
4. **Security**: 보안 헤더 및 인증 로직 유지

### 디버깅 가이드
1. **로그 확인**: Winston 로그를 통한 문제 진단
2. **데이터베이스**: TypeORM 쿼리 로그 확인
3. **네트워크**: gRPC 연결 상태 확인
4. **SSL**: 인증서 및 보안 설정 검증

### 성능 최적화
1. **데이터베이스**: 인덱스 활용 및 쿼리 최적화
2. **캐싱**: Redis 캐시 전략 활용
3. **비동기 처리**: BullMQ를 통한 백그라운드 작업
4. **연결 풀링**: 데이터베이스 연결 풀 최적화

---

## 📞 추가 정보

이 문서는 Hogak Arena 프로젝트의 핵심 정보를 담고 있습니다. 
더 자세한 정보는 각 문서를 참조하시기 바랍니다.

**마지막 업데이트**: 2024년 12월
**프로젝트 버전**: 프로덕션 준비 완료 (93.3/100점)
