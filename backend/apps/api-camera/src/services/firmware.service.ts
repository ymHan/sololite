import { Injectable, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Firmware,
  FirmwareUpdate,
  Device,
  Model,
  NetworkInterface,
} from '@libs/entities/camera-service';
import { CreateFirmwareDto, UpdateFirmwareDto, BatchUpdateDto } from '../dto/firmware.dto';
import { FirmwareUpdateStatus } from '@libs/entities/camera-service';
import { CameraHttpService } from './camera-http.service';
import axios from 'axios';
import * as crypto from 'crypto';

@Injectable()
export class FirmwareService {
  private readonly logger = new Logger(FirmwareService.name);

  constructor(
    @InjectRepository(Firmware, 'write')
    private readonly firmwareRepo: Repository<Firmware>,
    @InjectRepository(Firmware, 'read')
    private readonly firmwareReadRepo: Repository<Firmware>,

    @InjectRepository(FirmwareUpdate, 'write')
    private readonly updateRepo: Repository<FirmwareUpdate>,
    @InjectRepository(FirmwareUpdate, 'read')
    private readonly updateReadRepo: Repository<FirmwareUpdate>,

    @InjectRepository(Device, 'read')
    private readonly deviceReadRepo: Repository<Device>,
    @InjectRepository(Device, 'write')
    private readonly deviceRepo: Repository<Device>,

    @InjectRepository(Model, 'read')
    private readonly modelReadRepo: Repository<Model>,

    @InjectRepository(NetworkInterface, 'read')
    private readonly networkInterfaceReadRepo: Repository<NetworkInterface>,

    private readonly cameraHttpService: CameraHttpService,
  ) {}

  // =====================================================================
  // Firmware Management
  // =====================================================================

  /**
   * 펌웨어 등록
   */
  async createFirmware(dto: CreateFirmwareDto): Promise<Firmware> {
    this.logger.log(`Creating firmware: ${dto.version} for model: ${dto.model_id}`);

    // 1. 모델 존재 확인
    const model = await this.modelReadRepo.findOne({
      where: { id: dto.model_id },
    });

    if (!model) {
      throw new NotFoundException('Model not found');
    }

    // 2. 동일 버전 중복 체크
    const existing = await this.firmwareReadRepo.findOne({
      where: {
        modelId: dto.model_id,
        version: dto.version,
      },
    });

    if (existing) {
      throw new ConflictException('Firmware version already exists for this model');
    }

    // 3. is_latest = true인 경우 다른 펌웨어들을 false로 변경
    if (dto.is_latest) {
      await this.firmwareRepo.update(
        { modelId: dto.model_id, isLatest: true },
        { isLatest: false },
      );
    }

    // 4. 펌웨어 생성
    const firmware = this.firmwareRepo.create({
      modelId: dto.model_id,
      version: dto.version,
      buildNumber: dto.build_number,
      releaseDate: new Date(dto.release_date),
      fileSizeBytes: dto.file_size_bytes,
      checksumMd5: dto.checksum_md5,
      checksumSha256: dto.checksum_sha256,
      downloadUrl: dto.download_url,
      isStable: dto.is_stable ?? true,
      isLatest: dto.is_latest ?? false,
      releaseNotes: dto.release_notes,
      compatibilityMatrix: dto.compatibility_matrix,
      installationInstructions: dto.installation_instructions,
    });

    const saved = await this.firmwareRepo.save(firmware);

    this.logger.log(`Firmware created successfully: ${saved.id}`);
    return saved;
  }

  /**
   * 모델별 펌웨어 목록 조회
   */
  async listByModel(modelId: string, stableOnly?: boolean, latest?: boolean): Promise<Firmware[]> {
    const query = this.firmwareReadRepo
      .createQueryBuilder('firmware')
      .where('firmware.model_id = :modelId', { modelId })
      .andWhere('firmware.deleted_at IS NULL');

    if (stableOnly) {
      query.andWhere('firmware.is_stable = true');
    }

    if (latest) {
      query.andWhere('firmware.is_latest = true');
    }

    query.orderBy('firmware.release_date', 'DESC');

    return await query.getMany();
  }

  /**
   * 펌웨어 상세 조회
   */
  async getFirmware(id: string): Promise<Firmware> {
    const firmware = await this.firmwareReadRepo.findOne({
      where: { id },
      relations: ['model'],
    });

    if (!firmware) {
      throw new NotFoundException('Firmware not found');
    }

    return firmware;
  }

  /**
   * 최신 버전으로 설정
   */
  async markAsLatest(id: string): Promise<Firmware> {
    const firmware = await this.firmwareRepo.findOne({
      where: { id },
    });

    if (!firmware) {
      throw new NotFoundException('Firmware not found');
    }

    // 같은 모델의 다른 펌웨어들을 false로 변경
    await this.firmwareRepo.update(
      { modelId: firmware.modelId, isLatest: true },
      { isLatest: false },
    );

    // 현재 펌웨어를 최신으로 설정
    firmware.isLatest = true;
    return await this.firmwareRepo.save(firmware);
  }

  /**
   * 펌웨어 버전 분포 조회
   */
  async getDistribution(modelId?: string): Promise<any> {
    const query = this.deviceReadRepo
      .createQueryBuilder('device')
      .select('device.firmware_version', 'version')
      .addSelect('COUNT(*)', 'device_count')
      .where('device.deleted_at IS NULL')
      .groupBy('device.firmware_version');

    if (modelId) {
      query.andWhere('device.model_id = :modelId', { modelId });
    }

    const distributions = await query.getRawMany();

    const total = distributions.reduce((sum, d) => sum + parseInt(d.device_count), 0);

    return {
      distributions: distributions.map((d) => ({
        version: d.version,
        device_count: parseInt(d.device_count),
        percentage: total > 0 ? (parseInt(d.device_count) / total) * 100 : 0,
      })),
      total_devices: total,
    };
  }

  // =====================================================================
  // Firmware Update Management
  // =====================================================================

  /**
   * 디바이스 펌웨어 업데이트
   */
  async updateDevice(
    deviceId: string,
    dto: UpdateFirmwareDto,
    userId?: string,
  ): Promise<FirmwareUpdate> {
    this.logger.log(`Starting firmware update for device: ${deviceId}`);

    // 1. 디바이스 조회
    const device = await this.deviceReadRepo.findOne({
      where: { id: deviceId },
    });

    if (!device) {
      throw new NotFoundException('Device not found');
    }

    // 2. 타겟 펌웨어 결정
    let targetFirmware: Firmware | null = null;

    if (dto.firmware_id) {
      targetFirmware = await this.firmwareReadRepo.findOne({
        where: { id: dto.firmware_id },
      });
    } else if (dto.target_version) {
      targetFirmware = await this.firmwareReadRepo.findOne({
        where: {
          modelId: device.modelId,
          version: dto.target_version,
        },
      });
    } else if (dto.update_to_latest) {
      targetFirmware = await this.firmwareReadRepo.findOne({
        where: {
          modelId: device.modelId,
          isLatest: true,
        },
      });
    }

    if (!targetFirmware) {
      throw new NotFoundException('Target firmware not found');
    }

    // 3. 업데이트 레코드 생성
    const firmwareVersion: string =
      device.meta && typeof device.meta === 'object' && 'firmware_version' in device.meta
        ? String(device.meta['firmware_version'])
        : 'unknown';

    const update = this.updateRepo.create({
      deviceId,
      firmwareId: targetFirmware.id,
      fromVersion: firmwareVersion,
      toVersion: targetFirmware.version,
      status: dto.scheduled_at ? FirmwareUpdateStatus.PENDING : FirmwareUpdateStatus.DOWNLOADING,
      scheduledAt: dto.scheduled_at ? new Date(dto.scheduled_at) : null,
      initiatedBy: userId || null,
      downloadUrl: targetFirmware.downloadUrl || null,
      metadata: {
        backup_first: dto.backup_first ?? true,
        auto_rollback: dto.auto_rollback ?? true,
        force: dto.force ?? false,
      },
    } as any);

    const saved = (await this.updateRepo.save(update)) as unknown as FirmwareUpdate;

    this.logger.log(`Firmware update created: ${saved.id}`);

    // 4. 즉시 업데이트인 경우 백그라운드 작업 시작
    if (!dto.scheduled_at) {
      this.executeUpdate(saved.id).catch((err) => {
        this.logger.error('Update execution failed', err);
      });
    }

    return saved;
  }

  /**
   * 일괄 업데이트
   */
  async batchUpdate(dto: BatchUpdateDto, userId?: string): Promise<FirmwareUpdate[]> {
    const updates: FirmwareUpdate[] = [];
    const intervalMs = (dto.stagger_interval_minutes || 0) * 60 * 1000;

    for (let i = 0; i < dto.device_ids.length; i++) {
      const scheduledAt = dto.scheduled_at
        ? new Date(new Date(dto.scheduled_at).getTime() + i * intervalMs)
        : null;

      try {
        const update = await this.updateDevice(
          dto.device_ids[i],
          {
            firmware_id: dto.firmware_id,
            scheduled_at: scheduledAt?.toISOString(),
            backup_first: dto.backup_first,
            auto_rollback: dto.auto_rollback,
          },
          userId,
        );

        updates.push(update);
      } catch (error) {
        this.logger.error(`Failed to create update for device ${dto.device_ids[i]}`, error);
      }
    }

    return updates;
  }

  /**
   * 업데이트 상태 조회
   */
  async getUpdateStatus(updateId: string): Promise<FirmwareUpdate> {
    const update = await this.updateReadRepo.findOne({
      where: { id: updateId },
      relations: ['device', 'firmware'],
    });

    if (!update) {
      throw new NotFoundException('Update not found');
    }

    return update;
  }

  /**
   * 디바이스별 업데이트 이력
   */
  async getUpdateHistory(deviceId: string, limit: number = 10): Promise<FirmwareUpdate[]> {
    return await this.updateReadRepo.find({
      where: { deviceId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  /**
   * 업데이트 실행 (백그라운드)
   */
  private async executeUpdate(updateId: string): Promise<void> {
    this.logger.log(`Executing update: ${updateId}`);

    const update = await this.updateRepo.findOne({
      where: { id: updateId },
      relations: ['device', 'firmware'],
    });

    if (!update) {
      this.logger.error(`Update not found: ${updateId}`);
      return;
    }

    try {
      // 1. 다운로드
      this.logger.log(`[${updateId}] Phase 1: Downloading firmware`);
      await this.updateStatus(updateId, FirmwareUpdateStatus.DOWNLOADING, 0);

      const firmwareBuffer = await this.downloadFirmware(update.downloadUrl || '', (progress) =>
        this.updateProgress(updateId, progress),
      );

      // 2. 체크섬 검증
      this.logger.log(`[${updateId}] Phase 2: Verifying checksum`);
      await this.updateStatus(updateId, FirmwareUpdateStatus.DOWNLOADED, 100);

      const verified = await this.verifyChecksum(
        firmwareBuffer,
        update.firmware.checksumSha256 || '',
      );

      if (!verified) {
        throw new Error('Checksum verification failed');
      }

      await this.updateRepo.update(updateId, { checksumVerified: true });

      // 3. 디바이스 네트워크 정보 조회
      const networkInterface = await this.networkInterfaceReadRepo.findOne({
        where: { deviceId: update.device.id, isPrimary: true },
      });

      if (!networkInterface || !networkInterface.ipAddress) {
        throw new Error('Device network interface not found');
      }

      const deviceIp = networkInterface.ipAddress;
      const devicePort = 80; // 기본 HTTP 포트

      // 4. 설치
      this.logger.log(`[${updateId}] Phase 3: Installing firmware`);
      await this.updateStatus(updateId, FirmwareUpdateStatus.INSTALLING, 0);

      await this.cameraHttpService.uploadFirmware(
        deviceIp,
        devicePort,
        update.device.credentialUsername || 'admin',
        update.device.credentialPassword || '',
        firmwareBuffer,
        (progress) => this.updateProgress(updateId, progress),
      );

      // 5. 카메라 재부팅
      this.logger.log(`[${updateId}] Rebooting camera...`);
      await this.cameraHttpService.reboot(
        deviceIp,
        devicePort,
        update.device.credentialUsername || 'admin',
        update.device.credentialPassword || '',
      );

      // 6. 재부팅 대기 (60초)
      this.logger.log(`[${updateId}] Waiting for camera to reboot...`);
      await this.sleep(60000);

      // 7. 검증
      this.logger.log(`[${updateId}] Phase 4: Verifying installation`);
      await this.updateStatus(updateId, FirmwareUpdateStatus.VERIFYING, 0);

      const newVersion = await this.verifyInstallation(
        deviceIp,
        devicePort,
        update.device.credentialUsername || 'admin',
        update.device.credentialPassword || '',
        update.toVersion,
      );

      // 8. 완료
      this.logger.log(`[${updateId}] Firmware update completed successfully`);
      await this.updateRepo.update(updateId, {
        status: FirmwareUpdateStatus.COMPLETED,
        progressPercent: 100,
        completedAt: new Date(),
      });

      // 9. 디바이스 펌웨어 버전 업데이트
      await this.deviceRepo.update(update.device.id, {
        meta: {
          ...update.device.meta,
          firmware_version: newVersion,
        },
      });

      this.logger.log(`[${updateId}] Device firmware version updated to ${newVersion}`);
    } catch (error) {
      this.logger.error(
        `[${updateId}] Update failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );

      await this.updateRepo.update(updateId, {
        status: FirmwareUpdateStatus.FAILED,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        errorCode: 'UPDATE_FAILED',
      });

      // 자동 롤백 (Phase 5에서 구현)
      // if (update.metadata.auto_rollback && update.backupCreated) {
      //   await this.rollback(updateId);
      // }
    }
  }

  /**
   * 상태 업데이트
   */
  private async updateStatus(
    updateId: string,
    status: FirmwareUpdateStatus,
    progress: number,
  ): Promise<void> {
    await this.updateRepo.update(updateId, {
      status,
      progressPercent: progress,
      ...(status === FirmwareUpdateStatus.DOWNLOADING && { startedAt: new Date() }),
    });
  }

  /**
   * 진행률 업데이트
   */
  private async updateProgress(updateId: string, progress: number): Promise<void> {
    await this.updateRepo.update(updateId, { progressPercent: progress });
  }

  /**
   * 펌웨어 다운로드
   */
  private async downloadFirmware(
    url: string,
    onProgress: (percent: number) => void,
  ): Promise<Buffer> {
    this.logger.log(`Downloading firmware from: ${url}`);

    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      onDownloadProgress: (progressEvent) => {
        if (progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      },
    });

    return Buffer.from(response.data);
  }

  /**
   * 체크섬 검증
   */
  private async verifyChecksum(file: Buffer, expectedSha256: string): Promise<boolean> {
    if (!expectedSha256) {
      this.logger.warn('No checksum provided, skipping verification');
      return true;
    }

    const hash = crypto.createHash('sha256').update(file).digest('hex');
    const isValid = hash === expectedSha256;

    this.logger.log(`Checksum verification: ${isValid ? 'PASS' : 'FAIL'}`);
    return isValid;
  }

  /**
   * 설치 검증
   */
  private async verifyInstallation(
    ip: string,
    port: number,
    username: string,
    password: string,
    expectedVersion: string,
  ): Promise<string> {
    // 카메라 온라인 확인 (최대 5분 대기, 10초 간격)
    let attempts = 30;
    let isOnline = false;

    while (attempts > 0 && !isOnline) {
      this.logger.log(`Checking if camera is online... (${31 - attempts}/30)`);
      isOnline = await this.cameraHttpService.isOnline(ip, port, username, password);

      if (!isOnline) {
        await this.sleep(10000); // 10초 대기
        attempts--;
      }
    }

    if (!isOnline) {
      throw new Error('Camera did not come back online after update');
    }

    // 펌웨어 버전 확인
    const currentVersion = await this.cameraHttpService.getFirmwareVersion(
      ip,
      port,
      username,
      password,
    );

    this.logger.log(`Current version: ${currentVersion}, Expected: ${expectedVersion}`);

    if (currentVersion !== expectedVersion) {
      this.logger.warn(`Version mismatch: expected ${expectedVersion}, got ${currentVersion}`);
    }

    return currentVersion;
  }

  /**
   * Sleep 헬퍼
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * 업데이트 대시보드
   */
  async getDashboard(status?: string): Promise<any> {
    const query = this.updateReadRepo
      .createQueryBuilder('update')
      .where('update.deleted_at IS NULL');

    if (status) {
      query.andWhere('update.status = :status', { status });
    }

    const updates = await query
      .leftJoinAndSelect('update.device', 'device')
      .orderBy('update.created_at', 'DESC')
      .limit(50)
      .getMany();

    const summary = await this.updateReadRepo
      .createQueryBuilder('update')
      .select('update.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('update.deleted_at IS NULL')
      .groupBy('update.status')
      .getRawMany();

    return {
      summary: summary.reduce((acc, s) => {
        acc[s.status] = parseInt(s.count);
        return acc;
      }, {}),
      updates,
    };
  }

  // =====================================================================
  // Advanced Operations
  // =====================================================================

  /**
   * 업데이트 취소
   */
  async cancelUpdate(updateId: string): Promise<void> {
    const update = await this.updateRepo.findOne({
      where: { id: updateId },
    });

    if (!update) {
      throw new NotFoundException('Update not found');
    }

    if (![FirmwareUpdateStatus.PENDING, FirmwareUpdateStatus.DOWNLOADING].includes(update.status)) {
      throw new ConflictException('Cannot cancel update in current status');
    }

    await this.updateRepo.update(updateId, {
      status: FirmwareUpdateStatus.CANCELLED,
    });

    this.logger.log(`Update cancelled: ${updateId}`);
  }

  /**
   * 업데이트 재시도
   */
  async retryUpdate(updateId: string): Promise<FirmwareUpdate> {
    const update = await this.updateRepo.findOne({
      where: { id: updateId },
    });

    if (!update) {
      throw new NotFoundException('Update not found');
    }

    if (update.status !== FirmwareUpdateStatus.FAILED) {
      throw new ConflictException('Can only retry failed updates');
    }

    if (update.retryCount >= update.maxRetries) {
      throw new ConflictException('Maximum retry attempts exceeded');
    }

    // 재시도 카운트 증가 및 상태 리셋
    await this.updateRepo.update(updateId, {
      status: FirmwareUpdateStatus.PENDING,
      retryCount: update.retryCount + 1,
      errorMessage: null,
      errorCode: null,
      progressPercent: 0,
    });

    // 백그라운드에서 실행
    this.executeUpdate(updateId).catch((err) => {
      this.logger.error('Update retry failed', err);
    });

    return (await this.updateReadRepo.findOne({ where: { id: updateId } })) as FirmwareUpdate;
  }

  /**
   * 롤백 (이전 버전으로 복구)
   */
  async rollback(updateId: string): Promise<FirmwareUpdate> {
    const update = await this.updateRepo.findOne({
      where: { id: updateId },
      relations: ['device', 'firmware'],
    });

    if (!update) {
      throw new NotFoundException('Update not found');
    }

    if (!update.fromVersion || update.fromVersion === 'unknown') {
      throw new ConflictException('Cannot rollback: previous version unknown');
    }

    // 이전 버전의 펌웨어 찾기
    const previousFirmware = await this.firmwareReadRepo.findOne({
      where: {
        modelId: update.device.modelId,
        version: update.fromVersion,
      },
    });

    if (!previousFirmware) {
      throw new NotFoundException('Previous firmware version not found in database');
    }

    // 롤백 업데이트 생성
    const rollbackUpdate = this.updateRepo.create({
      deviceId: update.device.id,
      firmwareId: previousFirmware.id,
      fromVersion: update.toVersion,
      toVersion: update.fromVersion,
      status: FirmwareUpdateStatus.PENDING,
      initiatedBy: update.initiatedBy,
      downloadUrl: previousFirmware.downloadUrl,
      metadata: {
        is_rollback: true,
        original_update_id: updateId,
        reason: 'Manual rollback',
      },
    } as any);

    const saved = (await this.updateRepo.save(rollbackUpdate)) as unknown as FirmwareUpdate;

    // 원본 업데이트 상태 변경
    await this.updateRepo.update(updateId, {
      status: FirmwareUpdateStatus.ROLLED_BACK,
    });

    // 백그라운드에서 롤백 실행
    this.executeUpdate(saved.id).catch((err) => {
      this.logger.error('Rollback execution failed', err);
    });

    this.logger.log(`Rollback initiated: ${saved.id} for original update: ${updateId}`);
    return saved;
  }
}
