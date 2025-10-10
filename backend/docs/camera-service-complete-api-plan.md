# Camera Service 완전한 API 구현 계획

## 📊 현재 상태

### 구현된 API (11개 테이블)
- ✅ camera.models
- ✅ camera.devices
- ✅ camera.model_capabilities
- ✅ camera.firmwares
- ✅ camera.stream_profiles
- ✅ camera.network_interfaces
- ✅ camera.publish_targets
- ✅ camera.camera_sessions
- ✅ camera.api_call_logs
- ✅ camera.api_endpoints
- ✅ camera.model_api_support
- ✅ audit.audit_logs
- ✅ events.device_events
- ✅ monitoring.device_status_history
- ✅ monitoring.health_checks

### 미구현 API (2개 테이블)
- ❌ **auth.cameras** - 파트너별 카메라 등록
- ❌ **auth.camera_credentials** - 카메라 인증 정보

---

## 🎯 전체 아키텍처

```
┌─────────────────────────────────────────────────────────────┐
│                    Camera Service API                        │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────────┐     ┌──────────────────┐            │
│  │   Auth Layer     │────▶│   Core Layer     │            │
│  │  (auth 스키마)    │     │ (camera 스키마)   │            │
│  └──────────────────┘     └──────────────────┘            │
│           │                        │                        │
│           │                        │                        │
│  ┌────────▼────────┐     ┌────────▼────────┐             │
│  │ auth.cameras    │     │ camera.models   │             │
│  │                 │     │                 │             │
│  │ auth.camera_    │     │ camera.devices  │             │
│  │   credentials   │     │                 │             │
│  └─────────────────┘     │ camera.streams  │             │
│                          │                 │             │
│                          │ camera.network  │             │
│                          └─────────────────┘             │
│                                                            │
│  ┌──────────────────────────────────────────┐            │
│  │         Support Services                 │            │
│  ├──────────────────────────────────────────┤            │
│  │ • audit.audit_logs (감사)                │            │
│  │ • events.device_events (이벤트)          │            │
│  │ • monitoring.* (모니터링)                │            │
│  └──────────────────────────────────────────┘            │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔐 Auth Layer API 설계

### 1. Partner Camera Registration (auth.cameras)

#### 1.1 카메라 등록
```http
POST /camera/auth/register
Content-Type: application/json

{
  "partner_id": "uuid",
  "camera_key": "CAM-001",
  "model": "DH-IPC-HFW4841T-ZAS",
  "serial_number": "ABC123456",
  "firmware_version": "2.840.0000000.39.R",
  "note": "메인 입구 카메라"
}

Response 201:
{
  "success": true,
  "data": {
    "id": "uuid",
    "partner_id": "uuid",
    "camera_key": "CAM-001",
    "model": "DH-IPC-HFW4841T-ZAS",
    "status": "active",
    "created_at": "2025-10-10T14:00:00Z"
  }
}
```

#### 1.2 파트너별 카메라 목록
```http
GET /camera/auth/cameras?partner_id={uuid}&status={active|inactive|revoked}

Response 200:
{
  "success": true,
  "data": {
    "cameras": [
      {
        "id": "uuid",
        "camera_key": "CAM-001",
        "model": "DH-IPC-HFW4841T-ZAS",
        "status": "active",
        "serial_number": "ABC123456",
        "last_seen_at": "2025-10-10T13:50:00Z"
      }
    ],
    "total": 1,
    "page": 1,
    "limit": 10
  }
}
```

#### 1.3 카메라 상세 조회
```http
GET /camera/auth/cameras/:id

Response 200:
{
  "success": true,
  "data": {
    "id": "uuid",
    "partner_id": "uuid",
    "camera_key": "CAM-001",
    "model": "DH-IPC-HFW4841T-ZAS",
    "status": "active",
    "serial_number": "ABC123456",
    "firmware_version": "2.840.0000000.39.R",
    "last_seen_at": "2025-10-10T13:50:00Z",
    "metadata": {},
    "note": "메인 입구 카메라",
    "credentials": [
      {
        "id": "uuid",
        "username": "admin",
        "status": "active",
        "active_from": "2025-10-01T00:00:00Z"
      }
    ],
    "created_at": "2025-10-01T00:00:00Z",
    "updated_at": "2025-10-10T14:00:00Z"
  }
}
```

#### 1.4 카메라 상태 변경
```http
PUT /camera/auth/cameras/:id/status

{
  "status": "inactive",
  "reason": "유지보수 중"
}

Response 200:
{
  "success": true,
  "message": "Camera status updated to inactive"
}
```

#### 1.5 카메라 삭제 (소프트 삭제)
```http
DELETE /camera/auth/cameras/:id

Response 200:
{
  "success": true,
  "message": "Camera deleted successfully"
}
```

---

### 2. Camera Credentials (auth.camera_credentials)

#### 2.1 인증 정보 생성
```http
POST /camera/auth/cameras/:cameraId/credentials

{
  "username": "admin",
  "password": "SecurePassword123!",
  "active_from": "2025-10-10T00:00:00Z",
  "active_until": "2026-10-10T00:00:00Z"  // optional
}

Response 201:
{
  "success": true,
  "data": {
    "id": "uuid",
    "camera_id": "uuid",
    "username": "admin",
    "status": "active",
    "active_from": "2025-10-10T00:00:00Z",
    "active_until": "2026-10-10T00:00:00Z",
    "created_at": "2025-10-10T14:00:00Z"
  }
}
```

#### 2.2 인증 정보 목록
```http
GET /camera/auth/cameras/:cameraId/credentials?status={active|rotating|revoked}

Response 200:
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "username": "admin",
      "status": "active",
      "active_from": "2025-10-10T00:00:00Z",
      "active_until": null,
      "wowza_synced_at": "2025-10-10T14:05:00Z",
      "created_at": "2025-10-10T14:00:00Z"
    }
  ]
}
```

#### 2.3 비밀번호 로테이션
```http
POST /camera/auth/cameras/:cameraId/credentials/:credentialId/rotate

{
  "new_password": "NewSecurePassword456!",
  "overlap_period_seconds": 300  // 5분간 기존/신규 비밀번호 동시 사용
}

Response 200:
{
  "success": true,
  "data": {
    "old_credential": {
      "id": "old-uuid",
      "status": "rotating",
      "expires_at": "2025-10-10T14:10:00Z"
    },
    "new_credential": {
      "id": "new-uuid",
      "status": "active",
      "active_from": "2025-10-10T14:05:00Z"
    }
  }
}
```

#### 2.4 Wowza 동기화
```http
POST /camera/auth/cameras/:cameraId/credentials/:credentialId/sync-wowza

Response 200:
{
  "success": true,
  "data": {
    "credential_id": "uuid",
    "wowza_synced_at": "2025-10-10T14:10:00Z",
    "sync_status": "success"
  }
}
```

#### 2.5 인증 정보 취소
```http
PUT /camera/auth/cameras/:cameraId/credentials/:credentialId/revoke

{
  "reason": "보안 정책 위반"
}

Response 200:
{
  "success": true,
  "message": "Credential revoked successfully"
}
```

---

## 🔗 Core Layer와의 통합

### 3. 통합 카메라 등록 워크플로우

```http
POST /camera/register-complete

{
  // Auth Layer
  "partner_id": "uuid",
  "camera_key": "CAM-001",
  
  // Connection Info
  "camera_ip": "192.168.1.100",
  "camera_port": 80,
  "username": "admin",
  "password": "password123",
  
  // Device Info (자동 수집 또는 수동 입력)
  "model_code": "DH-IPC-HFW4841T-ZAS",
  "name": "메인 입구 카메라",
  "location": {
    "label": "1층 로비",
    "latitude": 37.5665,
    "longitude": 126.9780
  }
}

프로세스:
1. auth.cameras에 카메라 등록
2. auth.camera_credentials에 인증 정보 저장
3. ONVIF/HTTP를 통해 카메라 정보 수집
4. camera.models에서 모델 매칭
5. camera.devices에 디바이스 생성
6. camera.network_interfaces에 네트워크 정보 저장
7. 기본 stream_profiles 생성

Response 201:
{
  "success": true,
  "data": {
    "auth_camera": { "id": "uuid", "camera_key": "CAM-001" },
    "device": { "id": "uuid", "name": "메인 입구 카메라" },
    "credentials": { "id": "uuid", "username": "admin" },
    "stream_profile": { "id": "uuid", "profile_name": "main" }
  }
}
```

---

## 📋 DTO 설계

### Auth Layer DTOs

```typescript
// dto/auth-camera.dto.ts

export class RegisterCameraDto {
  @IsUUID()
  @IsNotEmpty()
  partner_id: string;

  @IsString()
  @IsNotEmpty()
  camera_key: string;

  @IsString()
  @IsOptional()
  model?: string;

  @IsString()
  @IsOptional()
  serial_number?: string;

  @IsString()
  @IsOptional()
  firmware_version?: string;

  @IsString()
  @IsOptional()
  note?: string;
}

export class UpdateCameraStatusDto {
  @IsEnum(['active', 'inactive', 'revoked'])
  @IsNotEmpty()
  status: 'active' | 'inactive' | 'revoked';

  @IsString()
  @IsOptional()
  reason?: string;
}

export class CreateCredentialDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password: string;

  @IsDateString()
  @IsNotEmpty()
  active_from: string;

  @IsDateString()
  @IsOptional()
  active_until?: string;
}

export class RotatePasswordDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  new_password: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(3600)
  overlap_period_seconds?: number;
}

export class CompleteRegistrationDto {
  // Auth info
  @IsUUID()
  partner_id: string;

  @IsString()
  camera_key: string;

  // Connection info
  @IsIP()
  camera_ip: string;

  @IsNumber()
  @Min(1)
  @Max(65535)
  camera_port: number;

  @IsString()
  username: string;

  @IsString()
  password: string;

  // Device info
  @IsString()
  @IsOptional()
  model_code?: string;

  @IsString()
  name: string;

  @ValidateNested()
  @IsOptional()
  location?: {
    label?: string;
    latitude?: number;
    longitude?: number;
  };
}
```

---

## 🏗️ 컨트롤러 구조

```typescript
// controllers/camera-auth.controller.ts

@ApiTags('Camera Authentication')
@Controller('camera/auth')
export class CameraAuthController {
  constructor(
    private readonly cameraAuthService: CameraAuthService,
    private readonly logger: Logger
  ) {}

  // ===== auth.cameras =====
  
  @Post('register')
  @ApiOperation({ summary: '카메라 등록' })
  async registerCamera(@Body() dto: RegisterCameraDto) {
    return this.cameraAuthService.registerCamera(dto);
  }

  @Get('cameras')
  @ApiOperation({ summary: '카메라 목록 조회' })
  async listCameras(
    @Query('partner_id') partnerId: string,
    @Query('status') status?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.cameraAuthService.listCameras(partnerId, status, page, limit);
  }

  @Get('cameras/:id')
  @ApiOperation({ summary: '카메라 상세 조회' })
  async getCamera(@Param('id') id: string) {
    return this.cameraAuthService.getCamera(id);
  }

  @Put('cameras/:id/status')
  @ApiOperation({ summary: '카메라 상태 변경' })
  async updateCameraStatus(
    @Param('id') id: string,
    @Body() dto: UpdateCameraStatusDto,
  ) {
    return this.cameraAuthService.updateCameraStatus(id, dto);
  }

  @Delete('cameras/:id')
  @ApiOperation({ summary: '카메라 삭제' })
  async deleteCamera(@Param('id') id: string) {
    return this.cameraAuthService.deleteCamera(id);
  }

  // ===== auth.camera_credentials =====

  @Post('cameras/:cameraId/credentials')
  @ApiOperation({ summary: '인증 정보 생성' })
  async createCredential(
    @Param('cameraId') cameraId: string,
    @Body() dto: CreateCredentialDto,
  ) {
    return this.cameraAuthService.createCredential(cameraId, dto);
  }

  @Get('cameras/:cameraId/credentials')
  @ApiOperation({ summary: '인증 정보 목록' })
  async listCredentials(
    @Param('cameraId') cameraId: string,
    @Query('status') status?: string,
  ) {
    return this.cameraAuthService.listCredentials(cameraId, status);
  }

  @Post('cameras/:cameraId/credentials/:credentialId/rotate')
  @ApiOperation({ summary: '비밀번호 로테이션' })
  async rotatePassword(
    @Param('cameraId') cameraId: string,
    @Param('credentialId') credentialId: string,
    @Body() dto: RotatePasswordDto,
  ) {
    return this.cameraAuthService.rotatePassword(cameraId, credentialId, dto);
  }

  @Post('cameras/:cameraId/credentials/:credentialId/sync-wowza')
  @ApiOperation({ summary: 'Wowza 동기화' })
  async syncWowza(
    @Param('cameraId') cameraId: string,
    @Param('credentialId') credentialId: string,
  ) {
    return this.cameraAuthService.syncWowza(cameraId, credentialId);
  }

  @Put('cameras/:cameraId/credentials/:credentialId/revoke')
  @ApiOperation({ summary: '인증 정보 취소' })
  async revokeCredential(
    @Param('cameraId') cameraId: string,
    @Param('credentialId') credentialId: string,
    @Body() dto: { reason?: string },
  ) {
    return this.cameraAuthService.revokeCredential(cameraId, credentialId, dto.reason);
  }

  // ===== 통합 워크플로우 =====

  @Post('register-complete')
  @ApiOperation({ summary: '완전한 카메라 등록 (Auth + Device)' })
  async registerComplete(@Body() dto: CompleteRegistrationDto) {
    return this.cameraAuthService.registerComplete(dto);
  }
}
```

---

## 🔧 서비스 레이어

```typescript
// services/camera-auth.service.ts

@Injectable()
export class CameraAuthService {
  constructor(
    @InjectRepository(Camera, 'write')
    private cameraRepo: Repository<Camera>,
    @InjectRepository(Camera, 'read')
    private cameraReadRepo: Repository<Camera>,
    
    @InjectRepository(CameraCredential, 'write')
    private credentialRepo: Repository<CameraCredential>,
    @InjectRepository(CameraCredential, 'read')
    private credentialReadRepo: Repository<CameraCredential>,
    
    private readonly cameraService: CameraService,  // 기존 서비스
    private readonly wowzaService: WowzaService,    // Wowza 연동
    private readonly auditService: AuditService,    // 감사 로그
  ) {}

  async registerCamera(dto: RegisterCameraDto): Promise<Camera> {
    // 1. 중복 체크
    const existing = await this.cameraReadRepo.findOne({
      where: { camera_key: dto.camera_key }
    });
    if (existing) {
      throw new ConflictException('Camera key already exists');
    }

    // 2. 카메라 생성
    const camera = this.cameraRepo.create({
      partnerId: dto.partner_id,
      cameraKey: dto.camera_key,
      model: dto.model,
      serialNumber: dto.serial_number,
      firmwareVersion: dto.firmware_version,
      note: dto.note,
      status: DeviceStatus.ACTIVE,
    });

    const saved = await this.cameraRepo.save(camera);

    // 3. 감사 로그
    await this.auditService.log({
      entity_type: 'camera',
      entity_id: saved.id,
      action: 'create',
      new_values: saved,
    });

    return saved;
  }

  async createCredential(
    cameraId: string,
    dto: CreateCredentialDto,
  ): Promise<CameraCredential> {
    // 1. 카메라 존재 확인
    const camera = await this.cameraReadRepo.findOne({
      where: { id: cameraId }
    });
    if (!camera) {
      throw new NotFoundException('Camera not found');
    }

    // 2. 비밀번호 해시
    const passwordHash = await bcrypt.hash(dto.password, 12);

    // 3. 인증 정보 생성
    const credential = this.credentialRepo.create({
      cameraId,
      username: dto.username,
      passwordHash,
      status: CredentialStatus.ACTIVE,
      activeFrom: new Date(dto.active_from),
      activeUntil: dto.active_until ? new Date(dto.active_until) : null,
    });

    const saved = await this.credentialRepo.save(credential);

    // 4. Wowza 동기화 (비동기)
    this.syncWowza(cameraId, saved.id).catch(err => {
      this.logger.error('Wowza sync failed', err);
    });

    return saved;
  }

  async rotatePassword(
    cameraId: string,
    credentialId: string,
    dto: RotatePasswordDto,
  ): Promise<{ old: CameraCredential; new: CameraCredential }> {
    const overlapSeconds = dto.overlap_period_seconds || 300;

    // 1. 기존 credential 상태 변경
    const oldCred = await this.credentialRepo.findOne({
      where: { id: credentialId, cameraId }
    });
    if (!oldCred) {
      throw new NotFoundException('Credential not found');
    }

    oldCred.status = CredentialStatus.ROTATING;
    oldCred.activeUntil = new Date(Date.now() + overlapSeconds * 1000);
    await this.credentialRepo.save(oldCred);

    // 2. 새 credential 생성
    const passwordHash = await bcrypt.hash(dto.new_password, 12);
    const newCred = this.credentialRepo.create({
      cameraId,
      username: oldCred.username,
      passwordHash,
      status: CredentialStatus.ACTIVE,
      activeFrom: new Date(),
      activeUntil: null,
    });
    await this.credentialRepo.save(newCred);

    // 3. Wowza 동기화
    await this.syncWowza(cameraId, newCred.id);

    return { old: oldCred, new: newCred };
  }

  async syncWowza(
    cameraId: string,
    credentialId: string,
  ): Promise<void> {
    const credential = await this.credentialReadRepo.findOne({
      where: { id: credentialId, cameraId },
      relations: ['camera'],
    });

    if (!credential) {
      throw new NotFoundException('Credential not found');
    }

    // Wowza API 호출 (실제 구현 필요)
    await this.wowzaService.updateCredential({
      camera_key: credential.camera.cameraKey,
      username: credential.username,
      // password는 Wowza에서 관리
    });

    // 동기화 시간 업데이트
    credential.wowzaSyncedAt = new Date();
    await this.credentialRepo.save(credential);
  }

  async registerComplete(
    dto: CompleteRegistrationDto,
  ): Promise<{
    auth_camera: Camera;
    device: Device;
    credential: CameraCredential;
    stream_profile: StreamProfile;
  }> {
    // 트랜잭션으로 전체 등록 프로세스 수행
    
    // 1. auth.cameras 등록
    const authCamera = await this.registerCamera({
      partner_id: dto.partner_id,
      camera_key: dto.camera_key,
    });

    // 2. auth.camera_credentials 생성
    const credential = await this.createCredential(authCamera.id, {
      username: dto.username,
      password: dto.password,
      active_from: new Date().toISOString(),
    });

    // 3. ONVIF를 통한 정보 수집 및 camera.devices 생성
    const device = await this.cameraService.createDeviceFromConnection({
      model_code: dto.model_code,
      name: dto.name,
      partner_id: dto.partner_id,
      camera_key: dto.camera_key,
      camera_ip: dto.camera_ip,
      camera_port: dto.camera_port,
      credential_username: dto.username,
      credential_password: dto.password,
      location_label: dto.location?.label,
      latitude: dto.location?.latitude,
      longitude: dto.location?.longitude,
    });

    // 4. 기본 stream_profile 생성
    const streamProfile = await this.cameraService.createDefaultStreamProfile(device.id);

    return {
      auth_camera: authCamera,
      device,
      credential,
      stream_profile: streamProfile,
    };
  }
}
```

---

## 📦 모듈 업데이트

```typescript
// modules/camera.module.ts

import { Camera, CameraCredential } from '@libs/entities/auth-service';

@Module({
  imports: [
    // ... 기존 imports ...
    TypeOrmModule.forFeature(
      [
        // 기존 엔티티들...
        Model,
        Device,
        // ... 생략 ...
        
        // ✨ Auth 스키마 추가
        Camera,
        CameraCredential,
      ],
      'write',
    ),
    TypeOrmModule.forFeature(
      [
        // 기존 엔티티들...
        Model,
        Device,
        // ... 생략 ...
        
        // ✨ Auth 스키마 추가
        Camera,
        CameraCredential,
      ],
      'read',
    ),
  ],
  providers: [
    CameraService,
    CameraAuthService,  // ✨ 새로운 서비스
    WowzaService,       // ✨ Wowza 연동
  ],
  controllers: [
    CameraController,
    CameraAuthController,  // ✨ 새로운 컨트롤러
  ],
})
export class CameraModule {}
```

---

## 🧪 테스트 시나리오

### 1. 기본 카메라 등록 플로우
```bash
# 1. auth.cameras에 카메라 등록
POST /camera/auth/register
{
  "partner_id": "uuid",
  "camera_key": "CAM-001",
  "model": "DH-IPC-HFW4841T-ZAS"
}

# 2. 인증 정보 생성
POST /camera/auth/cameras/{cameraId}/credentials
{
  "username": "admin",
  "password": "SecurePassword123!"
}

# 3. camera.devices에 디바이스 생성 (기존 API 활용)
POST /camera/devices
{
  "partner_id": "uuid",
  "model_id": "model-uuid",
  "camera_key": "CAM-001",
  "name": "메인 입구 카메라"
}
```

### 2. 통합 등록 플로우 (권장)
```bash
POST /camera/auth/register-complete
{
  "partner_id": "uuid",
  "camera_key": "CAM-001",
  "camera_ip": "192.168.1.100",
  "camera_port": 80,
  "username": "admin",
  "password": "password123",
  "model_code": "DH-IPC-HFW4841T-ZAS",
  "name": "메인 입구 카메라"
}
```

### 3. 비밀번호 로테이션
```bash
POST /camera/auth/cameras/{cameraId}/credentials/{credId}/rotate
{
  "new_password": "NewPassword456!",
  "overlap_period_seconds": 300
}
```

---

## 📊 구현 우선순위

### Phase 1: 기본 Auth API (1-2일)
- [ ] Camera 엔티티 import
- [ ] CameraAuthController 생성
- [ ] CameraAuthService 생성
- [ ] 기본 CRUD API 구현
  - [ ] POST /camera/auth/register
  - [ ] GET /camera/auth/cameras
  - [ ] GET /camera/auth/cameras/:id
  - [ ] DELETE /camera/auth/cameras/:id

### Phase 2: Credential 관리 (1-2일)
- [ ] POST /camera/auth/cameras/:id/credentials
- [ ] GET /camera/auth/cameras/:id/credentials
- [ ] PUT /camera/auth/cameras/:id/credentials/:credId/revoke
- [ ] 비밀번호 해싱 로직

### Phase 3: 고급 기능 (2-3일)
- [ ] POST /camera/auth/cameras/:id/credentials/:credId/rotate
- [ ] Wowza 동기화 서비스
- [ ] POST /camera/auth/cameras/:id/credentials/:credId/sync-wowza

### Phase 4: 통합 워크플로우 (2-3일)
- [ ] POST /camera/auth/register-complete
- [ ] camera.devices와 auth.cameras 연동
- [ ] 트랜잭션 처리
- [ ] 롤백 메커니즘

### Phase 5: 테스트 & 문서화 (1-2일)
- [ ] 단위 테스트
- [ ] 통합 테스트
- [ ] Swagger 문서 업데이트
- [ ] Postman 컬렉션

---

## 🔐 보안 고려사항

1. **비밀번호 저장**
   - bcrypt로 해시 (rounds: 12)
   - 평문 비밀번호는 즉시 폐기

2. **인증 정보 로테이션**
   - 정기적인 비밀번호 변경 지원
   - 중복 사용 기간 설정 가능

3. **접근 제어**
   - Partner ID 기반 권한 검증
   - JWT 토큰 필수

4. **감사 로그**
   - 모든 인증 정보 변경 기록
   - IP, User-Agent 저장

---

## 📚 관련 문서

- `camera-service-database-spec.md` - 데이터베이스 명세
- `camera-auth-api-analysis.md` - Auth API 분석
- `dahua-camera-models.json` - 카메라 모델 예시

---

**작성일**: 2025-10-10  
**작성자**: AI Assistant  
**버전**: 1.0  
**상태**: 계획 단계

