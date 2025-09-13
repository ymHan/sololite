# SoliLite BullMQ Service

SoliLite 큐 관리 및 예약 서비스입니다.

## 🚀 주요 기능

- **큐 관리**: BullMQ 기반 작업 큐 관리
- **예약 시스템**: 녹화 예약 및 스케줄링
- **채널 관리**: 방송 채널 관리
- **gRPC API**: 내부 서비스 간 통신
- **HTTP API**: API Gateway를 통한 외부 접근
- **실시간 모니터링**: 큐 상태 및 메트릭 제공

## 📋 요구사항

- Node.js 18+
- Redis 6+
- PostgreSQL 13+
- pnpm

## 🛠️ 설치 및 실행

### 개발 환경

```bash
# 의존성 설치
pnpm install

# 개발 서버 실행
pnpm serve api-bullmq

# 또는 모든 서비스 동시 실행
pnpm dev
```

### 환경 설정

```bash
# 개발 환경
PORT=3002
NODE_ENV=development
REDIS_HOST=localhost
REDIS_PORT=6379
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=sololite
DATABASE_PASSWORD=password
DATABASE_NAME=sololite
LOG_LEVEL=info

# 프로덕션 환경
PORT=3002
NODE_ENV=production
REDIS_HOST=internal-redis.company.local
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password
DATABASE_HOST=internal-db.company.local
DATABASE_PORT=5432
DATABASE_USERNAME=sololite_prod
DATABASE_PASSWORD=your-db-password
DATABASE_NAME=sololite_production
LOG_LEVEL=warn
```

## 📚 API 문서

서버 실행 후 다음 URL에서 Swagger 문서를 확인할 수 있습니다:

- **Swagger UI**: 
  - 개발: http://localhost:3002/api-docs
  - 프로덕션: https://api.aisportstv.co.kr/api/queue/api-docs
- **헬스체크**: 
  - 개발: http://localhost:3002/health
  - 프로덕션: https://api.aisportstv.co.kr/api/queue/health

## 🔐 인증

### API 키 인증

모든 요청에는 `X-API-Key` 헤더가 필요합니다:

```bash
# 개발 환경
curl -H "X-API-Key: your-api-key" http://localhost:3002/health

# 프로덕션 환경
curl -H "X-API-Key: your-api-key" https://api.aisportstv.co.kr/api/queue/health
```

### JWT 인증

특정 엔드포인트는 JWT 토큰이 필요합니다:

```bash
# 개발 환경
curl -H "Authorization: Bearer your-jwt-token" \
     -H "X-API-Key: your-api-key" \
     http://localhost:3002/api/v1/queue/channels

# 프로덕션 환경
curl -H "Authorization: Bearer your-jwt-token" \
     -H "X-API-Key: your-api-key" \
     https://api.aisportstv.co.kr/api/queue/channels
```

## 🛣️ API 엔드포인트

### 채널 관리

| 메서드 | 경로 | 설명 | 인증 |
|--------|------|------|------|
| POST | `/api/v1/queue/channels` | 채널 생성 | JWT |
| GET | `/api/v1/queue/channels` | 채널 목록 조회 | API Key |
| GET | `/api/v1/queue/channels/:channelKey` | 채널 상세 조회 | API Key |
| PUT | `/api/v1/queue/channels/:channelKey` | 채널 수정 | JWT |
| DELETE | `/api/v1/queue/channels/:channelKey` | 채널 삭제 | JWT |

### 예약 관리

| 메서드 | 경로 | 설명 | 인증 |
|--------|------|------|------|
| POST | `/api/v1/queue/reservations` | 예약 생성 | JWT |
| GET | `/api/v1/queue/reservations` | 예약 목록 조회 | API Key |
| GET | `/api/v1/queue/reservations/:id` | 예약 상세 조회 | API Key |
| PUT | `/api/v1/queue/reservations/:id` | 예약 수정 | JWT |
| DELETE | `/api/v1/queue/reservations/:id` | 예약 삭제 | JWT |

### 헬스체크

| 메서드 | 경로 | 설명 | 인증 |
|--------|------|------|------|
| GET | `/health` | 기본 헬스체크 | 없음 |
| GET | `/health/detailed` | 상세 헬스체크 | API Key |
| GET | `/health/metrics` | 메트릭 정보 | API Key |

## 🔧 gRPC API

내부 서비스 간 통신을 위한 gRPC API도 제공됩니다:

```bash
# gRPC 서버 주소
localhost:50051

# 프로토콜 버퍼 파일
libs/proto/bullmq-service/bullmq.proto
```

## 📊 모니터링

### 큐 상태 확인

```bash
# 큐 상태 조회
curl -H "X-API-Key: your-api-key" \
     https://api.aisportstv.co.kr/api/queue/health/detailed
```

### 메트릭 확인

```bash
# 시스템 메트릭 조회
curl -H "X-API-Key: your-api-key" \
     https://api.aisportstv.co.kr/api/queue/health/metrics
```

## 🧪 테스트

```bash
# 단위 테스트
pnpm test api-bullmq

# E2E 테스트
pnpm test:e2e api-bullmq

# 커버리지
pnpm test:cov api-bullmq
```

## 📝 사용 예시

### 채널 생성

```bash
curl -X POST https://api.aisportstv.co.kr/api/queue/channels \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "Authorization: Bearer your-jwt-token" \
  -d '{
    "partnerId": "partner-1",
    "channelKey": "channel-1",
    "channelName": "테스트 채널",
    "description": "테스트용 채널입니다"
  }'
```

### 예약 생성

```bash
curl -X POST https://api.aisportstv.co.kr/api/queue/reservations \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "Authorization: Bearer your-jwt-token" \
  -d '{
    "partnerId": "partner-1",
    "channelKey": "channel-1",
    "startTime": "2024-01-01T10:00:00Z",
    "endTime": "2024-01-01T11:00:00Z",
    "overlayRequired": true
  }'
```

## 🚨 문제 해결

### 일반적인 문제

1. **Redis 연결 실패**: Redis 서버 상태 확인
2. **데이터베이스 연결 실패**: PostgreSQL 서버 및 설정 확인
3. **gRPC 오류**: 프로토콜 버퍼 파일 경로 확인
4. **큐 작업 실패**: Redis 메모리 및 설정 확인

### 로그 확인

```bash
# 개발 환경
pnpm serve api-bullmq

# 프로덕션 환경
pm2 logs api-bullmq
```

## 📄 라이선스

MIT License
