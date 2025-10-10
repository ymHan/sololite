# 카메라 펌웨어 업데이트 시스템 설계

## 📋 개요

카메라 펌웨어를 안전하게 관리하고 업데이트하는 완전한 시스템 설계

---

## 🗄️ 데이터베이스 스키마

### 기존: camera.firmwares

```sql
-- 이미 존재하는 테이블
camera.firmwares {
  id: uuid (PK)
  model_id: uuid (FK)
  version: text
  build_number: text
  release_date: date
  file_size_bytes: bigint
  checksum_md5: text
  checksum_sha256: text
  download_url: text
  is_stable: boolean
  is_latest: boolean
  release_notes: text
  compatibility_matrix: jsonb
  installation_instructions: text
  created_at: timestamp
  updated_at: timestamp
  deleted_at: timestamp
}
```

### 추가 필요: camera.firmware_updates

```sql
-- 펌웨어 업데이트 이력 및 상태 추적
CREATE TABLE camera.firmware_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id UUID NOT NULL REFERENCES camera.devices(id) ON DELETE CASCADE,
  firmware_id UUID NOT NULL REFERENCES camera.firmwares(id) ON DELETE CASCADE,
  from_version TEXT,  -- 이전 버전
  to_version TEXT NOT NULL,  -- 목표 버전
  status TEXT NOT NULL CHECK (status IN (
    'pending',      -- 대기 중
    'downloading',  -- 다운로드 중
    'downloaded',   -- 다운로드 완료
    'installing',   -- 설치 중
    'verifying',    -- 검증 중
    'completed',    -- 완료
    'failed',       -- 실패
    'rolled_back'   -- 롤백됨
  )),
  progress_percent INTEGER DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  error_code TEXT,
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  download_url TEXT,
  checksum_verified BOOLEAN DEFAULT FALSE,
  backup_created BOOLEAN DEFAULT FALSE,
  backup_path TEXT,
  initiated_by UUID,  -- 업데이트를 시작한 사용자
  scheduled_at TIMESTAMP WITH TIME ZONE,  -- 예약 업데이트
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_firmware_updates_device_id ON camera.firmware_updates(device_id);
CREATE INDEX idx_firmware_updates_status ON camera.firmware_updates(status);
CREATE INDEX idx_firmware_updates_scheduled_at ON camera.firmware_updates(scheduled_at);
```

---

## 🔧 API 설계

### 1. 펌웨어 관리 API

#### 1.1 펌웨어 등록
```http
POST /camera/firmwares

{
  "model_id": "uuid",
  "version": "2.840.0000000.39.R",
  "build_number": "build-20240115",
  "release_date": "2024-01-15",
  "file_size_bytes": 52428800,  // 50MB
  "checksum_md5": "d41d8cd98f00b204e9800998ecf8427e",
  "checksum_sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "download_url": "https://firmware.sololite.com/dahua/IPC-HFW4841T-ZAS/v2.840.39.R.bin",
  "is_stable": true,
  "is_latest": true,
  "release_notes": "- 보안 패치\n- 성능 개선\n- 버그 수정",
  "compatibility_matrix": {
    "min_hardware_version": "1.0",
    "supported_models": ["DH-IPC-HFW4841T-ZAS", "DH-IPC-HFW4841R-ZAS"]
  },
  "installation_instructions": "1. 카메라 재부팅\n2. 자동 설치\n3. 검증"
}

Response 201:
{
  "success": true,
  "data": {
    "id": "firmware-uuid",
    "model_id": "uuid",
    "version": "2.840.0000000.39.R",
    "is_latest": true,
    "created_at": "2025-10-10T14:00:00Z"
  }
}
```

#### 1.2 모델별 펌웨어 목록
```http
GET /camera/models/:modelId/firmwares?stable_only=true&latest=true

Response 200:
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "version": "2.840.0000000.39.R",
      "build_number": "build-20240115",
      "release_date": "2024-01-15",
      "file_size_mb": 50,
      "is_stable": true,
      "is_latest": true,
      "release_notes": "보안 패치 및 성능 개선",
      "created_at": "2025-10-10T14:00:00Z"
    }
  ]
}
```

#### 1.3 펌웨어 상세 조회
```http
GET /camera/firmwares/:id

Response 200:
{
  "success": true,
  "data": {
    "id": "uuid",
    "model_id": "uuid",
    "model": {
      "vendor": "Dahua",
      "model_code": "DH-IPC-HFW4841T-ZAS"
    },
    "version": "2.840.0000000.39.R",
    "build_number": "build-20240115",
    "release_date": "2024-01-15",
    "file_size_bytes": 52428800,
    "checksum_md5": "...",
    "checksum_sha256": "...",
    "download_url": "https://...",
    "is_stable": true,
    "is_latest": true,
    "release_notes": "...",
    "compatibility_matrix": {},
    "installation_instructions": "...",
    "devices_count": 15,  // 이 펌웨어를 사용 중인 디바이스 수
    "created_at": "2025-10-10T14:00:00Z"
  }
}
```

#### 1.4 최신 버전으로 설정
```http
PUT /camera/firmwares/:id/mark-latest

Response 200:
{
  "success": true,
  "message": "Firmware marked as latest version"
}
```

---

### 2. 펌웨어 업데이트 API

#### 2.1 단일 디바이스 업데이트
```http
POST /camera/devices/:deviceId/firmware-update

{
  "firmware_id": "uuid",  // 특정 펌웨어로 업데이트
  // OR
  "target_version": "2.840.0000000.39.R",  // 버전으로 지정
  // OR
  "update_to_latest": true,  // 최신 버전으로 업데이트
  
  "scheduled_at": "2025-10-11T02:00:00Z",  // optional: 예약 업데이트
  "force": false,  // 강제 업데이트 (다운그레이드 허용)
  "backup_first": true,  // 업데이트 전 백업 생성
  "auto_rollback": true  // 실패 시 자동 롤백
}

Response 202:
{
  "success": true,
  "data": {
    "update_id": "update-uuid",
    "device_id": "uuid",
    "from_version": "2.800.0000000.30.R",
    "to_version": "2.840.0000000.39.R",
    "status": "pending",
    "scheduled_at": "2025-10-11T02:00:00Z",
    "estimated_duration_minutes": 10
  }
}
```

#### 2.2 일괄 업데이트 (여러 디바이스)
```http
POST /camera/firmware-updates/batch

{
  "device_ids": ["uuid1", "uuid2", "uuid3"],
  "firmware_id": "uuid",
  "scheduled_at": "2025-10-11T02:00:00Z",
  "stagger_interval_minutes": 5,  // 5분 간격으로 순차 업데이트
  "backup_first": true,
  "auto_rollback": true
}

Response 202:
{
  "success": true,
  "data": {
    "batch_id": "batch-uuid",
    "total_devices": 3,
    "updates": [
      {
        "update_id": "uuid1",
        "device_id": "uuid1",
        "scheduled_at": "2025-10-11T02:00:00Z"
      },
      {
        "update_id": "uuid2",
        "device_id": "uuid2",
        "scheduled_at": "2025-10-11T02:05:00Z"
      },
      {
        "update_id": "uuid3",
        "device_id": "uuid3",
        "scheduled_at": "2025-10-11T02:10:00Z"
      }
    ]
  }
}
```

#### 2.3 업데이트 상태 조회
```http
GET /camera/firmware-updates/:updateId

Response 200:
{
  "success": true,
  "data": {
    "id": "uuid",
    "device_id": "uuid",
    "device_name": "메인 입구 카메라",
    "firmware_id": "uuid",
    "from_version": "2.800.0000000.30.R",
    "to_version": "2.840.0000000.39.R",
    "status": "installing",
    "progress_percent": 45,
    "started_at": "2025-10-11T02:00:00Z",
    "estimated_completion": "2025-10-11T02:10:00Z",
    "checksum_verified": true,
    "backup_created": true,
    "metadata": {
      "download_speed_mbps": 10,
      "current_step": "Installing firmware",
      "steps_completed": 3,
      "total_steps": 6
    },
    "created_at": "2025-10-11T01:55:00Z",
    "updated_at": "2025-10-11T02:04:30Z"
  }
}
```

#### 2.4 디바이스별 업데이트 이력
```http
GET /camera/devices/:deviceId/firmware-updates?limit=10

Response 200:
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "from_version": "2.800.0000000.30.R",
      "to_version": "2.840.0000000.39.R",
      "status": "completed",
      "started_at": "2025-10-10T02:00:00Z",
      "completed_at": "2025-10-10T02:08:30Z",
      "duration_seconds": 510
    },
    {
      "id": "uuid",
      "from_version": "2.750.0000000.25.R",
      "to_version": "2.800.0000000.30.R",
      "status": "completed",
      "started_at": "2025-09-15T02:00:00Z",
      "completed_at": "2025-09-15T02:09:00Z",
      "duration_seconds": 540
    }
  ]
}
```

#### 2.5 업데이트 취소
```http
POST /camera/firmware-updates/:updateId/cancel

Response 200:
{
  "success": true,
  "message": "Firmware update cancelled",
  "data": {
    "id": "uuid",
    "status": "cancelled",
    "cancelled_at": "2025-10-11T01:58:00Z"
  }
}
```

#### 2.6 실패한 업데이트 재시도
```http
POST /camera/firmware-updates/:updateId/retry

Response 202:
{
  "success": true,
  "data": {
    "id": "uuid",
    "status": "pending",
    "retry_count": 1,
    "max_retries": 3
  }
}
```

#### 2.7 롤백 (이전 버전으로 복구)
```http
POST /camera/firmware-updates/:updateId/rollback

Response 202:
{
  "success": true,
  "data": {
    "rollback_update_id": "new-uuid",
    "original_update_id": "uuid",
    "target_version": "2.800.0000000.30.R",  // 이전 버전
    "status": "pending"
  }
}
```

---

### 3. 대시보드 & 모니터링 API

#### 3.1 전체 펌웨어 업데이트 현황
```http
GET /camera/firmware-updates/dashboard?status=in_progress

Response 200:
{
  "success": true,
  "data": {
    "summary": {
      "total_updates": 25,
      "pending": 5,
      "in_progress": 8,
      "completed": 10,
      "failed": 2
    },
    "updates": [
      {
        "id": "uuid",
        "device_name": "메인 입구 카메라",
        "status": "installing",
        "progress_percent": 65,
        "started_at": "2025-10-11T02:00:00Z"
      }
    ]
  }
}
```

#### 3.2 펌웨어 버전 분포
```http
GET /camera/firmwares/distribution?model_id={uuid}

Response 200:
{
  "success": true,
  "data": {
    "model": "DH-IPC-HFW4841T-ZAS",
    "latest_version": "2.840.0000000.39.R",
    "distributions": [
      {
        "version": "2.840.0000000.39.R",
        "device_count": 45,
        "percentage": 75
      },
      {
        "version": "2.800.0000000.30.R",
        "device_count": 10,
        "percentage": 16.7
      },
      {
        "version": "2.750.0000000.25.R",
        "device_count": 5,
        "percentage": 8.3
      }
    ],
    "outdated_count": 15,
    "up_to_date_count": 45
  }
}
```

#### 3.3 업데이트 가능한 디바이스 목록
```http
GET /camera/devices/update-available

Response 200:
{
  "success": true,
  "data": [
    {
      "device_id": "uuid",
      "device_name": "주차장 카메라",
      "current_version": "2.800.0000000.30.R",
      "latest_version": "2.840.0000000.39.R",
      "release_date": "2024-01-15",
      "is_critical": false,
      "release_notes_summary": "보안 패치 및 성능 개선"
    }
  ]
}
```

---

## 📦 DTO 설계

```typescript
// dto/firmware.dto.ts

export class CreateFirmwareDto {
  @IsUUID()
  model_id: string;

  @IsString()
  @IsNotEmpty()
  version: string;

  @IsString()
  @IsOptional()
  build_number?: string;

  @IsDateString()
  release_date: string;

  @IsNumber()
  @Min(0)
  file_size_bytes: number;

  @IsString()
  @IsOptional()
  checksum_md5?: string;

  @IsString()
  @IsOptional()
  checksum_sha256?: string;

  @IsUrl()
  @IsOptional()
  download_url?: string;

  @IsBoolean()
  @IsOptional()
  is_stable?: boolean;

  @IsBoolean()
  @IsOptional()
  is_latest?: boolean;

  @IsString()
  @IsOptional()
  release_notes?: string;

  @IsObject()
  @IsOptional()
  compatibility_matrix?: any;

  @IsString()
  @IsOptional()
  installation_instructions?: string;
}

export class UpdateFirmwareDto {
  @IsUUID()
  @IsOptional()
  firmware_id?: string;

  @IsString()
  @IsOptional()
  target_version?: string;

  @IsBoolean()
  @IsOptional()
  update_to_latest?: boolean;

  @IsDateString()
  @IsOptional()
  scheduled_at?: string;

  @IsBoolean()
  @IsOptional()
  force?: boolean;

  @IsBoolean()
  @IsOptional()
  backup_first?: boolean;

  @IsBoolean()
  @IsOptional()
  auto_rollback?: boolean;
}

export class BatchUpdateDto {
  @IsArray()
  @IsUUID('4', { each: true })
  device_ids: string[];

  @IsUUID()
  firmware_id: string;

  @IsDateString()
  @IsOptional()
  scheduled_at?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  stagger_interval_minutes?: number;

  @IsBoolean()
  @IsOptional()
  backup_first?: boolean;

  @IsBoolean()
  @IsOptional()
  auto_rollback?: boolean;
}
```

---

## 🔧 서비스 레이어

```typescript
// services/firmware.service.ts

@Injectable()
export class FirmwareService {
  constructor(
    @InjectRepository(Firmware, 'write')
    private firmwareRepo: Repository<Firmware>,
    @InjectRepository(FirmwareUpdate, 'write')
    private updateRepo: Repository<FirmwareUpdate>,
    @InjectRepository(Device, 'read')
    private deviceReadRepo: Repository<Device>,
    private readonly cameraHttpService: CameraHttpService,  // 카메라 HTTP API
    private readonly fileStorageService: FileStorageService,
    private readonly auditService: AuditService,
  ) {}

  async createFirmware(dto: CreateFirmwareDto): Promise<Firmware> {
    // 1. 동일 버전 중복 체크
    const existing = await this.firmwareRepo.findOne({
      where: {
        model_id: dto.model_id,
        version: dto.version,
      },
    });

    if (existing) {
      throw new ConflictException('Firmware version already exists');
    }

    // 2. is_latest = true인 경우 다른 펌웨어들을 false로 변경
    if (dto.is_latest) {
      await this.firmwareRepo.update(
        { model_id: dto.model_id, is_latest: true },
        { is_latest: false },
      );
    }

    // 3. 펌웨어 생성
    const firmware = this.firmwareRepo.create(dto);
    const saved = await this.firmwareRepo.save(firmware);

    // 4. 감사 로그
    await this.auditService.log({
      entity_type: 'firmware',
      entity_id: saved.id,
      action: 'create',
      new_values: saved,
    });

    return saved;
  }

  async updateDevice(
    deviceId: string,
    dto: UpdateFirmwareDto,
    userId?: string,
  ): Promise<FirmwareUpdate> {
    // 1. 디바이스 조회
    const device = await this.deviceReadRepo.findOne({
      where: { id: deviceId },
      relations: ['model'],
    });

    if (!device) {
      throw new NotFoundException('Device not found');
    }

    // 2. 타겟 펌웨어 결정
    let targetFirmware: Firmware;

    if (dto.firmware_id) {
      targetFirmware = await this.firmwareRepo.findOne({
        where: { id: dto.firmware_id },
      });
    } else if (dto.target_version) {
      targetFirmware = await this.firmwareRepo.findOne({
        where: {
          model_id: device.model_id,
          version: dto.target_version,
        },
      });
    } else if (dto.update_to_latest) {
      targetFirmware = await this.firmwareRepo.findOne({
        where: {
          model_id: device.model_id,
          is_latest: true,
        },
      });
    }

    if (!targetFirmware) {
      throw new NotFoundException('Target firmware not found');
    }

    // 3. 호환성 검증
    await this.validateCompatibility(device, targetFirmware);

    // 4. 업데이트 레코드 생성
    const update = this.updateRepo.create({
      device_id: deviceId,
      firmware_id: targetFirmware.id,
      from_version: device.firmware_version || 'unknown',
      to_version: targetFirmware.version,
      status: dto.scheduled_at ? 'pending' : 'downloading',
      scheduled_at: dto.scheduled_at ? new Date(dto.scheduled_at) : null,
      initiated_by: userId,
      download_url: targetFirmware.download_url,
      metadata: {
        backup_first: dto.backup_first ?? true,
        auto_rollback: dto.auto_rollback ?? true,
      },
    });

    const saved = await this.updateRepo.save(update);

    // 5. 즉시 업데이트인 경우 백그라운드 작업 시작
    if (!dto.scheduled_at) {
      this.executeUpdate(saved.id).catch(err => {
        this.logger.error('Update execution failed', err);
      });
    }

    return saved;
  }

  private async executeUpdate(updateId: string): Promise<void> {
    const update = await this.updateRepo.findOne({
      where: { id: updateId },
      relations: ['device', 'firmware'],
    });

    try {
      // 1. 다운로드
      await this.updateStatus(updateId, 'downloading', 0);
      const firmwareFile = await this.downloadFirmware(
        update.download_url,
        (progress) => this.updateProgress(updateId, progress),
      );

      // 2. 체크섬 검증
      await this.updateStatus(updateId, 'downloaded', 100);
      const verified = await this.verifyChecksum(
        firmwareFile,
        update.firmware.checksum_sha256,
      );

      if (!verified) {
        throw new Error('Checksum verification failed');
      }

      update.checksum_verified = true;
      await this.updateRepo.save(update);

      // 3. 백업 (옵션)
      if (update.metadata.backup_first) {
        await this.updateStatus(updateId, 'backing_up', 0);
        const backupPath = await this.createBackup(update.device);
        update.backup_created = true;
        update.backup_path = backupPath;
        await this.updateRepo.save(update);
      }

      // 4. 설치
      await this.updateStatus(updateId, 'installing', 0);
      await this.installFirmware(update.device, firmwareFile, (progress) =>
        this.updateProgress(updateId, progress),
      );

      // 5. 검증
      await this.updateStatus(updateId, 'verifying', 0);
      await this.verifyInstallation(update.device, update.to_version);

      // 6. 완료
      update.status = 'completed';
      update.progress_percent = 100;
      update.completed_at = new Date();
      await this.updateRepo.save(update);

      // 7. 디바이스 펌웨어 버전 업데이트
      await this.deviceRepo.update(update.device_id, {
        firmware_version: update.to_version,
      });

    } catch (error) {
      update.status = 'failed';
      update.error_message = error.message;
      await this.updateRepo.save(update);

      // 자동 롤백
      if (update.metadata.auto_rollback && update.backup_created) {
        await this.rollback(updateId);
      }
    }
  }

  private async downloadFirmware(
    url: string,
    onProgress: (percent: number) => void,
  ): Promise<Buffer> {
    // 실제 다운로드 구현
    // axios나 node-fetch 사용
    return Buffer.from('firmware-data');
  }

  private async installFirmware(
    device: Device,
    firmwareFile: Buffer,
    onProgress: (percent: number) => void,
  ): Promise<void> {
    // 카메라 HTTP API를 통한 펌웨어 설치
    await this.cameraHttpService.uploadFirmware(
      device.network_interface?.ip_address,
      device.credential_username,
      device.credential_password,
      firmwareFile,
      onProgress,
    );
  }

  private async verifyChecksum(
    file: Buffer,
    expectedSha256: string,
  ): Promise<boolean> {
    const crypto = require('crypto');
    const hash = crypto.createHash('sha256').update(file).digest('hex');
    return hash === expectedSha256;
  }

  private async rollback(updateId: string): Promise<void> {
    const update = await this.updateRepo.findOne({
      where: { id: updateId },
    });

    if (!update.backup_created) {
      throw new Error('No backup available for rollback');
    }

    // 백업에서 복원
    const rollbackUpdate = this.updateRepo.create({
      device_id: update.device_id,
      firmware_id: update.firmware_id,  // 원래 펌웨어 ID 찾아야 함
      from_version: update.to_version,
      to_version: update.from_version,
      status: 'installing',
      metadata: { is_rollback: true, original_update_id: updateId },
    });

    await this.updateRepo.save(rollbackUpdate);
    await this.executeUpdate(rollbackUpdate.id);

    update.status = 'rolled_back';
    await this.updateRepo.save(update);
  }

  async batchUpdate(dto: BatchUpdateDto): Promise<FirmwareUpdate[]> {
    const updates: FirmwareUpdate[] = [];
    const intervalMs = (dto.stagger_interval_minutes || 0) * 60 * 1000;

    for (let i = 0; i < dto.device_ids.length; i++) {
      const scheduledAt = dto.scheduled_at
        ? new Date(new Date(dto.scheduled_at).getTime() + i * intervalMs)
        : null;

      const update = await this.updateDevice(
        dto.device_ids[i],
        {
          firmware_id: dto.firmware_id,
          scheduled_at: scheduledAt?.toISOString(),
          backup_first: dto.backup_first,
          auto_rollback: dto.auto_rollback,
        },
      );

      updates.push(update);
    }

    return updates;
  }
}
```

---

## 🎯 컨트롤러

```typescript
// controllers/firmware.controller.ts

@ApiTags('Firmware Management')
@Controller('camera/firmwares')
export class FirmwareController {
  constructor(private readonly firmwareService: FirmwareService) {}

  @Post()
  @ApiOperation({ summary: '펌웨어 등록' })
  async createFirmware(@Body() dto: CreateFirmwareDto) {
    const firmware = await this.firmwareService.createFirmware(dto);
    return { success: true, data: firmware };
  }

  @Get('models/:modelId/firmwares')
  @ApiOperation({ summary: '모델별 펌웨어 목록' })
  async listFirmwares(
    @Param('modelId') modelId: string,
    @Query('stable_only') stableOnly?: boolean,
    @Query('latest') latest?: boolean,
  ) {
    const firmwares = await this.firmwareService.listByModel(
      modelId,
      stableOnly,
      latest,
    );
    return { success: true, data: firmwares };
  }

  @Post('devices/:deviceId/update')
  @ApiOperation({ summary: '디바이스 펌웨어 업데이트' })
  async updateDevice(
    @Param('deviceId') deviceId: string,
    @Body() dto: UpdateFirmwareDto,
    @CurrentUser() user: any,
  ) {
    const update = await this.firmwareService.updateDevice(
      deviceId,
      dto,
      user?.id,
    );
    return { success: true, data: update };
  }

  @Post('batch-update')
  @ApiOperation({ summary: '일괄 펌웨어 업데이트' })
  async batchUpdate(@Body() dto: BatchUpdateDto) {
    const updates = await this.firmwareService.batchUpdate(dto);
    return {
      success: true,
      data: {
        total: updates.length,
        updates,
      },
    };
  }

  @Get('updates/:updateId')
  @ApiOperation({ summary: '업데이트 상태 조회' })
  async getUpdateStatus(@Param('updateId') updateId: string) {
    const update = await this.firmwareService.getUpdateStatus(updateId);
    return { success: true, data: update };
  }

  @Post('updates/:updateId/cancel')
  @ApiOperation({ summary: '업데이트 취소' })
  async cancelUpdate(@Param('updateId') updateId: string) {
    await this.firmwareService.cancelUpdate(updateId);
    return { success: true, message: 'Update cancelled' };
  }

  @Post('updates/:updateId/rollback')
  @ApiOperation({ summary: '롤백 (이전 버전으로 복구)' })
  async rollback(@Param('updateId') updateId: string) {
    const rollbackUpdate = await this.firmwareService.rollback(updateId);
    return { success: true, data: rollbackUpdate };
  }

  @Get('dashboard')
  @ApiOperation({ summary: '펌웨어 업데이트 대시보드' })
  async getDashboard(@Query('status') status?: string) {
    const dashboard = await this.firmwareService.getDashboard(status);
    return { success: true, data: dashboard };
  }
}
```

---

## 🔄 업데이트 프로세스 플로우

```
1. 준비 단계
   ├─ 타겟 펌웨어 결정
   ├─ 호환성 검증
   └─ 업데이트 레코드 생성

2. 다운로드 (downloading)
   ├─ 펌웨어 파일 다운로드
   ├─ 진행률 업데이트 (0-100%)
   └─ 완료 → downloaded

3. 검증 (downloaded → verifying)
   ├─ 체크섬 검증 (SHA256)
   ├─ 파일 무결성 확인
   └─ 완료 → verified

4. 백업 (optional)
   ├─ 현재 펌웨어 백업
   ├─ 백업 경로 저장
   └─ backup_created = true

5. 설치 (installing)
   ├─ 카메라 API 호출
   ├─ 펌웨어 업로드
   ├─ 진행률 업데이트
   └─ 카메라 재부팅

6. 검증 (verifying)
   ├─ 카메라 온라인 확인
   ├─ 펌웨어 버전 확인
   └─ 완료 → completed

7. 완료 또는 롤백
   ├─ 성공: status = completed
   └─ 실패: status = failed → rollback
```

---

## 📊 구현 우선순위

### Phase 1: 기본 펌웨어 관리 (1일)
- [ ] Firmware 엔티티 활용
- [ ] 펌웨어 등록 API
- [ ] 펌웨어 조회 API

### Phase 2: FirmwareUpdate 테이블 생성 (0.5일)
- [ ] 마이그레이션 파일 작성
- [ ] 엔티티 생성

### Phase 3: 단일 디바이스 업데이트 (2-3일)
- [ ] 업데이트 시작 API
- [ ] 다운로드 로직
- [ ] 체크섬 검증
- [ ] 카메라 API 연동

### Phase 4: 상태 추적 & 모니터링 (1-2일)
- [ ] 업데이트 상태 조회 API
- [ ] 진행률 업데이트
- [ ] WebSocket 실시간 알림

### Phase 5: 고급 기능 (2-3일)
- [ ] 백업 & 롤백
- [ ] 일괄 업데이트
- [ ] 예약 업데이트
- [ ] 대시보드 API

---

**작성일**: 2025-10-10  
**작성자**: AI Assistant  
**예상 구현 기간**: 6-9일

