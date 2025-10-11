# 🏢 SoloLite API 파트너 이용 가이드

## 목차

- [개요](#개요)
- [전체 플로우](#전체-플로우)
- [1단계: 파트너 등록 신청](#1단계-파트너-등록-신청)
- [2단계: 관리자 승인](#2단계-관리자-승인)
- [3단계: API Key 발급 및 수령](#3단계-api-key-발급-및-수령)
- [4단계: API 문서 확인](#4단계-api-문서-확인)
- [5단계: API 인증 및 호출](#5단계-api-인증-및-호출)
- [6단계: 실제 서비스 이용 예시](#6단계-실제-서비스-이용-예시)
- [7단계: Rate Limiting 및 Quota 관리](#7단계-rate-limiting-및-quota-관리)
- [8단계: Webhook 및 이벤트 수신](#8단계-webhook-및-이벤트-수신)
- [9단계: 감사 로그 및 모니터링](#9단계-감사-로그-및-모니터링)
- [10단계: 문제 해결 및 지원](#10단계-문제-해결-및-지원)
- [파트너 대시보드](#파트너-대시보드)
- [요약](#요약)

---

## 개요

이 문서는 외부 파트너 및 개발자가 **실제 프로덕션 환경**에서 SoloLite API를 이용하는 전체 절차를 설명합니다.

**대상 독자:**

- 외부 파트너 개발자
- API 통합을 담당하는 기술팀
- 서비스 연동을 계획하는 사업팀

**프로덕션 환경:**

- Base URL: `https://api.aisportstv.co.kr`
- API 문서: `https://api.aisportstv.co.kr/api/v1/reference`
- 파트너 포털: <https://partner.aisportstv.co.kr>

---

## 전체 플로우

```text
외부 파트너/개발자
    ↓
1. 파트너 등록 신청
    ↓
2. 관리자 승인
    ↓
3. API Key 발급
    ↓
4. API 문서 확인
    ↓
5. API 호출 (인증 포함)
    ↓
6. 서비스 이용
```

---

## 1단계: 파트너 등록 신청

### A. 웹 포털에서 신청

**URL:** `https://api.aisportstv.co.kr/partner/register`

**필수 정보:**

- 회사명
- 담당자 이름
- 이메일
- 전화번호
- 사용 목적

**예시:**

```text
회사명: ABC Corporation
담당자: 홍길동
이메일: partner@abc.com
전화번호: 02-1234-5678
용도: 카메라 스트리밍 연동
```

### B. API로 직접 신청

**Endpoint:** `POST /api/v1/partner`

**요청:**

```bash
curl -X POST https://api.aisportstv.co.kr/api/v1/partner \
  -H "Content-Type: application/json" \
  -d '{
    "name": "ABC Corporation",
    "description": "카메라 스트리밍 서비스 연동",
    "type": 1,
    "contact_email": "partner@abc.com",
    "contact_phone": "02-1234-5678",
    "website": "https://abc.com",
    "created_by": "partner-portal"
  }'
```

**응답:**

```json
{
  "success": true,
  "message": "Partner registration submitted. Awaiting approval.",
  "partner": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "ABC Corporation",
    "status": "PENDING",
    "created_at": "2025-10-11T00:30:00Z"
  }
}
```

---

## 2단계: 관리자 승인

### Admin Dashboard 프로세스

1. 관리자가 로그인
2. 파트너 관리 메뉴 접근
3. 대기 중인 파트너 확인
4. 검토 후 승인/거부

**승인 시 자동 처리:**

- 파트너 상태: `PENDING` → `ACTIVE`
- API Key 자동 생성
- 승인 이메일 자동 발송

### API로 승인 (관리자 권한 필요)

**Endpoint:** `PUT /api/v1/partner/{partnerId}`

**요청:**

```bash
curl -X PUT https://api.aisportstv.co.kr/api/v1/partner/550e8400-e29b-41d4-a716-446655440000 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
  -d '{
    "status": 1
  }'
```

---

## 3단계: API Key 발급 및 수령

### A. 자동 발급 (승인 시)

**이메일 전송 예시:**

```text
━━━━━━━━━━━━━━━━━━━━━━━━━━━
환영합니다! ABC Corporation님

파트너 승인이 완료되었습니다.

API Key: sk_abc123def456...
Partner ID: 550e8400-e29b-41d4-a716-446655440000

API 문서: https://api.aisportstv.co.kr/api/v1/reference
파트너 포털: https://partner.aisportstv.co.kr

문의사항: support@aisportstv.co.kr
━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### B. 파트너 포털에서 확인

**URL:** `https://partner.aisportstv.co.kr/dashboard`

```text
Your API Keys:
┌─────────────────────────────────────────┐
│ API Key: sk_abc123def456...             │
│ Created: 2025-10-11                     │
│ Status: Active                          │
│ [Show] [Regenerate] [Revoke]           │
└─────────────────────────────────────────┘
```

### C. API Key 보안 주의사항

⚠️ **중요:**

- API Key는 절대 공개 저장소에 커밋하지 마세요
- 환경 변수로 관리하세요
- 정기적으로 재발급하세요
- 유출 의심 시 즉시 폐기하세요

---

## 4단계: API 문서 확인

### Scalar API Reference 접근

**URL:** `https://api.aisportstv.co.kr/api/v1/reference`

**인증 (설정된 경우):**

- Username: `partner`
- Password: `[관리자가 제공]`

### 주요 API 카테고리

#### 1. Partner Management

- `GET /api/v1/partner/:id` - 파트너 정보 조회
- `GET /api/v1/partner/:id/usage` - 사용량 조회
- `GET /api/v1/partner/:id/permissions` - 권한 조회

#### 2. Authentication

- `POST /api/v1/auth/login` - JWT 토큰 발급
- `POST /api/v1/auth/refresh` - 토큰 갱신

#### 3. Camera Services

- `GET /api/v1/camera` - 카메라 목록
- `POST /api/v1/camera/stream` - 스트리밍 시작

#### 4. File Upload

- `POST /api/v1/files/upload` - 파일 업로드
- `GET /api/v1/files/:id` - 파일 조회

#### 5. Health Check

- `GET /api/v1/health` - 서비스 상태 확인

---

## 5단계: API 인증 및 호출

### A. API Key 인증 방식 (간단)

**헤더에 API Key 포함:**

```bash
curl -X GET https://api.aisportstv.co.kr/api/v1/partner/550e8400-e29b-41d4-a716-446655440000 \
  -H "X-API-Key: sk_abc123def456..."
```

**장점:**

- ✅ 구현이 간단
- ✅ 빠른 프로토타입

**단점:**

- ❌ 보안성이 낮음
- ❌ 세밀한 권한 제어 어려움

### B. JWT 토큰 방식 (권장)

#### 1) 로그인하여 JWT 획득

**Endpoint:** `POST /api/v1/auth/login`

**요청:**

```bash
curl -X POST https://api.aisportstv.co.kr/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "partner@abc.com",
    "password": "your-password",
    "apiKey": "sk_abc123def456..."
  }'
```

**응답:**

```json
{
  "success": true,
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 3600,
  "tokenType": "Bearer"
}
```

#### 2) JWT로 API 호출

**Authorization 헤더에 토큰 포함:**

```bash
curl -X GET https://api.aisportstv.co.kr/api/v1/partner/550e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

#### 3) 토큰 갱신

**Access Token 만료 시:**

```bash
curl -X POST https://api.aisportstv.co.kr/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }'
```

**장점:**

- ✅ 높은 보안성
- ✅ 세밀한 권한 제어
- ✅ 토큰 만료 시간 관리

---

## 6단계: 실제 서비스 이용 예시

### 시나리오: 카메라 스트리밍 서비스 연동

#### Step 1: 파트너 권한 확인

**Endpoint:** `GET /api/v1/partner/{partnerId}/permissions`

```bash
curl -X GET https://api.aisportstv.co.kr/api/v1/partner/550e8400-e29b-41d4-a716-446655440000/permissions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**응답:**

```json
{
  "success": true,
  "permissions": [
    { "resource": "camera", "action": "read" },
    { "resource": "camera", "action": "stream" },
    { "resource": "file", "action": "upload" }
  ]
}
```

#### Step 2: 카메라 목록 조회

**Endpoint:** `GET /api/v1/camera`

```bash
curl -X GET "https://api.aisportstv.co.kr/api/v1/camera?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**응답:**

```json
{
  "success": true,
  "cameras": [
    {
      "id": "camera-001",
      "name": "로비 카메라",
      "status": "online",
      "location": "1층 로비"
    }
  ],
  "total": 50,
  "page": 1,
  "limit": 10
}
```

#### Step 3: 스트리밍 시작

**Endpoint:** `POST /api/v1/camera/stream`

```bash
curl -X POST https://api.aisportstv.co.kr/api/v1/camera/stream \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "cameraId": "camera-001",
    "quality": "HD",
    "protocol": "RTSP"
  }'
```

**응답:**

```json
{
  "success": true,
  "stream": {
    "url": "rtsp://stream.aisportstv.co.kr/camera-001",
    "quality": "HD",
    "protocol": "RTSP",
    "sessionId": "session-12345",
    "expiresAt": "2025-10-11T02:00:00Z"
  }
}
```

#### Step 4: 사용량 모니터링

**Endpoint:** `GET /api/v1/partner/{partnerId}/usage`

```bash
curl -X GET "https://api.aisportstv.co.kr/api/v1/partner/550e8400-e29b-41d4-a716-446655440000/usage?period=daily" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**응답:**

```json
{
  "success": true,
  "usage": {
    "partner_id": "550e8400-e29b-41d4-a716-446655440000",
    "period": "daily",
    "api_calls": 1523,
    "bandwidth_used": "15.3 GB",
    "streaming_hours": 42.5,
    "quota_remaining": {
      "api_calls": 8477,
      "bandwidth": "84.7 GB"
    }
  }
}
```

---

## 7단계: Rate Limiting 및 Quota 관리

### 파트너별 제한 정책

```json
{
  "partner_id": "550e8400-e29b-41d4-a716-446655440000",
  "rate_limits": {
    "requests_per_minute": 60,
    "requests_per_hour": 1000,
    "requests_per_day": 10000,
    "streaming_concurrent": 5,
    "bandwidth_per_month": "100 GB"
  }
}
```

### Rate Limit 헤더

모든 API 응답에 포함:

```http
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 847
X-RateLimit-Reset: 1728604800
```

### 제한 초과 시 응답

**HTTP 429 Too Many Requests:**

```json
{
  "success": false,
  "error": "Rate limit exceeded",
  "errorCode": "RATE_LIMIT_EXCEEDED",
  "retryAfter": "15 minutes",
  "quota": {
    "limit": 1000,
    "remaining": 0,
    "reset": "2025-10-11T01:00:00Z"
  }
}
```

### Quota 초과 방지 전략

1. **요청 캐싱**: 불필요한 중복 요청 방지
2. **배치 처리**: 여러 요청을 하나로 통합
3. **모니터링**: 실시간 사용량 추적
4. **알람 설정**: 80% 도달 시 알림

---

## 8단계: Webhook 및 이벤트 수신

### Webhook 설정

**Endpoint:** `POST /api/v1/partner/{partnerId}/webhooks`

```bash
curl -X POST https://api.aisportstv.co.kr/api/v1/partner/550e8400-e29b-41d4-a716-446655440000/webhooks \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://partner.abc.com/webhooks/sololite",
    "events": [
      "camera.stream.started",
      "camera.stream.ended",
      "quota.warning",
      "quota.exceeded"
    ],
    "secret": "your-webhook-secret"
  }'
```

### 지원하는 이벤트

| 이벤트                  | 설명              |
| ----------------------- | ----------------- |
| `camera.stream.started` | 스트리밍 시작     |
| `camera.stream.ended`   | 스트리밍 종료     |
| `quota.warning`         | Quota 80% 도달    |
| `quota.exceeded`        | Quota 초과        |
| `api_key.expires_soon`  | API Key 만료 임박 |

### Webhook 페이로드 예시

**이벤트:** `camera.stream.started`

```json
POST https://partner.abc.com/webhooks/sololite

{
  "event": "camera.stream.started",
  "timestamp": "2025-10-11T00:45:00Z",
  "partner_id": "550e8400-e29b-41d4-a716-446655440000",
  "data": {
    "camera_id": "camera-001",
    "stream_url": "rtsp://stream.aisportstv.co.kr/camera-001",
    "quality": "HD",
    "session_id": "session-12345"
  }
}
```

### Webhook 검증

**Signature 헤더:**

```http
X-Webhook-Signature: sha256=abc123def456...
```

**검증 코드 (Node.js):**

```javascript
const crypto = require('crypto');

function verifyWebhook(payload, signature, secret) {
  const hash = crypto.createHmac('sha256', secret).update(JSON.stringify(payload)).digest('hex');

  return `sha256=${hash}` === signature;
}
```

---

## 9단계: 감사 로그 및 모니터링

### 접근 로그 확인

**Endpoint:** `GET /api/v1/partner/{partnerId}/audit-logs`

```bash
curl -X GET "https://api.aisportstv.co.kr/api/v1/partner/550e8400-e29b-41d4-a716-446655440000/audit-logs?page=1&limit=50" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**응답:**

```json
{
  "success": true,
  "logs": [
    {
      "id": "log-12345",
      "timestamp": "2025-10-11T00:45:23Z",
      "action": "API_CALL",
      "endpoint": "/api/v1/camera/stream",
      "method": "POST",
      "status": 200,
      "ip_address": "203.241.xxx.xxx",
      "user_agent": "MyApp/1.0",
      "response_time": "142ms",
      "request_id": "req-1760141017015"
    }
  ],
  "total": 1523,
  "page": 1,
  "limit": 50
}
```

### 모니터링 대시보드

파트너 포털에서 실시간 모니터링:

- **API 호출 통계**: 성공/실패율, 응답 시간
- **대역폭 사용량**: 일별/월별 트렌드
- **에러 분석**: 에러 코드별 통계
- **성능 지표**: P50, P95, P99 응답 시간

---

## 10단계: 문제 해결 및 지원

### A. 일반적인 에러 처리

#### 1. 인증 실패 (401)

```json
{
  "success": false,
  "error": "Invalid API key",
  "errorCode": "UNAUTHORIZED",
  "requestId": "req-1760141017015",
  "timestamp": "2025-10-11T00:50:00Z"
}
```

**해결 방법:**

- API Key 확인
- JWT 토큰 만료 확인
- 권한 확인

#### 2. Rate Limit 초과 (429)

```json
{
  "success": false,
  "error": "Too many requests",
  "errorCode": "RATE_LIMIT_EXCEEDED",
  "retryAfter": "900",
  "requestId": "req-1760141017016"
}
```

**해결 방법:**

- Retry-After 헤더 확인
- 요청 빈도 조절
- 캐싱 구현

#### 3. 서버 오류 (500)

```json
{
  "success": false,
  "error": "Internal server error",
  "errorCode": "INTERNAL_SERVER_ERROR",
  "requestId": "req-1760141017017",
  "support": "support@aisportstv.co.kr"
}
```

**해결 방법:**

- Request ID 기록
- 지원팀에 문의
- 일시적 오류일 경우 재시도

### B. 지원 티켓 생성

**Endpoint:** `POST /api/v1/support/tickets`

```bash
curl -X POST https://api.aisportstv.co.kr/api/v1/support/tickets \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subject": "API 호출 타임아웃 오류",
    "description": "카메라 스트리밍 시작 시 타임아웃이 지속적으로 발생합니다.",
    "priority": "high",
    "request_id": "req-1760141017015",
    "category": "technical"
  }'
```

### C. 지원 채널

- **이메일**: <support@aisportstv.co.kr>
- **파트너 포털**: <https://partner.aisportstv.co.kr/support>
- **긴급 연락처**: +82-2-xxxx-xxxx (평일 09:00-18:00)
- **상태 페이지**: <https://status.aisportstv.co.kr>

---

## 파트너 대시보드

### 대시보드 URL

`https://partner.aisportstv.co.kr/dashboard`

### 주요 기능

```text
┌─────────────────────────────────────────────────┐
│ ABC Corporation Dashboard                       │
├─────────────────────────────────────────────────┤
│ API Key: sk_abc123...         [Regenerate]     │
│ Status: Active                                  │
│ Partner ID: 550e8400-e29b-41d4-a716-446655440000│
│                                                 │
│ 📊 Today's Usage:                              │
│   ├─ API Calls: 1,523 / 10,000                │
│   ├─ Bandwidth: 15.3 GB / 100 GB              │
│   └─ Active Streams: 2 / 5                    │
│                                                 │
│ 📈 This Month:                                 │
│   ├─ Total Calls: 45,670                      │
│   ├─ Total Bandwidth: 342 GB                  │
│   ├─ Error Rate: 0.3%                         │
│   └─ Uptime: 99.9%                            │
│                                                 │
│ 🔗 Quick Links:                                │
│   ├─ 📚 API Documentation                     │
│   ├─ 📊 Usage Reports                         │
│   ├─ 🎫 Support Tickets                       │
│   ├─ 💳 Billing                               │
│   └─ ⚙️ Settings                              │
│                                                 │
│ 📢 Recent Alerts:                              │
│   ⚠️ Quota at 85% - Upgrade recommended       │
└─────────────────────────────────────────────────┘
```

### 제공 정보

1. **실시간 모니터링**
   - API 호출 현황
   - 대역폭 사용량
   - 활성 스트림 수

2. **통계 및 리포트**
   - 일별/주별/월별 트렌드
   - 에러 분석
   - 성능 지표

3. **관리 기능**
   - API Key 재발급
   - Webhook 설정
   - 알림 설정

4. **청구 정보**
   - 사용량 기반 과금
   - 청구서 확인
   - 플랜 업그레이드

---

## 요약

### ✅ 실제 프로덕션 이용 절차

| 단계            | 내용                     | 소요 시간   |
| --------------- | ------------------------ | ----------- |
| 1. **등록**     | 파트너 신청 제출         | 5분         |
| 2. **승인**     | 관리자 검토 및 승인      | 1-3 영업일  |
| 3. **발급**     | API Key 수령             | 즉시        |
| 4. **학습**     | API 문서 확인            | 1-2시간     |
| 5. **인증**     | JWT 또는 API Key로 인증  | 10분        |
| 6. **호출**     | 실제 API 사용 시작       | 즉시        |
| 7. **모니터링** | 사용량 추적              | 지속적      |
| 8. **관리**     | Quota 및 Rate Limit 준수 | 지속적      |
| 9. **지원**     | 문제 발생 시 지원 요청   | 필요시      |
| 10. **갱신**    | 정기적인 API Key 갱신    | 분기별 권장 |

### 🎯 핵심 포인트

- ✅ API Key는 안전하게 보관
- ✅ JWT 토큰 방식 사용 권장
- ✅ Rate Limit 준수
- ✅ 에러 처리 구현
- ✅ 정기적인 모니터링
- ✅ 문서 참조 및 최신 정보 확인

### 📞 연락처

- **기술 지원**: <support@aisportstv.co.kr>
- **영업 문의**: <sales@aisportstv.co.kr>
- **파트너십**: <partners@aisportstv.co.kr>

---

## 부록

### A. SDK 및 라이브러리

**공식 SDK:**

- Node.js SDK: `npm install @sololite/api-sdk`
- Python SDK: `pip install sololite-api`
- Java SDK: Maven Central

**커뮤니티 라이브러리:**

- PHP SDK (GitHub)
- Ruby SDK (RubyGems)
- Go SDK (GitHub)

### B. 샘플 코드

**Node.js 예시:**

```javascript
const SololiteAPI = require('@sololite/api-sdk');

const client = new SololiteAPI({
  apiKey: 'sk_abc123...',
  baseURL: 'https://api.aisportstv.co.kr',
});

// 파트너 정보 조회
const partner = await client.partners.get('550e8400-e29b-41d4-a716-446655440000');

// 카메라 스트리밍 시작
const stream = await client.cameras.startStream({
  cameraId: 'camera-001',
  quality: 'HD',
});
```

### C. 버전 관리

**API 버전:**

- 현재 버전: v1
- 지원 정책: 최소 6개월 사전 공지 후 deprecated

**변경 사항 확인:**

- Changelog: <https://api.aisportstv.co.kr/changelog>
- 이메일 알림: 주요 변경사항 사전 통보

### D. SLA (Service Level Agreement)

**가용성:**

- 99.9% uptime 보장
- 계획된 유지보수: 매주 일요일 02:00-04:00

**성능:**

- 평균 응답 시간: < 200ms
- P95 응답 시간: < 500ms

**지원:**

- 응답 시간: 영업일 기준 24시간 이내
- 긴급 이슈: 2시간 이내

---

_마지막 업데이트: 2025-10-11_  
_버전: 1.0.0_
