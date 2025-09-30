import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ControlCommand,
  CameraPreset,
  CameraSession,
  CameraControlEvent,
} from '@libs/entities/camera-service';
import {
  CameraControlDto,
  PtzControlDto,
  ZoomControlDto,
  FocusControlDto,
  CameraPresetDto,
  CreateCameraSessionDto,
  UpdateCameraSessionDto,
} from '../dto/camera-control.dto';

/**
 * 📹 카메라 제어 서비스
 * 카메라의 실제 제어 명령을 처리하고 관리하는 핵심 서비스
 */
@Injectable()
export class CameraControlService {
  private readonly logger = new Logger(CameraControlService.name);

  constructor(
    // ControlCommand repositories
    @InjectRepository(ControlCommand, 'write')
    private readonly controlCommandRepository: Repository<ControlCommand>,
    @InjectRepository(ControlCommand, 'read')
    private readonly controlCommandReadRepository: Repository<ControlCommand>,

    // CameraPreset repositories
    @InjectRepository(CameraPreset, 'write')
    private readonly cameraPresetRepository: Repository<CameraPreset>,
    @InjectRepository(CameraPreset, 'read')
    private readonly cameraPresetReadRepository: Repository<CameraPreset>,

    // CameraSession repositories
    @InjectRepository(CameraSession, 'write')
    private readonly cameraSessionRepository: Repository<CameraSession>,
    @InjectRepository(CameraSession, 'read')
    private readonly cameraSessionReadRepository: Repository<CameraSession>,

    // CameraControlEvent repositories
    @InjectRepository(CameraControlEvent, 'write')
    private readonly cameraControlEventRepository: Repository<CameraControlEvent>,
    @InjectRepository(CameraControlEvent, 'read')
    private readonly cameraControlEventReadRepository: Repository<CameraControlEvent>,
  ) {}

  // =====================================================================
  // 제어 명령 관리
  // =====================================================================

  /**
   * 📹 새로운 카메라 제어 명령 생성
   */
  async createControlCommand(controlDto: CameraControlDto): Promise<ControlCommand> {
    this.logger.log(`Creating control command: ${controlDto.commandType}-${controlDto.commandCode} for device ${controlDto.deviceId}`);

    const command = this.controlCommandRepository.create({
      commandId: this.generateCommandId(),
      deviceId: controlDto.deviceId,
      partnerId: controlDto.deviceId, // 실제로는 디바이스에서 파트너 정보를 가져와야 함
      commandType: controlDto.commandType,
      commandCode: controlDto.commandCode,
      parameters: controlDto.parameters || {},
      priority: controlDto.priority || 0,
      scheduledAt: controlDto.scheduledAt,
      metadata: controlDto.metadata || {},
      status: 'pending',
      retryCount: 0,
      maxRetries: 3,
    });

    const savedCommand = await this.controlCommandRepository.save(command);
    
    // 비동기로 실제 카메라 명령 실행
    this.executeControlCommand(savedCommand.commandId).catch(error => {
      this.logger.error(`Failed to execute control command ${savedCommand.commandId}:`, error);
    });

    return savedCommand;
  }

  /**
   * 📹 제어 명령 목록 조회
   */
  async listControlCommands(deviceId?: string, status?: string, page: number = 1, limit: number = 10): Promise<{ commands: ControlCommand[]; total: number }> {
    const queryBuilder = this.controlCommandReadRepository.createQueryBuilder('command');

    if (deviceId) {
      queryBuilder.where('command.deviceId = :deviceId', { deviceId });
    }

    if (status) {
      queryBuilder.andWhere('command.status = :status', { status });
    }

    const [commands, total] = await queryBuilder
      .orderBy('command.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { commands, total };
  }

  /**
   * 📹 제어 명령 실행 (실제 카메라 통신)
   */
  async executeControlCommand(commandId: string): Promise<ControlCommand> {
    const command = await this.controlCommandRepository.findOne({ where: { commandId } });
    
    if (!command) {
      throw new NotFoundException(`Control command with ID '${commandId}' not found`);
    }

    try {
      // 상태를 실행 중으로 변경
      command.status = 'executing';
      command.executedAt = new Date();
      await this.controlCommandRepository.save(command);

      // 실제 카메라 명령 실행
      const result = await this.sendControlCommandToCamera(command);

      // 실행 결과 업데이트
      command.status = 'completed';
      command.result = result.success ? 'success' : 'failure';
      command.completedAt = new Date();
      command.responseData = result.data;
      command.errorMessage = result.error;

      await this.controlCommandRepository.save(command);
      
      this.logger.log(`Control command ${commandId} executed successfully`);
      return command;

    } catch (error) {
      this.logger.error(`Failed to execute control command ${commandId}:`, error);

      command.retryCount++;
      command.errorMessage = (error as Error).message;

      if (command.retryCount >= command.maxRetries) {
        command.status = 'failed';
        command.result = 'failure';
        command.completedAt = new Date();
      } else {
        command.status = 'pending'; // 재시도를 위해 대기 상태로 변경
        this.logger.log(`Retrying control command ${commandId} (attempt ${command.retryCount + 1})`);
        
        // 재시도 스케줄링 (지수 백오프)
        const retryDelay = Math.pow(2, command.retryCount) * 1000; // 1초, 2초, 4초...
        setTimeout(() => {
          this.executeControlCommand(commandId).catch(err => {
            this.logger.error(`Retry failed for command ${commandId}:`, err);
          });
        }, retryDelay);
      }

      await this.controlCommandRepository.save(command);
      throw error;
    }
  }

  // =====================================================================
  // PTZ 제어 전용 메서드들
  // =====================================================================

  /**
   * 📹 PTZ 이동 명령 생성
   */
  async movePtz(ptzDto: PtzControlDto): Promise<ControlCommand> {
    const parameters = {
      action: ptzDto.action,
      speed: ptzDto.speed || 20,
      panPosition: ptzDto.panPosition,
      tiltPosition: ptzDto.tiltPosition,
      presetNumber: ptzDto.presetNumber,
      duration: ptzDto.duration,
    };

    return this.createControlCommand({
      deviceId: ptzDto.deviceId,
      commandType: 'ptz',
      commandCode: ptzDto.action,
      parameters,
      priority: 1, // PTZ 명령은 우선순위 높음
    });
  }

  /**
   * 📨 줌 제어 명령 생성
   */
  async controlZoom(zoomDto: ZoomControlDto): Promise<ControlCommand> {
    const parameters = {
      action: zoomDto.action,
      speed: zoomDto.speed || 20,
      magnification: zoomDto.magnification,
      duration: zoomDto.duration,
    };

    return this.createControlCommand({
      deviceId: zoomDto.deviceId,
      commandType: 'zoom',
      commandCode: zoomDto.action,
      parameters,
      priority: 2,
    });
  }

  /**
   * 📹 포커스 제어 명령 생성
   */
  async controlFocus(focusDto: FocusControlDto): Promise<ControlCommand> {
    const parameters = {
      action: focusDto.action,
      speed: focusDto.speed || 20,
      focusPosition: focusDto.focusPosition,
      duration: focusDto.duration,
    };

    return this.createControlCommand({
      deviceId: focusDto.deviceId,
      commandType: 'focus',
      commandCode: focusDto.action,
      parameters,
      priority: 2,
    });
  }

  // =====================================================================
  // 카메라 프리셋 관리
  // =====================================================================

  /**
   * 📹 카메라 프리셋 생성
   */
  async createCameraPreset(presetDto: CameraPresetDto): Promise<CameraPreset> {
    const existingPreset = await this.cameraPresetRepository.findOne({
      where: {
        deviceId: presetDto.deviceId,
        presetNumber: presetDto.presetNumber,
      },
    });

    if (existingPreset) {
      throw new Error(`Preset number ${presetDto.presetNumber} already exists for device ${presetDto.deviceId}`);
    }

    const preset = this.cameraPresetRepository.create({
      deviceId: presetDto.deviceId,
      partnerId: 'unknown-partner', // 실제로는 디바이스에서 가져와야 함
      presetNumber: presetDto.presetNumber,
      presetName: presetDto.presetName,
      description: presetDto.description,
      snapshotEnabled: presetDto.createSnapshot || false,
      tags: presetDto.tags || [],
      metadata: presetDto.metadata || {},
      isActive: true,
      usageCount: 0,
    });

    const savedPreset = await this.cameraPresetRepository.save(preset);
    
    // 현재 카메라 위치를 프리셋으로 저장
    await this.captureCurrentPositionAsPreset(savedPreset.presetId);

    this.logger.log(`Created camera preset: ${presetDto.presetName} (${presetDto.presetNumber}) for device ${presetDto.deviceId}`);
    return savedPreset;
  }

  /**
   * 📹 프리셋 목록 조회
   */
  async listCameraPresets(deviceId: string, page: number = 1, limit: number = 10): Promise<{ presets: CameraPreset[]; total: number }> {
    const [presets, total] = await this.cameraPresetReadRepository.findAndCount({
      where: { deviceId, isActive: true },
      order: { presetNumber: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { presets, total };
  }

  /**
   * 📹 프리셋 활성화
   */
  async activatePreset(deviceId: string, presetNumber: number): Promise<ControlCommand> {
    const preset = await this.cameraPresetReadRepository.findOne({
      where: { deviceId, presetNumber, isActive: true },
    });

    if (!preset) {
      throw new NotFoundException(`Preset number ${presetNumber} not found for device ${deviceId}`);
    }

    // 프리셋 사용 횟수 증가
    preset.usageCount++;
    preset.lastActivatedAt = new Date();
    await this.cameraPresetRepository.save(preset);

    // 프리셋 위치로 이동 명령 생성
    return this.createControlCommand({
      deviceId,
      commandType: 'preset',
      commandCode: 'activate',
      parameters: {
        presetNumber,
        panPosition: preset.panPosition,
        tiltPosition: preset.tiltPosition,
        zoomPosition: preset.zoomPosition,
        focusPosition: preset.focusPosition,
      },
      priority: 1,
    });
  }

  // =====================================================================
  // 카메라 세션 관리
  // =====================================================================

  /**
   * 📹 카메라 세션 생성
   */
  async createCameraSession(sessionDto: CreateCameraSessionDto): Promise<CameraSession> {
    const session = this.cameraSessionRepository.create({
      sessionId: this.generateSessionId(),
      deviceId: sessionDto.deviceId,
      partnerId: 'unknown-partner', // 실제로는 디바이스에서 가져와야 함
      sessionType: sessionDto.sessionType,
      sessionStatus: 'active',
      sessionStartTime: new Date(),
      lastActivityTime: new Date(),
      timeoutSeconds: sessionDto.timeoutSeconds || 3600,
      connectionInfo: {},
      currentStatus: {},
      currentPanTilt: {},
      currentZoomFocus: {},
      activeCommands: 0,
      totalCommands: 0,
      errorCount: 0,
      metadata: sessionDto.metadata || {},
      notificationSettings: sessionDto.notificationSettings || {},
    });

    const savedSession = await this.cameraSessionRepository.save(session);
    
    this.logger.log(`Created camera session: ${sessionDto.sessionType} for device ${sessionDto.deviceId}`);
    return savedSession;
  }

  /**
   * 📹 카메라 세션 상태 업데이트
   */
  async updateCameraSession(sessionId: string, updateDto: UpdateCameraSessionDto): Promise<CameraSession> {
    const session = await this.cameraSessionReadRepository.findOne({ where: { sessionId } });

    if (!session) {
      throw new NotFoundException(`Camera session with ID '${sessionId}' not found`);
    }

    Object.assign(session, updateDto);
    session.lastActivityTime = new Date();

    return await this.cameraSessionRepository.save(session);
  }

  // =====================================================================
  // 헬스 체크 및 상태 관리
  // =====================================================================

  /**
   * 📹 서비스 상태 조회
   */
  async getServiceStatus(): Promise<any> {
    const stats = await this.getServiceStatistics();
    
    return {
      service: 'camera-control-service',
      status: 'healthy',
      uptime: process.uptime(),
      stats: {
        activeSessions: stats.activeSessions,
        pendingCommands: stats.pendingCommands,
        activePresets: stats.activePresets,
        lastActivity: stats.lastActivity,
      },
    };
  }

  /**
   * 📹 서비스 통계 조회
   */
  async getServiceStatistics(): Promise<any> {
    const [
      activeSessions,
      pendingCommands,
      activePresets,
      lastCommand,
    ] = await Promise.all([
      this.cameraSessionReadRepository.count({ where: { sessionStatus: 'active' } }),
      this.controlCommandReadRepository.count({ where: { status: 'pending' } }),
      this.cameraPresetReadRepository.count({ where: { isActive: true } }),
      this.controlCommandReadRepository.findOne({
        where: {},
        order: { createdAt: 'DESC' },
      }),
    ]);

    return {
      activeSessions,
      pendingCommands,
      activePresets,
      lastActivity: lastCommand?.createdAt,
    };
  }

  // =====================================================================
  // 내부 헬퍼 메서드들
  // =====================================================================

  /**
   * 📹 실제 카메라에 명령 전송 (추상화된 인터페이스)
   */
  private async sendControlCommandToCamera(command: ControlCommand): Promise<any> {
    // 실제 구현에서는 카메라의 해당 프로토콜로 명령을 전송해야 함
    // ONVIF, RTSP, HTTP API, TCP/UDP 소켓 등
    
    this.logger.log(`Sending command to camera: ${command.commandType}-${command.commandCode}`);
    
    // 시뮬레이션: 실제 카메라 통신을 모방
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));
    
    const success = Math.random() > 0.1; // 90% 성공률로 시뮬레이션
    
    return {
      success,
      data: {
        commandId: command.commandId,
        executedAt: new Date(),
        responseTime: Math.floor(Math.random() * 1000) + 200,
      },
      error: success ? null : 'Camera communication timeout',
    };
  }

  /**
   * 📹 현재 카메라 위치를 프리셋으로 캡처
   */
  private async captureCurrentPositionAsPreset(presetId: string): Promise<void> {
    // 실제 구현에서는 현재 카메라의 패닐/틸트/줌/포커스 위치를 가져와야 함
    this.logger.log(`Capturing current camera position for preset ${presetId}`);
    
    // 시뮬레이션: 랜덤 위치값으로 설정
    await this.cameraPresetRepository.update(presetId, {
      panPosition: Math.floor(Math.random() * 360),
      tiltPosition: Math.floor(Math.random() * 90) - 45,
      zoomPosition: Math.floor(Math.random() * 100),
      focusPosition: Math.floor(Math.random() * 100),
    });
  }

  /**
   * 📹 명령 ID 생성
   */
  private generateCommandId(): string {
    return `cmd_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 📹 세션 ID 생성
   */
  private generateSessionId(): string {
    return `sess_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
