# Camera API - Auth 스키마 관련 분석

## 📋 결론

현재 **Camera Service API에는 auth 스키마(`auth.cameras`, `auth.camera_credentials`)를 직접 사용하는 API가 없습니다.**

## 🔍 분석 결과

### 1. Auth 스키마 개요

`camera_service` 데이터베이스에는 auth 스키마가 존재하며, 다음 테이블들이 있습니다:

#### auth.cameras
- **용도**: 파트너별 카메라 등록 및 관리
- **주요 컬럼**:
  - `partner_id` - 파트너 ID
  - `camera_key` - 카메라 고유 키 (UNIQUE)
  - `model` - 모델명
  - `status` - 상태 (active/inactive/revoked)
  - `serial_number` - 시리얼 번호
  - `firmware_version` - 펌웨어 버전

#### auth.camera_credentials
- **용도**: 카메라 인증 정보 관리
- **주요 컬럼**:
  - `camera_id` - 카메라 ID (FK)
  - `username` - 사용자명
  - `password_hash` - 비밀번호 해시
  - `status` - 상태 (active/rotating/revoked)
  - `active_from` - 활성 시작 시간
  - `active_until` - 활성 종료 시간
  - `wowza_synced_at` - Wowza 동기화 시간

### 2. Camera Service의 현재 API

Camera Service(`/camera`)에서 제공하는 주요 API:

```
✅ 현재 구현된 API:
├── Health Check
│   └── GET /camera/health
│
├── 카메라 등록
│   └── POST /camera/registry (⚠️ auth 스키마 미사용)
│
├── PTZ 제어
│   └── POST /camera/ptz/control
│
├── 모델 관리 (camera.models)
│   ├── POST /camera/models
│   ├── GET /camera/models
│   ├── GET /camera/models/:id
│   ├── PUT /camera/models/:id
│   └── DELETE /camera/models/:id
│
├── 디바이스 관리 (camera.devices)
│   ├── POST /camera/devices
│   ├── GET /camera/devices
│   ├── GET /camera/devices/:id
│   ├── PUT /camera/devices/:id
│   ├── PUT /camera/devices/:id/status
│   └── DELETE /camera/devices/:id
│
├── 네트워크 인터페이스 (camera.network_interfaces)
│   ├── POST /camera/devices/:deviceId/network-interfaces
│   └── GET /camera/devices/:deviceId/network-interfaces
│
├── 스트림 프로필 (camera.stream_profiles)
│   ├── POST /camera/devices/:deviceId/stream-profiles
│   └── GET /camera/devices/:deviceId/stream-profiles
│
├── 퍼블리시 타겟 (camera.publish_targets)
│   ├── POST /camera/devices/:deviceId/publish-targets
│   └── GET /camera/devices/:deviceId/publish-targets
│
├── 헬스체크 (monitoring.health_checks)
│   └── GET /camera/devices/:deviceId/health-checks
│
├── 감사 로그 (audit.audit_logs)
│   └── GET /camera/audit-logs
│
└── 상태 이력 (monitoring.device_status_history)
    └── GET /camera/devices/:deviceId/status-history

❌ auth 스키마 관련 API 없음:
├── auth.cameras 관리 API 없음
└── auth.camera_credentials 관리 API 없음
```

### 3. POST /camera/registry API

```typescript
// 현재 구현
POST /camera/registry
Body: {
  camera_id: string;      // 카메라 사용자명
  camera_pwd: string;     // 카메라 비밀번호
  camera_ip: string;      // 카메라 IP
  camera_port: number;    // 카메라 포트
}

// 이 API는:
// 1. ONVIF/HTTP API를 통해 카메라 정보 추출
// 2. 시리얼 번호, 모델, 제조사, 펌웨어 버전 수집
// 3. ⚠️ BUT auth.cameras 테이블에는 저장하지 않음
```

**문제점**: 이 API는 카메라 정보만 추출하고, auth 스키마에 저장하는 로직이 없습니다.

### 4. Camera Service 모듈 분석

```typescript
// camera.module.ts
TypeOrmModule.forFeature([
  Model,                    // ✅ camera.models
  Device,                   // ✅ camera.devices
  NetworkInterface,         // ✅ camera.network_interfaces
  StreamProfile,            // ✅ camera.stream_profiles
  PublishTarget,            // ✅ camera.publish_targets
  ModelCapabilities,        // ✅ camera.model_capabilities
  Firmware,                 // ✅ camera.firmwares
  HealthCheck,              // ✅ monitoring.health_checks
  AuditLog,                 // ✅ audit.audit_logs
  DeviceStatusHistory,      // ✅ monitoring.device_status_history
  // ❌ Camera (auth.cameras) - 없음!
  // ❌ CameraCredential (auth.camera_credentials) - 없음!
])
```

**Camera Service는 auth 스키마의 엔티티를 import하지 않습니다.**

## 🤔 왜 auth 스키마가 camera_service DB에 있을까?

### 가설 1: 별도의 Auth API가 필요함
auth 스키마 테이블들은 존재하지만, 이를 관리하는 API가 아직 구현되지 않았을 가능성이 있습니다.

**구현이 필요한 API**:
```typescript
// 카메라 등록 (auth.cameras)
POST /camera/auth/cameras
Body: {
  partner_id: string;
  camera_key: string;
  model?: string;
  serial_number?: string;
}

// 카메라 목록 조회
GET /camera/auth/cameras?partner_id={id}

// 카메라 인증 정보 생성 (auth.camera_credentials)
POST /camera/auth/cameras/:cameraId/credentials
Body: {
  username: string;
  password: string;
  active_from: Date;
  active_until?: Date;
}

// 인증 정보 조회
GET /camera/auth/cameras/:cameraId/credentials

// 비밀번호 로테이션
PUT /camera/auth/cameras/:cameraId/credentials/:credentialId/rotate
Body: {
  new_password: string;
}

// Wowza 동기화
POST /camera/auth/cameras/:cameraId/credentials/:credentialId/sync-wowza
```

### 가설 2: Partner Service에서 관리
파트너 서비스(`api-partner`)에서 파트너별 카메라 인증을 관리할 수 있습니다.

### 가설 3: 레거시 스키마
이전 설계에서 남아있는 스키마이며, 현재는 `camera.devices`로 통합되어 사용될 수 있습니다.

## 🎯 권장사항

### 1. auth 스키마 활용 방안

#### 옵션 A: Camera Service에 Auth API 추가
```typescript
// camera.controller.ts에 추가
@Controller('camera/auth')
export class CameraAuthController {
  @Post('cameras')
  async registerCamera(@Body() dto: RegisterCameraDto) {
    // auth.cameras에 카메라 등록
  }

  @Post('cameras/:id/credentials')
  async createCredential(@Param('id') id: string, @Body() dto: CreateCredentialDto) {
    // auth.camera_credentials에 인증 정보 저장
  }

  @Put('cameras/:id/credentials/:credId/rotate')
  async rotateCredential(@Param('id') id: string, @Param('credId') credId: string) {
    // 비밀번호 로테이션
  }
}
```

#### 옵션 B: 별도의 Camera Auth Service 생성
```
apps/
└── api-camera-auth/     # 새로운 서비스
    ├── src/
    │   ├── controllers/
    │   │   └── camera-auth.controller.ts
    │   ├── services/
    │   │   └── camera-auth.service.ts
    │   └── dto/
    │       └── camera-auth.dto.ts
```

#### 옵션 C: Partner Service로 이관
파트너 서비스에서 파트너별 카메라 인증을 통합 관리

### 2. camera.devices와의 통합

현재 `camera.devices`가 디바이스 정보를 관리하고 있으므로, auth 스키마와의 관계를 명확히 해야 합니다:

```typescript
// 통합 시나리오
auth.cameras (파트너별 카메라 등록)
    ↓
auth.camera_credentials (인증 정보)
    ↓
camera.devices (실제 디바이스 인스턴스)
```

### 3. 구현 우선순위

1. **HIGH**: auth 스키마 사용 여부 결정
   - 사용: API 구현 필요
   - 미사용: 스키마 제거 또는 문서화

2. **MEDIUM**: camera.devices와의 관계 정의
   - FK 관계 설정
   - 데이터 마이그레이션 계획

3. **LOW**: Wowza 동기화 로직
   - `wowza_synced_at` 필드 활용
   - 동기화 API 구현

## 📝 결론

**현재 상태**: Camera Service API는 auth 스키마를 사용하지 않습니다.

**다음 단계**:
1. auth 스키마의 목적과 사용 계획 확인
2. 필요시 관련 API 구현
3. 불필요시 스키마 제거 또는 아카이브

---

**작성일**: 2025-10-10  
**작성자**: AI Assistant  
**관련 문서**: `camera-service-database-spec.md`

