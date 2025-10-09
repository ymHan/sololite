# 📚 SoloLite API 구조 가이드

**최종 업데이트**: 2025년 10월 9일  
**현재 버전**: v1 (안정)  
**향후 버전**: v2 (개발 예정)

---

## 🎯 API 버전 정책

### ✅ **현재 사용 중: V1**

```
상태: stable (안정)
버전: 1.0.0
경로 패턴: 버전 prefix 없음 (직접 경로)
```

### 🚧 **V2: 개발 예정**

```
상태: not_started (미시작)
예정일: TBD
경로 패턴: /api/v2/* (예정)
```

---

## 📊 현재 API 구조 (V1) ✅ **통일됨!**

### **API Gateway (포트: 3000)**

#### 1. 인증 관련 (/api/v1/auth)

```
경로: /api/v1/auth/*
태그: auth
프록시: Auth Service (3001)

엔드포인트:
├─ POST   /api/v1/auth/register        # 회원가입
├─ POST   /api/v1/auth/login           # 로그인
├─ POST   /api/v1/auth/logout          # 로그아웃
├─ POST   /api/v1/auth/refresh         # 토큰 갱신
├─ GET    /api/v1/auth/profile         # 프로필 조회
└─ GET    /api/v1/auth/health          # Health Check
```

#### 2. 관리자 (/api/v1/admin)

```
경로: /api/v1/admin/*
태그: admin
프록시: Admin Service (3002)

엔드포인트:
├─ POST   /api/v1/admin/users          # 관리자 생성
├─ GET    /api/v1/admin/users          # 관리자 목록
├─ GET    /api/v1/admin/users/:id      # 관리자 조회
├─ PUT    /api/v1/admin/users/:id      # 관리자 수정
├─ DELETE /api/v1/admin/users/:id      # 관리자 삭제
└─ GET    /api/v1/admin/health         # Health Check
```

#### 3. 파트너 (/api/v1/partner)

```
경로: /api/v1/partner/*
태그: partner
프록시: Partner Service (3004)

엔드포인트:
├─ POST   /api/v1/partner              # 파트너 생성
├─ GET    /api/v1/partner              # 파트너 목록
├─ GET    /api/v1/partner/:id          # 파트너 조회
├─ PUT    /api/v1/partner/:id          # 파트너 수정
├─ DELETE /api/v1/partner/:id          # 파트너 삭제
├─ POST   /api/v1/partner/:id/settings # 설정 생성
├─ GET    /api/v1/partner/:id/settings # 설정 조회
└─ GET    /api/v1/partner/health       # Health Check
```

#### 4. 파일 업로드 (/api/v1/files)

```
경로: /api/v1/files/*
태그: file-upload
프록시: File Upload Service

엔드포인트:
├─ POST   /api/v1/files/upload         # 파일 업로드
├─ GET    /api/v1/files/:id            # 파일 조회
├─ GET    /api/v1/files/:id/download   # 파일 다운로드
├─ PUT    /api/v1/files/:id            # 파일 수정
├─ DELETE /api/v1/files/:id            # 파일 삭제
└─ GET    /api/v1/files                # 파일 목록
```

#### 5. 카메라 (/api/v1/camera)

```
경로: /api/v1/camera/*
태그: camera
프록시: Camera Service (3003)

엔드포인트:
├─ POST   /api/v1/camera/devices           # 카메라 디바이스 등록
├─ GET    /api/v1/camera/devices           # 디바이스 목록
├─ GET    /api/v1/camera/devices/:id       # 디바이스 조회
├─ PUT    /api/v1/camera/devices/:id       # 디바이스 수정
├─ DELETE /api/v1/camera/devices/:id       # 디바이스 삭제
├─ GET    /api/v1/camera/models            # 카메라 모델 목록
├─ POST   /api/v1/camera/stream-profiles   # 스트림 프로필
└─ GET    /api/v1/camera/health            # Health Check
```

#### 6. 미디어 라우터 (/api/v1/media-router)

```
경로: /api/v1/media-router/*
태그: media-router
프록시: Media Router Service (3007)

엔드포인트:
├─ POST   /api/v1/media-router/routes      # 라우트 생성
├─ GET    /api/v1/media-router/routes      # 라우트 목록
├─ GET    /api/v1/media-router/routes/:id  # 라우트 조회
├─ PUT    /api/v1/media-router/routes/:id  # 라우트 수정
├─ DELETE /api/v1/media-router/routes/:id  # 라우트 삭제
├─ POST   /api/v1/media-router/streams     # 스트림 생성
├─ GET    /api/v1/media-router/streams     # 스트림 목록
└─ GET    /api/v1/media-router/health      # Health Check
```

#### 7. WZA 모니터링 (/api/v1/wza-monitor)

```
경로: /api/v1/wza-monitor/*
태그: wza-monitor
프록시: WZA Monitor Service (3005)

엔드포인트:
├─ GET    /api/v1/wza-monitor/servers      # Wowza 서버 목록
├─ GET    /api/v1/wza-monitor/servers/:id  # 서버 상세
├─ GET    /api/v1/wza-monitor/streams      # 스트림 목록
├─ GET    /api/v1/wza-monitor/metrics      # 메트릭 조회
├─ GET    /api/v1/wza-monitor/alerts       # 알림 조회
└─ GET    /api/v1/wza-monitor/health       # Health Check
```

#### 8. BullMQ (/api/v1/bullmq)

```
경로: /api/v1/bullmq/*
태그: bullmq
프록시: BullMQ Service (3006)

엔드포인트:
├─ GET    /api/v1/bullmq/queues            # 큐 목록
├─ POST   /api/v1/bullmq/jobs              # 작업 추가
├─ GET    /api/v1/bullmq/jobs/:id          # 작업 조회
├─ GET    /api/v1/bullmq/channels          # 채널 목록
├─ POST   /api/v1/bullmq/reservations      # 예약 생성
└─ GET    /api/v1/bullmq/health            # Health Check
```

#### 9. 유틸리티 API

```
# Health Check
GET /health                         # Gateway Health
GET /health/services                # 모든 서비스 상태

# Circuit Breaker
GET /circuit-breaker/status         # 전체 상태
GET /circuit-breaker/status/:name   # 특정 서비스
POST /circuit-breaker/reset/:name   # 리셋

# 버전 정보
GET /api/version                    # API 버전 정보
GET /api/version/v1                 # V1 상세 정보

# 문서
GET /api/docs                       # Swagger UI
GET /api/docs/postman               # Postman Collection
GET /api/auth-guide                 # 인증 가이드
```

---

## 🗺️ API 경로 패턴 (통일 완료!) ✅

### ✅ **단일 패턴: `/api/v1/{service}/*`**

#### 비즈니스 API (8개) - 모두 `/api/v1/` 사용
```
✅ /api/v1/auth/*
✅ /api/v1/admin/*
✅ /api/v1/partner/*
✅ /api/v1/files/*
✅ /api/v1/camera/*
✅ /api/v1/media-router/*
✅ /api/v1/wza-monitor/*
✅ /api/v1/bullmq/*
```

#### 유틸리티 API (버전 없음) - 시스템 관리용
```
✅ /health               (헬스 체크)
✅ /circuit-breaker/*    (Circuit Breaker 모니터링)
✅ /api/version          (버전 정보)
✅ /api/docs             (Swagger)
✅ /api/auth-guide       (인증 가이드)
```

### 🎯 **일관성 확보!**

모든 비즈니스 API가 `/api/v1/` prefix 사용 → 버전 관리 준비 완료!

---

## 🔧 API 구조 정리 제안

### 옵션 1: 모든 API에 버전 추가 (추천)

```
현재:
  /api/auth/*      → /api/v1/auth/*
  /camera/*        → /api/v1/camera/*
  /bullmq/*        → /api/v1/bullmq/*

장점:
  ✅ 명확한 버전 관리
  ✅ v2 추가 시 쉬움
  ✅ 하위 호환성 유지

단점:
  ⚠️ 기존 클라이언트 수정 필요
```

### 옵션 2: 현재 구조 유지 + 문서화 (간단)

```
현재 구조 그대로 유지
→ v1으로 간주
→ 문서로만 명시

장점:
  ✅ 수정 없음
  ✅ 기존 클라이언트 영향 없음

단점:
  ⚠️ 일관성 부족
  ⚠️ v2 추가 시 혼란
```

### 옵션 3: `/api/` prefix 통일 (절충안) ⭐

```
현재:
  /api/auth/*       ✅ 유지
  /camera/*         → /api/camera/*
  /bullmq/*         → /api/bullmq/*
  /media-router/*   → /api/media-router/*

장점:
  ✅ 일관성 확보
  ✅ 버전 관리 유연성
  ✅ 수정 최소화

단점:
  ⚠️ 일부 경로 변경 필요
```

---

## 📝 정리된 API 맵 (V1 통일)

### **완벽하게 정리된 API 구조** ✅

```
API Gateway (http://localhost:3000)
│
├─ 📁 비즈니스 API (v1)
│  │
│  ├─ 인증/사용자
│  │  └─ /api/v1/auth/*                  (Auth Service)
│  │
│  ├─ 관리
│  │  ├─ /api/v1/admin/*                 (Admin Service)
│  │  └─ /api/v1/partner/*               (Partner Service)
│  │
│  ├─ 카메라/스트리밍
│  │  ├─ /api/v1/camera/*                (Camera Service)
│  │  ├─ /api/v1/media-router/*          (Media Router Service)
│  │  └─ /api/v1/wza-monitor/*           (WZA Monitor Service)
│  │
│  ├─ 백그라운드 작업
│  │  └─ /api/v1/bullmq/*                (BullMQ Service)
│  │
│  └─ 파일
│     └─ /api/v1/files/*                 (File Upload Service)
│
└─ 📁 시스템 API (버전 없음)
   ├─ /health                            (헬스 체크)
   ├─ /circuit-breaker/*                 (Circuit Breaker 모니터링)
   ├─ /api/version                       (버전 정보)
   ├─ /api/docs                          (Swagger)
   └─ /api/auth-guide                    (인증 가이드)
```

---

## 🎯 제거된 V2 관련 코드

### 주석 처리됨

1. **libs/shared/constants/api-versions.ts**
   - `API_VERSIONS.V2` → 주석 처리
   - `API_VERSION_INFO.v2` → 주석 처리
   - `API_ENDPOINTS.v2` → 주석 처리
   - `API_COMPATIBILITY.v2` → 주석 처리
   - `API_LIMITS.v2` → 주석 처리
   - `API_SECURITY.v2` → 주석 처리

2. **apps/api-gateway/src/controllers/version.controller.ts**
   - `GET /api/version/v2` 엔드포인트 → 주석 처리
   - `getV2Info()` 메서드 → 주석 처리

---

## 📖 사용 가이드

### API 호출 예시 (V1 통일)

```bash
# Auth API
curl http://localhost:3000/api/v1/auth/health

# Camera API (버전 추가됨!)
curl http://localhost:3000/api/v1/camera/health

# Partner API
curl http://localhost:3000/api/v1/partner/health

# BullMQ API
curl http://localhost:3000/api/v1/bullmq/health

# Media Router API
curl http://localhost:3000/api/v1/media-router/health

# WZA Monitor API
curl http://localhost:3000/api/v1/wza-monitor/health

# File Upload API
curl http://localhost:3000/api/v1/files

# 시스템 API (버전 없음)
curl http://localhost:3000/health
curl http://localhost:3000/circuit-breaker/status
curl http://localhost:3000/api/version
```

### Swagger 문서

```
URL: http://localhost:3000/api/docs

태그별 API:
├─ auth            (인증)
├─ admin           (관리자)
├─ partner         (파트너)
├─ camera          (카메라)
├─ media-router    (미디어 라우터)
├─ wza-monitor     (WZA 모니터링)
├─ bullmq          (백그라운드 작업)
├─ file-upload     (파일 업로드)
├─ circuit-breaker (Circuit Breaker)
├─ health          (헬스 체크)
└─ version         (버전 정보)
```

---

## 🔄 향후 V2 개발 계획 (예정)

### V2에서 추가될 기능 (계획)

```
1. GraphQL 지원
   └─ /api/v2/graphql

2. WebSocket (실시간)
   └─ /api/v2/ws

3. OAuth 2.0
   └─ /api/v2/oauth

4. 향상된 Rate Limiting
   └─ 요청 2000/hour (v1: 1000/hour)

5. AI 기반 분석
   └─ /api/v2/analytics
```

### 마이그레이션 전략 (미래)

```
Phase 1: V1 + V2 병행 운영 (6개월)
├─ V1: 기존 경로 유지
├─ V2: /api/v2/* 추가
└─ 클라이언트 점진적 마이그레이션

Phase 2: V1 Deprecated (3개월)
├─ V1: 보안 업데이트만
├─ V2: 메인 버전
└─ V1 Sunset 공지

Phase 3: V1 Sunset
└─ V2만 운영
```

---

## 📊 API 통계

### 현재 구현 현황

```
총 엔드포인트: ~150개
서비스: 9개
버전: v1 (stable)

서비스별 엔드포인트:
├─ Camera Service: ~40개 (최다)
├─ WZA Monitor: ~30개
├─ Media Router: ~25개
├─ Auth Service: ~15개
├─ Partner Service: ~15개
├─ Admin Service: ~10개
├─ BullMQ Service: ~10개
├─ File Upload: ~5개
└─ Utility: ~10개
```

---

## 🎯 권장 사항

### 현재 (V1만 사용)

**그대로 유지하세요!** ✅

```
이유:
1. V1이 안정적으로 작동 중
2. V2는 개발 시작 전
3. 클라이언트 영향 없음
4. 일관성은 문서로 해결
```

### 6개월 후 (V2 개발 시작 시)

**새로운 경로 추가**:
```typescript
// v2 컨트롤러 생성
@Controller('api/v2/auth')
export class AuthV2Controller {
  // GraphQL, WebSocket 등 새 기능
}

// v1은 그대로 유지
@Controller('api/auth')
export class AuthProxyController {
  // 기존 기능 유지
}
```

---

## 📚 관련 파일

### API 버전 관리

```
libs/shared/constants/
└─ api-versions.ts          # V2 주석 처리됨

apps/api-gateway/src/controllers/
└─ version.controller.ts    # V2 엔드포인트 주석 처리됨
```

### 프록시 컨트롤러 (V1)

```
apps/api-gateway/src/controllers/
├─ auth-proxy.controller.ts       (/api/auth)
├─ admin-proxy.controller.ts      (/api/admin)
├─ partner-proxy.controller.ts    (/api/partner)
├─ file-upload-proxy.controller.ts (/api/files)
├─ camera-proxy.controller.ts     (/camera)
├─ media-router-proxy.controller.ts (/media-router)
├─ wza-monitor-proxy.controller.ts (/wza-monitor)
└─ bullmq-proxy.controller.ts     (/bullmq)
```

---

## 🎉 정리 완료

### ✅ **V2 관련 코드 주석 처리**

- `api-versions.ts`: V2 정의 모두 주석
- `version.controller.ts`: V2 엔드포인트 주석

### ✅ **현재 API 구조 문서화**

- V1만 사용 중
- 150개 엔드포인트
- 9개 서비스

### ✅ **일관성 개선 방향 제시**

- 3가지 옵션 제안
- 현재는 그대로 유지 권장

---

**작성일**: 2025년 10월 9일  
**API 버전**: v1 (stable)  
**다음 버전**: v2 (TBD)

