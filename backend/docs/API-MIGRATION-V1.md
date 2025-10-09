# 🔄 API 경로 변경 안내 (V1 통일)

**변경일**: 2025년 10월 9일  
**목적**: 모든 API 경로에 버전 통일 (`/api/v1/*`)

---

## 📋 변경 사항 요약

### ✅ **모든 비즈니스 API에 `/api/v1/` 추가**

| 서비스 | 이전 경로 | 새 경로 | 상태 |
|--------|----------|---------|------|
| Auth | `/api/auth/*` | `/api/v1/auth/*` | ✅ |
| Admin | `/api/admin/*` | `/api/v1/admin/*` | ✅ |
| Partner | `/api/partner/*` | `/api/v1/partner/*` | ✅ |
| File Upload | `/api/files/*` | `/api/v1/files/*` | ✅ |
| **Camera** | `/camera/*` | `/api/v1/camera/*` | ✅ 변경됨 |
| **Media Router** | `/media-router/*` | `/api/v1/media-router/*` | ✅ 변경됨 |
| **WZA Monitor** | `/wza-monitor/*` | `/api/v1/wza-monitor/*` | ✅ 변경됨 |
| **BullMQ** | `/bullmq/*` | `/api/v1/bullmq/*` | ✅ 변경됨 |

**유틸리티 API** (변경 없음):
- `/health` ✅
- `/circuit-breaker/*` ✅
- `/api/version` ✅
- `/api/docs` ✅

---

## 🔧 상세 변경 내역

### 1. Auth Service
```diff
- POST /api/auth/register
+ POST /api/v1/auth/register

- POST /api/auth/login
+ POST /api/v1/auth/login

- GET /api/auth/profile
+ GET /api/v1/auth/profile
```

### 2. Camera Service (큰 변경!)
```diff
- GET /camera/devices
+ GET /api/v1/camera/devices

- POST /camera/devices
+ POST /api/v1/camera/devices

- GET /camera/models
+ GET /api/v1/camera/models
```

### 3. Media Router (큰 변경!)
```diff
- GET /media-router/routes
+ GET /api/v1/media-router/routes

- POST /media-router/streams
+ POST /api/v1/media-router/streams
```

### 4. WZA Monitor (큰 변경!)
```diff
- GET /wza-monitor/servers
+ GET /api/v1/wza-monitor/servers

- GET /wza-monitor/metrics
+ GET /api/v1/wza-monitor/metrics
```

### 5. BullMQ (큰 변경!)
```diff
- GET /bullmq/queues
+ GET /api/v1/bullmq/queues

- POST /bullmq/jobs
+ POST /api/v1/bullmq/jobs
```

---

## 📚 클라이언트 마이그레이션 가이드

### JavaScript/TypeScript

```typescript
// Before
const BASE_URL = 'http://localhost:3000';
const response = await fetch(`${BASE_URL}/camera/devices`);

// After
const BASE_URL = 'http://localhost:3000/api/v1';
const response = await fetch(`${BASE_URL}/camera/devices`);
```

### Python

```python
# Before
base_url = "http://localhost:3000"
response = requests.get(f"{base_url}/camera/devices")

# After
base_url = "http://localhost:3000/api/v1"
response = requests.get(f"{base_url}/camera/devices")
```

### curl

```bash
# Before
curl http://localhost:3000/camera/devices

# After
curl http://localhost:3000/api/v1/camera/devices
```

---

## 🎯 장점

### ✅ **명확한 버전 관리**

```
1. 버전이 URL에 명시됨
   → 클라이언트가 사용 중인 버전 명확

2. V2 추가 시 쉬움
   → /api/v2/* 경로로 새 버전 추가

3. 하위 호환성 유지
   → V1, V2 병행 운영 가능
```

### ✅ **일관성**

```
Before:
  /api/auth/*      (일부만 /api/)
  /camera/*        (일부는 /api/ 없음)
  /bullmq/*        (혼재)

After:
  /api/v1/auth/*   (모두 통일!) ✅
  /api/v1/camera/*
  /api/v1/bullmq/*
```

### ✅ **미래 대비**

```
현재:
  /api/v1/auth/*

나중에 V2 추가:
  /api/v1/auth/*   (계속 지원)
  /api/v2/auth/*   (새 버전 추가)

클라이언트가 점진적으로 마이그레이션 가능!
```

---

## 📊 영향받는 클라이언트

### ⚠️ **경로 변경 필요**

다음 경로를 사용하는 클라이언트는 업데이트 필요:

```
❌ /camera/*
❌ /media-router/*
❌ /wza-monitor/*
❌ /bullmq/*

↓ 변경

✅ /api/v1/camera/*
✅ /api/v1/media-router/*
✅ /api/v1/wza-monitor/*
✅ /api/v1/bullmq/*
```

---

## 🚀 적용 방법

### Backend (완료!)

```
✅ auth-proxy.controller.ts
✅ admin-proxy.controller.ts
✅ partner-proxy.controller.ts
✅ file-upload-proxy.controller.ts
✅ camera-proxy.controller.ts
✅ media-router-proxy.controller.ts
✅ wza-monitor-proxy.controller.ts
✅ bullmq-proxy.controller.ts
```

### Frontend/Client (업데이트 필요)

```javascript
// 환경변수로 BASE_URL 관리
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api/v1';

// 모든 API 호출
const authAPI = `${API_BASE_URL}/auth`;
const cameraAPI = `${API_BASE_URL}/camera`;
const partnerAPI = `${API_BASE_URL}/partner`;
```

---

## 📖 Swagger 문서

### 접속 URL

```
http://localhost:3000/api/docs

새로운 경로로 테스트 가능:
├─ /api/v1/auth/*
├─ /api/v1/camera/*
├─ /api/v1/partner/*
└─ ...
```

---

## 🎉 완료!

### ✅ 변경 완료

- 8개 프록시 컨트롤러 모두 `/api/v1/` 추가
- 빌드 성공 확인
- 문서 업데이트

### 🎯 결과

```
일관된 API 구조:
  /api/v1/{service}/*

버전 관리 준비 완료:
  향후 V2 추가 시 /api/v2/* 사용 가능

하위 호환성:
  V1, V2 병행 운영 가능
```

---

**작성일**: 2025년 10월 9일  
**적용 완료**: 2025년 10월 9일  
**영향**: 모든 비즈니스 API 경로 변경

