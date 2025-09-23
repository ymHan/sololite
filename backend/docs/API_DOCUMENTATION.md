# SoloLite API 문서

이 문서는 SoloLite 백엔드 시스템의 모든 API 엔드포인트와 사용법을 설명합니다.

## 🌐 API 개요

### 기본 정보
- **Base URL**: `https://api.aisportstv.co.kr` (프로덕션)
- **로컬 개발**: `http://localhost:3000`
- **API 버전**: v1
- **인증 방식**: JWT Token, API Key

### 서비스별 엔드포인트
- **API Gateway**: `:3000` - 모든 요청의 진입점
- **Auth Service**: `:3001` - 인증 및 사용자 관리
- **Admin Service**: `:3002` - 관리자 기능
- **Camera Service**: `:3003` - 카메라 및 스트리밍
- **Partner Service**: `:3004` - 파트너 관리
- **WZA Monitor**: `:3005` - 모니터링 및 알림
- **BullMQ Service**: `:3006` - 백그라운드 작업

## 🔐 인증 시스템

### JWT 토큰 인증

#### 로그인
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**응답**:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "user",
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

#### 토큰 갱신
```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### 토큰 검증
```http
GET /api/auth/verify
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### API 키 인증

#### API 키 생성
```bash
# 스크립트를 통한 생성
./scripts/create-api-key.sh

# 또는 API를 통한 생성
POST /api/auth/api-keys
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "name": "My API Key",
  "scopes": ["read", "write"],
  "ownerType": "user",
  "expiresAt": "2024-12-31T23:59:59Z"
}
```

#### API 키 사용
```http
GET /api/protected-endpoint
X-API-Key: sk_live_1234567890abcdef...
```

#### API 키 관리
```http
# API 키 목록 조회
GET /api/auth/api-keys
Authorization: Bearer <jwt-token>

# API 키 상세 조회
GET /api/auth/api-keys/{keyId}
Authorization: Bearer <jwt-token>

# API 키 수정
PUT /api/auth/api-keys/{keyId}
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "name": "Updated API Key Name",
  "scopes": ["read"]
}

# API 키 삭제
DELETE /api/auth/api-keys/{keyId}
Authorization: Bearer <jwt-token>
```

## 👤 사용자 관리 API

### 사용자 등록
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "newuser@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe"
}
```

### 사용자 프로필
```http
# 프로필 조회
GET /api/auth/profile
Authorization: Bearer <jwt-token>

# 프로필 수정
PUT /api/auth/profile
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "firstName": "Jane",
  "lastName": "Smith",
  "phone": "+1234567890"
}

# 비밀번호 변경
PUT /api/auth/change-password
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "currentPassword": "oldpassword",
  "newPassword": "newpassword123"
}
```

### 사용자 관리 (관리자)
```http
# 사용자 목록 조회
GET /api/admin/users?page=1&limit=10&search=john
Authorization: Bearer <admin-jwt-token>

# 사용자 상세 조회
GET /api/admin/users/{userId}
Authorization: Bearer <admin-jwt-token>

# 사용자 상태 변경
PUT /api/admin/users/{userId}/status
Authorization: Bearer <admin-jwt-token>
Content-Type: application/json

{
  "status": "active" | "inactive" | "suspended"
}

# 사용자 역할 변경
PUT /api/admin/users/{userId}/role
Authorization: Bearer <admin-jwt-token>
Content-Type: application/json

{
  "role": "admin" | "user" | "partner"
}
```

## 📹 카메라 및 스트리밍 API

### 카메라 관리
```http
# 카메라 목록 조회
GET /api/cameras
Authorization: Bearer <jwt-token>

# 카메라 등록
POST /api/cameras
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "name": "Main Camera",
  "location": "Stadium A",
  "ipAddress": "192.168.1.100",
  "port": 554,
  "username": "admin",
  "password": "password",
  "streamUrl": "rtsp://192.168.1.100:554/stream"
}

# 카메라 상세 조회
GET /api/cameras/{cameraId}
Authorization: Bearer <jwt-token>

# 카메라 수정
PUT /api/cameras/{cameraId}
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "name": "Updated Camera Name",
  "location": "Stadium B"
}

# 카메라 삭제
DELETE /api/cameras/{cameraId}
Authorization: Bearer <jwt-token>
```

### 스트리밍 관리
```http
# 스트림 시작
POST /api/cameras/{cameraId}/stream/start
Authorization: Bearer <jwt-token>

# 스트림 중지
POST /api/cameras/{cameraId}/stream/stop
Authorization: Bearer <jwt-token>

# 스트림 상태 조회
GET /api/cameras/{cameraId}/stream/status
Authorization: Bearer <jwt-token>

# 스트림 설정
PUT /api/cameras/{cameraId}/stream/settings
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "resolution": "1920x1080",
  "bitrate": 2000,
  "fps": 30,
  "quality": "high"
}
```

### 녹화 관리
```http
# 녹화 시작
POST /api/cameras/{cameraId}/recording/start
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "duration": 3600,
  "quality": "high"
}

# 녹화 중지
POST /api/cameras/{cameraId}/recording/stop
Authorization: Bearer <jwt-token>

# 녹화 파일 목록
GET /api/recordings?cameraId={cameraId}&date={date}
Authorization: Bearer <jwt-token>

# 녹화 파일 다운로드
GET /api/recordings/{recordingId}/download
Authorization: Bearer <jwt-token>
```

## 🤝 파트너 관리 API

### 파트너 등록
```http
POST /api/partners/register
Content-Type: application/json

{
  "companyName": "ABC Sports",
  "contactEmail": "contact@abcsports.com",
  "contactPhone": "+1234567890",
  "businessType": "sports_media",
  "description": "Sports media company"
}
```

### 파트너 관리
```http
# 파트너 목록 조회
GET /api/partners?status=active&page=1&limit=10
Authorization: Bearer <jwt-token>

# 파트너 상세 조회
GET /api/partners/{partnerId}
Authorization: Bearer <jwt-token>

# 파트너 승인
PUT /api/partners/{partnerId}/approve
Authorization: Bearer <admin-jwt-token>
Content-Type: application/json

{
  "commissionRate": 0.15,
  "contractStartDate": "2024-01-01",
  "contractEndDate": "2024-12-31"
}

# 파트너 상태 변경
PUT /api/partners/{partnerId}/status
Authorization: Bearer <admin-jwt-token>
Content-Type: application/json

{
  "status": "active" | "inactive" | "suspended"
}
```

### 수익 관리
```http
# 수익 통계 조회
GET /api/partners/{partnerId}/revenue?period=monthly&year=2024&month=1
Authorization: Bearer <jwt-token>

# 수익 상세 내역
GET /api/partners/{partnerId}/revenue/details?startDate=2024-01-01&endDate=2024-01-31
Authorization: Bearer <jwt-token>

# 수익 정산 요청
POST /api/partners/{partnerId}/revenue/settlement
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "period": "2024-01",
  "amount": 1500.00
}
```

## 📊 모니터링 API

### 시스템 상태
```http
# 헬스 체크
GET /api/health

# 서비스 상태
GET /api/monitor/services

# 시스템 메트릭
GET /api/monitor/metrics?period=1h
Authorization: Bearer <jwt-token>
```

### 알림 관리
```http
# 알림 설정 조회
GET /api/monitor/alerts
Authorization: Bearer <jwt-token>

# 알림 설정 생성
POST /api/monitor/alerts
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "name": "High CPU Usage",
  "condition": "cpu_usage > 80",
  "notificationChannels": ["email", "sms"],
  "recipients": ["admin@example.com"]
}

# 알림 이벤트 조회
GET /api/monitor/alerts/events?severity=critical&limit=10
Authorization: Bearer <jwt-token>
```

### 성능 분석
```http
# API 성능 통계
GET /api/monitor/performance?service=auth&period=24h
Authorization: Bearer <jwt-token>

# 사용자 활동 통계
GET /api/monitor/analytics/users?period=weekly
Authorization: Bearer <jwt-token>

# 수익 분석
GET /api/monitor/analytics/revenue?period=monthly&year=2024
Authorization: Bearer <jwt-token>
```

## 🔄 백그라운드 작업 API

### 작업 관리
```http
# 작업 목록 조회
GET /api/jobs?status=pending&limit=10
Authorization: Bearer <jwt-token>

# 작업 상세 조회
GET /api/jobs/{jobId}
Authorization: Bearer <jwt-token>

# 작업 취소
DELETE /api/jobs/{jobId}
Authorization: Bearer <jwt-token>

# 작업 재시도
POST /api/jobs/{jobId}/retry
Authorization: Bearer <jwt-token>
```

### 스케줄 관리
```http
# 스케줄된 작업 목록
GET /api/jobs/schedules
Authorization: Bearer <jwt-token>

# 새 스케줄 생성
POST /api/jobs/schedules
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "name": "Daily Report",
  "cron": "0 9 * * *",
  "jobType": "generate_report",
  "data": {
    "reportType": "daily_summary"
  }
}

# 스케줄 수정
PUT /api/jobs/schedules/{scheduleId}
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "cron": "0 8 * * *",
  "enabled": true
}
```

## 📋 공통 응답 형식

### 성공 응답
```json
{
  "success": true,
  "data": {
    // 실제 데이터
  },
  "message": "Operation completed successfully",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### 에러 응답
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [
      {
        "field": "email",
        "message": "Email is required"
      }
    ]
  },
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### 페이지네이션 응답
```json
{
  "success": true,
  "data": [
    // 데이터 배열
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10,
    "hasNext": true,
    "hasPrev": false
  },
  "timestamp": "2024-01-01T00:00:00Z"
}
```

## 🔒 보안 및 권한

### 권한 레벨
- **public**: 인증 없이 접근 가능
- **user**: 일반 사용자 권한
- **partner**: 파트너 권한
- **admin**: 관리자 권한
- **system**: 시스템 권한

### API 키 스코프
- **read**: 읽기 권한
- **write**: 쓰기 권한
- **admin**: 관리자 권한
- **system**: 시스템 권한

### Rate Limiting
- **일반 사용자**: 1000 requests/hour
- **파트너**: 5000 requests/hour
- **관리자**: 10000 requests/hour
- **시스템**: 무제한

## 🧪 테스트 및 디버깅

### API 테스트
```bash
# 헬스 체크 테스트
curl -X GET http://localhost:3000/api/health

# 인증 테스트
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# API 키 테스트
curl -X GET http://localhost:3000/api/protected \
  -H "X-API-Key: sk_live_1234567890abcdef..."
```

### 디버깅 팁
- **로그 확인**: `tail -f logs/*.log`
- **요청 추적**: 요청 ID를 통한 로그 추적
- **에러 코드**: HTTP 상태 코드 및 커스텀 에러 코드 확인
- **API 키 검증**: API 키 유효성 및 스코프 확인

## 📚 추가 리소스

- [API 키 가이드](./API_KEY_GUIDE.md)
- [개발자 가이드](./DEVELOPER_GUIDE.md)
- [아키텍처 가이드](./ARCHITECTURE.md)
- [배포 가이드](./DEPLOYMENT.md)

이 API 문서를 참조하여 SoloLite 시스템과 효과적으로 통합할 수 있습니다.
