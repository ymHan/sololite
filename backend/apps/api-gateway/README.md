# API Gateway 🚀

Solo Lite의 **통합 API Gateway**입니다. 모든 마이크로서비스를 하나의 진입점으로 통합하고, 라우팅, 인증, 로드밸런싱, 서킷 브레이커, 모니터링 등을 제공합니다.

## 🚀 주요 기능

### 🔗 **서비스 통합**
- **통합 엔드포인트**: 모든 마이크로서비스를 하나의 API로 통합
- **자동 라우팅**: 요청을 적절한 서비스로 자동 라우팅
- **서비스 디스커버리**: 동적 서비스 등록 및 발견
- **헬스 체크**: 실시간 서비스 상태 모니터링

### ⚡ **성능 최적화**
- **로드 밸런싱**: Round-robin, Random, Weighted, Least-connections 전략
- **서킷 브레이커**: 장애 서비스 자동 격리 및 복구
- **응답 캐싱**: Redis 기반 응답 캐싱
- **압축**: Gzip/Brotli 응답 압축

### 🔐 **보안 및 인증**
- **JWT 인증**: 토큰 기반 인증 시스템
- **역할 기반 접근 제어**: 세밀한 권한 관리
- **API 키 관리**: 서비스 간 API 키 인증
- **Rate Limiting**: 요청 제한 및 DDoS 방어

### 📊 **모니터링 및 로깅**
- **실시간 메트릭**: 서비스 성능 및 상태 모니터링
- **구조화된 로깅**: JSON 형태의 상세 로그
- **에러 추적**: 자동 에러 수집 및 분석
- **Swagger 문서화**: 자동 API 문서 생성

## 🏗️ 아키텍처

```
┌─────────────────────────────────────────────────────────────┐
│                    API Gateway                              │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │   Admin     │  │   Camera    │  │ WZA Monitor │        │
│  │   Service   │  │   Service   │  │   Service   │        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
├─────────────────────────────────────────────────────────────┤
│  Authentication │ Load Balancer │ Circuit Breaker          │
│  Authorization  │ Health Check  │ Rate Limiting            │
│  Logging        │ Monitoring    │ Error Handling           │
└─────────────────────────────────────────────────────────────┘
```

## 📡 API 엔드포인트

### 🔐 **인증 (Authentication)**
| 메서드 | 엔드포인트 | 설명 | 권한 |
|--------|------------|------|------|
| `POST` | `/api/v1/gateway/auth/login` | 사용자 로그인 | Public |
| `POST` | `/api/v1/gateway/auth/refresh` | 토큰 갱신 | Public |
| `POST` | `/api/v1/gateway/auth/logout` | 사용자 로그아웃 | Authenticated |
| `GET` | `/api/v1/gateway/auth/me` | 현재 사용자 정보 | Authenticated |

### 🏥 **시스템 관리**
| 메서드 | 엔드포인트 | 설명 | 권한 |
|--------|------------|------|------|
| `GET` | `/api/v1/gateway/health` | 게이트웨이 상태 확인 | Public |
| `GET` | `/api/v1/gateway/metrics` | 시스템 메트릭 | Admin |
| `GET` | `/api/v1/gateway/routes` | 사용 가능한 라우트 | Public |
| `GET` | `/api/v1/gateway/services/status` | 모든 서비스 상태 | Admin |

### 👥 **관리자 서비스 프록시**
| 메서드 | 엔드포인트 | 설명 | 권한 |
|--------|------------|------|------|
| `POST` | `/api/v1/admin/admins` | 관리자 생성 | Admin |
| `GET` | `/api/v1/admin/admins` | 관리자 목록 | Admin |
| `GET` | `/api/v1/admin/admins/:id` | 관리자 조회 | Admin |
| `PUT` | `/api/v1/admin/admins/:id` | 관리자 수정 | Admin |
| `DELETE` | `/api/v1/admin/admins/:id` | 관리자 삭제 | Super Admin |
| `POST` | `/api/v1/admin/admins/:id/approve` | 관리자 승인 | Super Admin |
| `POST` | `/api/v1/admin/admins/:id/lock` | 관리자 잠금 | Super Admin |
| `POST` | `/api/v1/admin/admins/:id/unlock` | 관리자 잠금 해제 | Super Admin |

### 📹 **카메라 서비스 프록시**
| 메서드 | 엔드포인트 | 설명 | 권한 |
|--------|------------|------|------|
| `POST` | `/api/v1/camera/devices` | 카메라 디바이스 생성 | Camera Manager |
| `POST` | `/api/v1/camera/devices/bulk` | 대량 디바이스 생성 | Camera Manager |
| `GET` | `/api/v1/camera/devices` | 디바이스 목록 | Camera Viewer |
| `GET` | `/api/v1/camera/devices/search` | 디바이스 검색 | Camera Viewer |
| `GET` | `/api/v1/camera/devices/:id` | 디바이스 조회 | Camera Viewer |
| `GET` | `/api/v1/camera/devices/:id/status` | 디바이스 상태 | Camera Viewer |
| `PUT` | `/api/v1/camera/devices/:id` | 디바이스 수정 | Camera Manager |
| `DELETE` | `/api/v1/camera/devices/:id` | 디바이스 삭제 | Camera Manager |
| `POST` | `/api/v1/camera/devices/:id/firmware` | 펌웨어 업데이트 | Camera Manager |
| `GET` | `/api/v1/camera/statistics` | 카메라 통계 | Camera Manager |
| `GET` | `/api/v1/camera/dashboard` | 카메라 대시보드 | Camera Manager |

## 🚀 사용 예제

### **1. 로그인 및 인증**
```typescript
// 로그인
const loginResponse = await fetch('/api/v1/gateway/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'admin@example.com',
    password: 'password123',
  }),
});

const { accessToken, refreshToken, user } = await loginResponse.json();

// 인증된 요청
const devicesResponse = await fetch('/api/v1/camera/devices', {
  headers: {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  },
});
```

### **2. 카메라 디바이스 관리**
```typescript
// 디바이스 생성
const createDevice = await fetch('/api/v1/camera/devices', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    modelCode: 'CAM-HD-1080P',
    serialNumber: 'SN123456789',
    partnerId: 'partner-001',
    location: 'Building A, Floor 1',
    tags: ['entrance', 'high-traffic'],
  }),
});

// 디바이스 상태 조회
const deviceStatus = await fetch('/api/v1/camera/devices/device-123/status', {
  headers: {
    'Authorization': `Bearer ${accessToken}`,
  },
});

// 대량 디바이스 생성
const bulkCreate = await fetch('/api/v1/camera/devices/bulk', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    devices: [
      { modelCode: 'CAM-HD-1080P', serialNumber: 'SN001', partnerId: 'partner-001' },
      { modelCode: 'CAM-HD-1080P', serialNumber: 'SN002', partnerId: 'partner-001' },
    ],
  }),
});
```

### **3. 관리자 관리**
```typescript
// 관리자 목록 조회
const admins = await fetch('/api/v1/admin/admins?page=1&pageSize=20', {
  headers: {
    'Authorization': `Bearer ${accessToken}`,
  },
});

// 관리자 승인
const approveAdmin = await fetch('/api/v1/admin/admins/admin-123/approve', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    reason: 'Approved after verification',
  }),
});

// 관리자 잠금
const lockAdmin = await fetch('/api/v1/admin/admins/admin-123/lock', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    durationMinutes: 60,
    reason: 'Suspicious activity detected',
  }),
});
```

### **4. 시스템 모니터링**
```typescript
// 게이트웨이 상태 확인
const health = await fetch('/api/v1/gateway/health');

// 시스템 메트릭 조회
const metrics = await fetch('/api/v1/gateway/metrics', {
  headers: {
    'Authorization': `Bearer ${accessToken}`,
  },
});

// 서비스 상태 조회
const servicesStatus = await fetch('/api/v1/gateway/services/status', {
  headers: {
    'Authorization': `Bearer ${accessToken}`,
  },
});
```

## 🔧 환경 변수

```bash
# API Gateway Configuration
GATEWAY_PORT=3000
GATEWAY_HOST=0.0.0.0
NODE_ENV=development

# Service Discovery & gRPC Configuration
ADMIN_SERVICE_URL=localhost:50051
CAMERA_SERVICE_URL=localhost:50052
WZA_MONITOR_SERVICE_URL=localhost:50053

# Authentication & Security
JWT_SECRET=your-jwt-secret-key-here
JWT_EXPIRES_IN=1h
REFRESH_TOKEN_SECRET=your-refresh-token-secret
REFRESH_TOKEN_EXPIRES_IN=7d

# Rate Limiting
RATE_LIMIT_TTL=60
RATE_LIMIT_LIMIT=100

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# Load Balancer Configuration
LOAD_BALANCER_STRATEGY=round-robin
LOAD_BALANCER_HEALTH_CHECK_INTERVAL=30
LOAD_BALANCER_MAX_RETRIES=3
LOAD_BALANCER_TIMEOUT=5000

# Circuit Breaker Configuration
CIRCUIT_BREAKER_THRESHOLD=5
CIRCUIT_BREAKER_TIMEOUT=60000
CIRCUIT_BREAKER_RESET_TIMEOUT=30000

# CORS Configuration
CORS_ORIGIN=http://localhost:3000,http://localhost:3001
CORS_METHODS=GET,POST,PUT,DELETE,PATCH,OPTIONS
CORS_ALLOWED_HEADERS=Content-Type,Authorization,X-Requested-With

# Swagger Documentation
ENABLE_SWAGGER=true
SWAGGER_PATH=api/docs
SWAGGER_TITLE=Solo Lite API Gateway
SWAGGER_DESCRIPTION=Unified API Gateway for Solo Lite Microservices
SWAGGER_VERSION=1.0.0

# Monitoring & Logging
LOG_LEVEL=info
ENABLE_REQUEST_LOGGING=true
ENABLE_RESPONSE_TIME_LOGGING=true
ENABLE_ERROR_LOGGING=true

# Security Headers
ENABLE_HELMET=true
ENABLE_CSP=true
CSP_DIRECTIVES=default-src 'self'

# Response Compression
ENABLE_COMPRESSION=true
COMPRESSION_LEVEL=6
COMPRESSION_THRESHOLD=1024
```

## 🚀 실행 방법

### **개발 환경**
```bash
# 의존성 설치
npm install

# 환경 변수 설정
cp env.example .env
# .env 파일 편집

# 개발 서버 실행
npm run start:dev
```

### **프로덕션 환경**
```bash
# 빌드
npm run build

# 프로덕션 서버 실행
npm run start:prod
```

### **Docker 실행**
```bash
# Docker 이미지 빌드
docker build -t sololite-api-gateway .

# Docker 컨테이너 실행
docker run -d \
  --name api-gateway \
  -p 3000:3000 \
  -e GATEWAY_PORT=3000 \
  -e ADMIN_SERVICE_URL=admin-service:50051 \
  -e CAMERA_SERVICE_URL=camera-service:50052 \
  sololite-api-gateway
```

## 📊 모니터링 및 로깅

### **메트릭 수집**
- **응답 시간**: 각 요청의 응답 시간 추적
- **에러율**: 서비스별 에러 발생률
- **처리량**: 초당 요청 수 (RPS)
- **서킷 브레이커 상태**: 각 서비스의 서킷 브레이커 상태

### **로그 형식**
```json
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "level": "info",
  "message": "Request completed successfully",
  "requestId": "req-123456",
  "method": "GET",
  "url": "/api/v1/camera/devices",
  "statusCode": 200,
  "responseTime": 150,
  "userId": "user-123",
  "partnerId": "partner-001",
  "ip": "192.168.1.100",
  "userAgent": "Mozilla/5.0..."
}
```

## 🔒 보안 가이드

### **인증 및 권한**
- JWT 토큰 기반 인증 사용
- 역할 기반 접근 제어 (RBAC) 구현
- API 키를 통한 서비스 간 인증
- 토큰 만료 시간 설정 및 자동 갱신

### **Rate Limiting**
- IP별 요청 제한
- 사용자별 요청 제한
- API 엔드포인트별 차등 제한
- 동적 제한 조정

### **보안 헤더**
- Helmet.js를 통한 보안 헤더 설정
- Content Security Policy (CSP) 적용
- X-Frame-Options, X-Content-Type-Options 등 설정

## 🛠️ 개발 가이드

### **새로운 서비스 추가**
1. `ServiceRegistryService`에 서비스 등록
2. gRPC 클라이언트 설정
3. 프록시 컨트롤러 생성
4. 라우팅 규칙 추가
5. 권한 설정

### **새로운 미들웨어 추가**
1. 미들웨어 클래스 생성
2. `GatewayModule`에 등록
3. 전역 또는 특정 라우트에 적용

### **새로운 가드 추가**
1. 가드 클래스 생성
2. `@UseGuards` 데코레이터로 적용
3. 권한 로직 구현

## 📈 성능 최적화

### **로드 밸런싱**
- Round-robin: 순차적 요청 분배
- Random: 랜덤 요청 분배
- Weighted: 가중치 기반 분배
- Least-connections: 연결 수 기반 분배

### **캐싱 전략**
- Redis를 통한 응답 캐싱
- TTL 기반 캐시 만료
- 캐시 무효화 전략

### **압축**
- Gzip/Brotli 응답 압축
- 설정 가능한 압축 레벨
- 최소 크기 임계값 설정

---

**API Gateway는 Solo Lite 플랫폼의 핵심 구성 요소로, 모든 마이크로서비스를 통합하고 관리하는 중앙 집중식 진입점을 제공합니다.** 🚀✨