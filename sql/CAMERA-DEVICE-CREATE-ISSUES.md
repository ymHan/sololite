# ⚠️ 카메라 디바이스 등록 API 문제점 분석

**작성일:** 2025-10-11  
**분석 대상:** POST /api/v1/camera/devices

---

## 🔴 발견된 문제점

### 1. **필수 필드 불일치** (Critical)

#### DB 스키마 (필수 NOT NULL 필드)

```sql
CREATE TABLE camera.devices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,              -- ⚠️ 필수
    model_id uuid NOT NULL,                -- ⚠️ 필수
    camera_key text NOT NULL,              -- ⚠️ 필수
    name text NOT NULL,                    -- ⚠️ 필수
    status text NOT NULL,                  -- ⚠️ 필수
    ...
);
```

#### API Gateway Swagger 문서

```typescript
// Line 669
required: ['name', 'serialNumber', 'ipAddress'];
```

**문제점:**

- `serialNumber` 필드가 DB에 존재하지 않음 ❌
- `ipAddress` 필드가 DB에 존재하지 않음 ❌
- 필수 필드 `partner_id` 누락 ❌
- 필수 필드 `model_id` 누락 ❌
- 필수 필드 `camera_key` 누락 ❌
- 필수 필드 `status` 누락 ❌

---

### 2. **Swagger 문서와 실제 DB 필드 매핑 오류**

#### Gateway Swagger에서 정의한 필드

```typescript
{
  name: string,              // ✅ DB: name
  modelId: uuid,             // ✅ DB: model_id
  serialNumber: string,      // ❌ DB에 없음
  ipAddress: string,         // ❌ DB에 없음
  port: number,              // ❌ DB에 없음
  username: string,          // ⚠️ DB: credential_username
  password: string,          // ⚠️ DB: credential_password
  location: string,          // ⚠️ DB: location_label
  status: string,            // ✅ DB: status
  rtspUrl: string,           // ❌ DB에 없음
  partnerId: uuid,           // ✅ DB: partner_id
}
```

#### 실제 DB 필드

```sql
partner_id uuid NOT NULL,
model_id uuid NOT NULL,
camera_key text NOT NULL,              -- ⚠️ Swagger에 없음
name text NOT NULL,
status text NOT NULL,
credential_username text,
credential_password text,
location_label text,
latitude numeric(9,6),                 -- ⚠️ Swagger에 없음
longitude numeric(9,6),                -- ⚠️ Swagger에 없음
install_height_m numeric(5,2),         -- ⚠️ Swagger에 없음
orientation_deg numeric(6,2),          -- ⚠️ Swagger에 없음
tags text[],                           -- ⚠️ Swagger에 없음
meta jsonb,                            -- ⚠️ Swagger에 없음
```

---

### 3. **Camera Service Controller Swagger 문서**

#### Camera Service의 Swagger (Line 347-361)

```typescript
@ApiBody({
  schema: {
    type: 'object',
    properties: {
      name: { type: 'string', example: 'Camera 01' },
      modelId: { type: 'string', format: 'uuid' },
      serialNumber: { type: 'string', example: 'SN123456789' },  // ❌
      ipAddress: { type: 'string', example: '192.168.1.100' },   // ❌
      port: { type: 'number', example: 80 },                     // ❌
      username: { type: 'string', example: 'admin' },            // ⚠️
      password: { type: 'string', example: 'password123' },      // ⚠️
      location: { type: 'string', example: 'Location A' },       // ⚠️
    },
  },
})
```

**동일한 문제:**

- DB에 없는 필드를 사용 중 (`serialNumber`, `ipAddress`, `port`)
- 필수 필드 누락 (`partner_id`, `camera_key`, `status`)

---

### 4. **네트워크 정보 저장 위치 혼동**

#### IP Address와 Port는 별도 테이블에 저장되어야 함

**올바른 구조:**

```
devices 테이블
  └─ partner_id, model_id, camera_key, name, status, ...

network_interfaces 테이블  ← IP, Port는 여기에 저장
  └─ device_id, interface_name, ip_address, port, ...
```

**현재 API 구조:**

- `devices` 생성 시 `ipAddress`, `port`를 받고 있음
- 하지만 DB에는 저장할 곳이 없음
- `network_interfaces` 테이블을 사용해야 함

---

## 🔧 수정 방안

### Option 1: DTO와 Swagger를 DB 스키마에 맞게 수정 (권장)

#### Gateway Controller Swagger 수정

```typescript
@ApiBody({
  schema: {
    type: 'object',
    properties: {
      partnerId: {
        type: 'string',
        format: 'uuid',
        description: '파트너 ID',
        example: '123e4567-e89b-12d3-a456-426614174000'
      },
      modelId: {
        type: 'string',
        format: 'uuid',
        description: '카메라 모델 ID',
        example: '789e4567-e89b-12d3-a456-426614174000'
      },
      cameraKey: {
        type: 'string',
        description: '카메라 고유 키 (UNIQUE)',
        example: 'CAM-001'
      },
      name: {
        type: 'string',
        description: '디바이스 이름',
        example: '1층 로비 카메라'
      },
      status: {
        type: 'string',
        enum: ['provisioned', 'active', 'inactive', 'maintenance', 'error'],
        default: 'provisioned',
        description: '디바이스 상태'
      },
      credentialUsername: {
        type: 'string',
        description: '카메라 접속 사용자명',
        example: 'admin'
      },
      credentialPassword: {
        type: 'string',
        description: '카메라 접속 비밀번호',
        example: 'password123'
      },
      locationLabel: {
        type: 'string',
        description: '설치 위치',
        example: 'A동 1층 로비'
      },
      latitude: {
        type: 'number',
        description: '위도',
        example: 37.566535
      },
      longitude: {
        type: 'number',
        description: '경도',
        example: 126.977969
      },
      installHeightM: {
        type: 'number',
        description: '설치 높이 (m)',
        example: 2.5
      },
      orientationDeg: {
        type: 'number',
        description: '방향 (도)',
        example: 90.0
      },
      tags: {
        type: 'array',
        items: { type: 'string' },
        description: '태그 목록',
        example: ['로비', '입구']
      },
      meta: {
        type: 'object',
        description: '메타데이터',
        example: {}
      }
    },
    required: ['partnerId', 'modelId', 'cameraKey', 'name', 'status']
  }
})
```

---

### Option 2: 2단계 등록 프로세스 (더 나은 방식)

#### Step 1: 디바이스 기본 정보 등록

```http
POST /api/v1/camera/devices
{
  "partnerId": "uuid",
  "modelId": "uuid",
  "cameraKey": "CAM-001",
  "name": "1층 로비 카메라",
  "status": "provisioned",
  "credentialUsername": "admin",
  "credentialPassword": "password123",
  "locationLabel": "A동 1층 로비"
}
```

#### Step 2: 네트워크 인터페이스 등록

```http
POST /api/v1/camera/devices/{deviceId}/network-interfaces
{
  "interfaceName": "eth0",
  "interfaceType": "ethernet",
  "ipAddress": "192.168.1.100",
  "port": 80,
  "isPrimary": true,
  "isActive": true
}
```

**장점:**

- DB 스키마와 정확히 일치
- 멀티 네트워크 지원 (카메라에 여러 IP가 있을 수 있음)
- 확장 가능한 구조

---

## 📋 수정해야 할 파일 목록

### 1. API Gateway

- ✅ `apps/api-gateway/src/controllers/camera-proxy.controller.ts`
  - Line 639-670: `@ApiBody` 수정
  - Line 669: `required` 필드 수정

### 2. Camera Service

- ✅ `apps/api-camera/src/controllers/camera.controller.ts`
  - Line 347-361: `@ApiBody` 수정

### 3. DTO 생성 (현재 없음)

- 🆕 `apps/api-camera/src/dto/create-device.dto.ts` 생성 필요

  ```typescript
  export class CreateDeviceDto {
    @IsUUID()
    partnerId: string;

    @IsUUID()
    modelId: string;

    @IsString()
    @IsNotEmpty()
    cameraKey: string;

    @IsString()
    @IsNotEmpty()
    name: string;

    @IsEnum(CameraStatus)
    status: CameraStatus = CameraStatus.PROVISIONED;

    @IsString()
    @IsOptional()
    credentialUsername?: string;

    @IsString()
    @IsOptional()
    credentialPassword?: string;

    @IsString()
    @IsOptional()
    locationLabel?: string;

    @IsNumber()
    @IsOptional()
    latitude?: number;

    @IsNumber()
    @IsOptional()
    longitude?: number;

    @IsNumber()
    @IsOptional()
    installHeightM?: number;

    @IsNumber()
    @IsOptional()
    orientationDeg?: number;

    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    tags?: string[];

    @IsObject()
    @IsOptional()
    meta?: Record<string, any>;
  }
  ```

### 4. Controller 수정

- ✅ `apps/api-camera/src/controllers/camera.controller.ts`
  - Line 374: `@Body() data: Partial<Device>` → `@Body() data: CreateDeviceDto`로 변경

---

## 🧪 테스트 시나리오

### 현재 API 호출 (실패할 것임)

```bash
curl -X POST http://localhost:3000/api/v1/camera/devices \
  -H "Content-Type: application/json" \
  -d '{
    "name": "테스트 카메라",
    "serialNumber": "SN123",
    "ipAddress": "192.168.1.100"
  }'
```

**예상 에러:**

```
Error: null value in column "partner_id" violates not-null constraint
Error: null value in column "model_id" violates not-null constraint
Error: null value in column "camera_key" violates not-null constraint
Error: null value in column "status" violates not-null constraint
```

### 수정 후 올바른 API 호출

```bash
curl -X POST http://localhost:3000/api/v1/camera/devices \
  -H "Content-Type: application/json" \
  -d '{
    "partnerId": "8730421c-c728-4b11-b513-2818c428a919",
    "modelId": "존재하는-모델-UUID",
    "cameraKey": "CAM-TEST-001",
    "name": "테스트 카메라",
    "status": "provisioned",
    "credentialUsername": "admin",
    "credentialPassword": "password123",
    "locationLabel": "테스트 위치"
  }'
```

---

## 🎯 우선순위

### High Priority (즉시 수정 필요)

1. ✅ Swagger 문서의 필수 필드 수정
2. ✅ `CreateDeviceDto` 생성 및 검증 추가
3. ✅ Controller에서 DTO 사용

### Medium Priority (다음 스프린트)

1. ⏳ 2단계 등록 프로세스로 리팩토링
2. ⏳ 네트워크 인터페이스 별도 관리
3. ⏳ Bulk Import API 수정

### Low Priority (향후 개선)

1. ⏳ 카메라 자동 검색 (ONVIF Discovery)
2. ⏳ 설정 템플릿 기능
3. ⏳ 카메라 그룹 관리

---

## 📊 영향 범위

### 영향받는 API

- ✅ `POST /api/v1/camera/devices` - 디바이스 생성
- ✅ `POST /api/v1/camera/devices/bulk-import` - 일괄 등록
- ⚠️ 기존에 등록된 디바이스는 영향 없음 (조회/수정/삭제는 정상 작동)

### 영향받는 서비스

- API Gateway
- Camera Service
- ~~Partner Service~~ (영향 없음)
- ~~Auth Service~~ (영향 없음)

---

**결론:** 카메라 디바이스 등록 API는 **현재 사용 불가 상태**입니다. DB 스키마와 API 스펙이 완전히 불일치하여 필수 필드 오류가 발생합니다. 즉시 수정이 필요합니다.

---

**작성자:** Cursor AI Assistant  
**버전:** 1.0.0  
**검증 방법:** DB DDL vs Controller Swagger vs Service Logic 비교 분석
