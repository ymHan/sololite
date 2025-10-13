# 📍 Camera Devices API 매핑 문서

**API 경로:** `GET localhost:3000/api/v1/camera/devices`

---

## 🔄 요청 흐름 (Request Flow)

```
Client Request
     ↓
┌────────────────────────────────────────────────────────┐
│ 1️⃣ API Gateway (Port 3000)                            │
│                                                        │
│ File: apps/api-gateway/src/controllers/               │
│       camera-proxy.controller.ts                       │
│                                                        │
│ @Controller('api/v1/camera')                          │
│ export class CameraProxyController {                  │
│   @Get('devices')                        // Line 704  │
│   async listDevices(...)                              │
│ }                                                      │
│                                                        │
│ Query Parameters:                                      │
│   - page?: number (기본값: 1)                          │
│   - limit?: number (기본값: 10)                        │
│   - search?: string (이름/위치 검색)                   │
│   - status?: 'provisioned' | 'active' | ...            │
│   - partnerId?: string (파트너 ID 필터)                │
└────────────────────────────────────────────────────────┘
     ↓
┌────────────────────────────────────────────────────────┐
│ 2️⃣ Gateway Service (Proxy Layer)                      │
│                                                        │
│ File: apps/api-gateway/src/services/                  │
│       gateway.service.ts                               │
│                                                        │
│ Method: proxyRequest(                                 │
│   'camera',              // service name               │
│   '/camera/devices',     // target path               │
│   'GET',                 // HTTP method                │
│   null,                  // body                       │
│   headers                // forwarded headers          │
│ )                                                      │
│                                                        │
│ Resolves to: http://localhost:3004/camera/devices     │
└────────────────────────────────────────────────────────┘
     ↓
┌────────────────────────────────────────────────────────┐
│ 3️⃣ Camera Service (Port 3004)                         │
│                                                        │
│ File: apps/api-camera/src/controllers/                │
│       camera.controller.ts                             │
│                                                        │
│ @Controller('camera')                                 │
│ export class CameraController {                       │
│   @Get('devices')                        // Line 395  │
│   async listDevices(                                  │
│     @Query('page') pageStr?: string,                  │
│     @Query('limit') limitStr?: string,                │
│     @Query('search') search?: string,                 │
│     @Query('status') status?: string,                 │
│     @Query('partnerId') partnerId?: string,           │
│   ) {                                                  │
│     const result = await this.cameraService           │
│                           .listDevices(...);           │
│     return {                                           │
│       success: true,                                   │
│       message: 'Devices retrieved successfully',      │
│       data: result.devices,                            │
│       pagination: {...}                                │
│     };                                                 │
│   }                                                    │
│ }                                                      │
└────────────────────────────────────────────────────────┘
     ↓
┌────────────────────────────────────────────────────────┐
│ 4️⃣ Camera Service Layer                               │
│                                                        │
│ File: apps/api-camera/src/services/                   │
│       camera.service.ts                                │
│                                                        │
│ Method: async listDevices(                            │
│   page: number,                                        │
│   limit: number,                                       │
│   search?: string,                                     │
│   status?: string,                                     │
│   partnerId?: string                                   │
│ ): Promise<{                                           │
│   devices: Device[];                                   │
│   total: number;                                       │
│ }> {                                                   │
│   // TypeORM Query Builder 사용                        │
│   // DB: camera.devices 테이블 조회                    │
│ }                                                      │
└────────────────────────────────────────────────────────┘
     ↓
┌────────────────────────────────────────────────────────┐
│ 5️⃣ Database Layer                                      │
│                                                        │
│ Database: camera_service                              │
│ Schema: camera                                         │
│ Table: devices                                         │
│                                                        │
│ SELECT * FROM camera.devices                          │
│ WHERE deleted_at IS NULL                              │
│   AND (name LIKE '%search%' OR                        │
│        location_label LIKE '%search%')                │
│   AND status = $status                                 │
│   AND partner_id = $partnerId                          │
│ ORDER BY created_at DESC                              │
│ LIMIT $limit OFFSET ($page - 1) * $limit              │
└────────────────────────────────────────────────────────┘
     ↓
   Response
```

---

## 📂 파일 위치

### 1. API Gateway (Port 3000)

**Controller:**

```
backend/apps/api-gateway/src/controllers/camera-proxy.controller.ts
```

- Line 19: `@Controller('api/v1/camera')`
- Line 704: `@Get('devices')` - 디바이스 목록 조회
- Line 788: `proxyRequest('camera', url, 'GET', null, headers)`

**Service:**

```
backend/apps/api-gateway/src/services/gateway.service.ts
```

- `proxyRequest()` 메서드: Camera Service로 요청 프록시

**Service Registry:**

```
backend/apps/api-gateway/src/services/service-registry.service.ts
```

- Camera Service URL: `http://localhost:3004` (기본값)
- 환경변수: `CAMERA_SERVICE_URL`

### 2. Camera Service (Port 3004)

**Controller:**

```
backend/apps/api-camera/src/controllers/camera.controller.ts
```

- Line 26: `@Controller('camera')`
- Line 395: `@Get('devices')` - 실제 비즈니스 로직 처리
- Line 409: `cameraService.listDevices()` 호출

**Service:**

```
backend/apps/api-camera/src/services/camera.service.ts
```

- `listDevices()` 메서드: DB 쿼리 및 데이터 변환

**Entity:**

```
backend/libs/entities/camera-service/device.entity.ts
```

- `Device` 엔티티: DB 테이블 매핑

---

## 📥 Request Example

### GET Request

```http
GET http://localhost:3000/api/v1/camera/devices?page=1&limit=10&status=active
```

### Query Parameters

| Parameter   | Type   | Required | Default | Description                 |
| ----------- | ------ | -------- | ------- | --------------------------- |
| `page`      | number | No       | 1       | 페이지 번호                 |
| `limit`     | number | No       | 10      | 페이지당 항목 수 (최대 100) |
| `search`    | string | No       | -       | 검색어 (이름/위치)          |
| `status`    | enum   | No       | -       | 디바이스 상태 필터          |
| `partnerId` | uuid   | No       | -       | 파트너 ID 필터              |

### Status Values

```typescript
enum CameraStatus {
  PROVISIONED = 'provisioned', // 프로비저닝됨
  ACTIVE = 'active', // 활성
  INACTIVE = 'inactive', // 비활성
  MAINTENANCE = 'maintenance', // 유지보수
  ERROR = 'error', // 오류
}
```

---

## 📤 Response Example

### Success Response (200 OK)

```json
{
  "success": true,
  "message": "Devices retrieved successfully",
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "partnerId": "123e4567-e89b-12d3-a456-426614174000",
      "modelId": "789e4567-e89b-12d3-a456-426614174000",
      "cameraKey": "CAM-SKYLIFE-001",
      "name": "1층 로비 카메라",
      "status": "active",
      "credentialUsername": "admin",
      "locationLabel": "A동 1층 로비",
      "latitude": 37.566535,
      "longitude": 126.977969,
      "installHeightM": 2.5,
      "orientationDeg": 90.0,
      "tags": ["로비", "입구"],
      "meta": {},
      "createdAt": "2025-10-11T10:00:00.000Z",
      "updatedAt": "2025-10-11T10:00:00.000Z",
      "deletedAt": null
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "pages": 5
  }
}
```

### Error Response (4xx/5xx)

```json
{
  "success": false,
  "message": "Failed to list devices",
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 0,
    "pages": 0
  }
}
```

---

## 🔐 Authentication

### Gateway Level

- API Key 인증 (헤더: `x-api-key`)
- JWT 인증 (헤더: `Authorization: Bearer <token>`)

### Service Level

- Internal Service 간 통신은 인증 없음 (Private Network)

---

## 🗄️ Database Schema

### Table: `camera.devices`

```sql
CREATE TABLE camera.devices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,
    model_id uuid NOT NULL,
    camera_key text NOT NULL,
    name text NOT NULL,
    status text NOT NULL,
    credential_username text,
    credential_password text,
    location_label text,
    latitude numeric(9,6),
    longitude numeric(9,6),
    install_height_m numeric(5,2),
    orientation_deg numeric(6,2),
    tags text[] DEFAULT '{}'::text[],
    meta jsonb,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    deleted_at timestamp without time zone,
    CONSTRAINT devices_status_check CHECK (
      (status = ANY (ARRAY[
        'provisioned'::text,
        'active'::text,
        'inactive'::text,
        'maintenance'::text,
        'error'::text
      ]))
    )
);

CREATE UNIQUE INDEX devices_camera_key_key ON camera.devices(camera_key);
CREATE INDEX idx_devices_partner_id ON camera.devices(partner_id);
CREATE INDEX idx_devices_status ON camera.devices(status);
```

---

## 🛠️ Environment Configuration

### Gateway (.env)

```bash
CAMERA_SERVICE_URL=http://localhost:3004
# or in production
CAMERA_SERVICE_URL=https://camera.sololite.com
```

### Camera Service (.env)

```bash
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=camera_service
DATABASE_SCHEMA=camera
```

---

## 🔍 Debugging Tips

### 1. Gateway 로그 확인

```bash
tail -f backend/apps/api-gateway/logs/gateway-dev.log
```

### 2. Camera Service 로그 확인

```bash
tail -f backend/apps/api-camera/logs/camera-dev.log
```

### 3. Circuit Breaker 상태 확인

```bash
curl http://localhost:3000/api/v1/circuit-breaker/status/camera
```

### 4. Circuit Breaker 리셋

```bash
curl -X POST http://localhost:3000/api/v1/circuit-breaker/reset/camera
```

---

## 📊 Performance

### Query Optimization

- 인덱스 사용: `partner_id`, `status`, `camera_key`
- Pagination: LIMIT/OFFSET 방식
- Soft Delete: `deleted_at IS NULL` 필터

### Caching (향후 고려사항)

- Redis 캐싱: 자주 조회되는 디바이스 목록
- TTL: 60초 (상태 변경 빈도에 따라 조정)

---

**작성일:** 2025-10-11  
**버전:** 1.0.0  
**작성자:** Cursor AI Assistant
