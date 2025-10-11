import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Logger } from '@nestjs/common';
import axios from 'axios';
import { CameraRegistryDto, CameraPtzControlDto } from '../dto/camera.dto';
import {
  Model,
  Device,
  CameraStatus,
  NetworkInterface,
  StreamProfile,
  PublishTarget,
  ModelCapabilities,
  Firmware,
  HealthCheck,
  AuditLog,
  DeviceStatusHistory,
} from '@libs/entities/camera-service';

@Injectable()
export class CameraService {
  private readonly logger = new Logger(CameraService.name);

  constructor(
    // Model repositories
    @InjectRepository(Model, 'write')
    private readonly modelRepository: Repository<Model>,
    @InjectRepository(Model, 'read')
    private readonly modelReadRepository: Repository<Model>,

    // Device repositories
    @InjectRepository(Device, 'write')
    private readonly deviceRepository: Repository<Device>,
    @InjectRepository(Device, 'read')
    private readonly deviceReadRepository: Repository<Device>,

    // NetworkInterface repositories
    @InjectRepository(NetworkInterface, 'write')
    private readonly networkInterfaceRepository: Repository<NetworkInterface>,
    @InjectRepository(NetworkInterface, 'read')
    private readonly networkInterfaceReadRepository: Repository<NetworkInterface>,

    // StreamProfile repositories
    @InjectRepository(StreamProfile, 'write')
    private readonly streamProfileRepository: Repository<StreamProfile>,
    @InjectRepository(StreamProfile, 'read')
    private readonly streamProfileReadRepository: Repository<StreamProfile>,

    // PublishTarget repositories
    @InjectRepository(PublishTarget, 'write')
    private readonly publishTargetRepository: Repository<PublishTarget>,
    @InjectRepository(PublishTarget, 'read')
    private readonly publishTargetReadRepository: Repository<PublishTarget>,

    // ModelCapabilities repositories
    @InjectRepository(ModelCapabilities, 'write')
    private readonly modelCapabilitiesRepository: Repository<ModelCapabilities>,
    @InjectRepository(ModelCapabilities, 'read')
    private readonly modelCapabilitiesReadRepository: Repository<ModelCapabilities>,

    // Firmware repositories
    @InjectRepository(Firmware, 'write')
    private readonly firmwareRepository: Repository<Firmware>,
    @InjectRepository(Firmware, 'read')
    private readonly firmwareReadRepository: Repository<Firmware>,

    // HealthCheck repositories
    @InjectRepository(HealthCheck, 'write')
    private readonly healthCheckRepository: Repository<HealthCheck>,
    @InjectRepository(HealthCheck, 'read')
    private readonly healthCheckReadRepository: Repository<HealthCheck>,

    // AuditLog repositories
    @InjectRepository(AuditLog, 'write')
    private readonly auditLogRepository: Repository<AuditLog>,
    @InjectRepository(AuditLog, 'read')
    private readonly auditLogReadRepository: Repository<AuditLog>,

    // DeviceStatusHistory repositories
    @InjectRepository(DeviceStatusHistory, 'write')
    private readonly deviceStatusHistoryRepository: Repository<DeviceStatusHistory>,
    @InjectRepository(DeviceStatusHistory, 'read')
    private readonly deviceStatusHistoryReadRepository: Repository<DeviceStatusHistory>,
  ) {}

  // =====================================================================
  // Model Management
  // =====================================================================

  async createModel(data: Partial<Model>): Promise<Model> {
    const model = this.modelRepository.create(data);
    return await this.modelRepository.save(model);
  }

  async getModel(id: string): Promise<Model> {
    const model = await this.modelReadRepository.findOne({
      where: { id },
    });

    if (!model) {
      throw new NotFoundException(`Model with ID '${id}' not found`);
    }

    return model;
  }

  async listModels(
    page: number = 1,
    limit: number = 10,
    search?: string,
  ): Promise<{ models: Model[]; total: number }> {
    const queryBuilder = this.modelReadRepository.createQueryBuilder('model');

    if (search) {
      queryBuilder.where(
        '(model.vendor ILIKE :search OR model.modelCode ILIKE :search OR model.family ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    const [models, total] = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { models, total };
  }

  async updateModel(id: string, data: Partial<Model>): Promise<Model> {
    const model = await this.getModel(id);
    Object.assign(model, data);
    return await this.modelRepository.save(model);
  }

  async deleteModel(id: string): Promise<void> {
    const _model = await this.getModel(id);
    await this.modelRepository.softDelete(id);
  }

  // =====================================================================
  // Device Management
  // =====================================================================

  async createDevice(data: Partial<Device>): Promise<Device> {
    const device = this.deviceRepository.create(data);
    return await this.deviceRepository.save(device);
  }

  async getDevice(id: string): Promise<Device> {
    const device = await this.deviceReadRepository.findOne({
      where: { id, deletedAt: IsNull() },
    });

    if (!device) {
      throw new NotFoundException(`Device with ID '${id}' not found`);
    }

    return device;
  }

  async listDevices(
    page: number = 1,
    limit: number = 10,
    search?: string,
    status?: string,
    partnerId?: string,
  ): Promise<{ devices: Device[]; total: number }> {
    const queryBuilder = this.deviceReadRepository
      .createQueryBuilder('device')
      .where('device.deletedAt IS NULL');

    if (search) {
      queryBuilder.andWhere(
        '(device.name ILIKE :search OR device.cameraKey ILIKE :search OR device.locationLabel ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (status) {
      queryBuilder.andWhere('device.status = :status', { status });
    }

    if (partnerId) {
      queryBuilder.andWhere('device.partnerId = :partnerId', { partnerId });
    }

    const [devices, total] = await queryBuilder
      .orderBy('device.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { devices, total };
  }

  async updateDevice(id: string, data: Partial<Device>): Promise<Device> {
    const device = await this.getDevice(id);
    Object.assign(device, data);
    return await this.deviceRepository.save(device);
  }

  async deleteDevice(id: string): Promise<void> {
    const _device = await this.getDevice(id);
    await this.deviceRepository.softDelete(id);
  }

  async updateDeviceStatus(id: string, status: string, reason?: string): Promise<Device> {
    const device = await this.getDevice(id);
    const oldStatus = device.status;
    device.status = status as CameraStatus;

    // 상태 변경 히스토리 기록
    await this.createDeviceStatusHistory(id, oldStatus, status, reason);

    return await this.deviceRepository.save(device);
  }

  // =====================================================================
  // NetworkInterface Management
  // =====================================================================

  async createNetworkInterface(data: Partial<NetworkInterface>): Promise<NetworkInterface> {
    const networkInterface = this.networkInterfaceRepository.create(data);
    return await this.networkInterfaceRepository.save(networkInterface);
  }

  async getNetworkInterface(id: string): Promise<NetworkInterface> {
    const networkInterface = await this.networkInterfaceReadRepository.findOne({
      where: { id },
      relations: ['device'],
    });

    if (!networkInterface) {
      throw new NotFoundException(`NetworkInterface with ID '${id}' not found`);
    }

    return networkInterface;
  }

  async listNetworkInterfaces(
    deviceId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ networkInterfaces: NetworkInterface[]; total: number }> {
    const queryBuilder = this.networkInterfaceReadRepository
      .createQueryBuilder('networkInterface')
      .where('networkInterface.deviceId = :deviceId', { deviceId });

    const [networkInterfaces, total] = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { networkInterfaces, total };
  }

  async updateNetworkInterface(
    id: string,
    data: Partial<NetworkInterface>,
  ): Promise<NetworkInterface> {
    const networkInterface = await this.getNetworkInterface(id);
    Object.assign(networkInterface, data);
    return await this.networkInterfaceRepository.save(networkInterface);
  }

  async deleteNetworkInterface(id: string): Promise<void> {
    const _networkInterface = await this.getNetworkInterface(id);
    await this.networkInterfaceRepository.softDelete(id);
  }

  // =====================================================================
  // StreamProfile Management
  // =====================================================================

  async createStreamProfile(data: Partial<StreamProfile>): Promise<StreamProfile> {
    const streamProfile = this.streamProfileRepository.create(data);
    return await this.streamProfileRepository.save(streamProfile);
  }

  async getStreamProfile(id: string): Promise<StreamProfile> {
    const streamProfile = await this.streamProfileReadRepository.findOne({
      where: { id },
      relations: ['device'],
    });

    if (!streamProfile) {
      throw new NotFoundException(`StreamProfile with ID '${id}' not found`);
    }

    return streamProfile;
  }

  async listStreamProfiles(
    deviceId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ streamProfiles: StreamProfile[]; total: number }> {
    const queryBuilder = this.streamProfileReadRepository
      .createQueryBuilder('streamProfile')
      .where('streamProfile.deviceId = :deviceId', { deviceId });

    const [streamProfiles, total] = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { streamProfiles, total };
  }

  async updateStreamProfile(id: string, data: Partial<StreamProfile>): Promise<StreamProfile> {
    const streamProfile = await this.getStreamProfile(id);
    Object.assign(streamProfile, data);
    return await this.streamProfileRepository.save(streamProfile);
  }

  async deleteStreamProfile(id: string): Promise<void> {
    const _streamProfile = await this.getStreamProfile(id);
    await this.streamProfileRepository.softDelete(id);
  }

  // =====================================================================
  // PublishTarget Management
  // =====================================================================

  async createPublishTarget(data: Partial<PublishTarget>): Promise<PublishTarget> {
    const publishTarget = this.publishTargetRepository.create(data);
    return await this.publishTargetRepository.save(publishTarget);
  }

  async getPublishTarget(id: string): Promise<PublishTarget> {
    const publishTarget = await this.publishTargetReadRepository.findOne({
      where: { id },
      relations: ['device'],
    });

    if (!publishTarget) {
      throw new NotFoundException(`PublishTarget with ID '${id}' not found`);
    }

    return publishTarget;
  }

  async listPublishTargets(
    deviceId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ publishTargets: PublishTarget[]; total: number }> {
    const queryBuilder = this.publishTargetReadRepository
      .createQueryBuilder('publishTarget')
      .where('publishTarget.deviceId = :deviceId', { deviceId });

    const [publishTargets, total] = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { publishTargets, total };
  }

  async updatePublishTarget(id: string, data: Partial<PublishTarget>): Promise<PublishTarget> {
    const publishTarget = await this.getPublishTarget(id);
    Object.assign(publishTarget, data);
    return await this.publishTargetRepository.save(publishTarget);
  }

  async deletePublishTarget(id: string): Promise<void> {
    const _publishTarget = await this.getPublishTarget(id);
    await this.publishTargetRepository.softDelete(id);
  }

  // =====================================================================
  // HealthCheck Management
  // =====================================================================

  async createHealthCheck(data: Partial<HealthCheck>): Promise<HealthCheck> {
    const healthCheck = this.healthCheckRepository.create(data);
    return await this.healthCheckRepository.save(healthCheck);
  }

  async listHealthChecks(
    deviceId: string,
    page: number = 1,
    limit: number = 10,
    type?: string,
    startDate?: string,
    endDate?: string,
  ): Promise<{ healthChecks: HealthCheck[]; total: number }> {
    const queryBuilder = this.healthCheckReadRepository
      .createQueryBuilder('healthCheck')
      .where('healthCheck.deviceId = :deviceId', { deviceId });

    if (type) {
      queryBuilder.andWhere('healthCheck.checkType = :type', { type });
    }

    if (startDate && endDate) {
      queryBuilder.andWhere('healthCheck.checkedAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    const [healthChecks, total] = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy('healthCheck.checkedAt', 'DESC')
      .getManyAndCount();

    return { healthChecks, total };
  }

  // =====================================================================
  // AuditLog Management
  // =====================================================================

  async createAuditLog(data: Partial<AuditLog>): Promise<AuditLog> {
    const auditLog = this.auditLogRepository.create(data);
    return await this.auditLogRepository.save(auditLog);
  }

  async listAuditLogs(
    entityType?: string,
    entityId?: string,
    page: number = 1,
    limit: number = 10,
    action?: string,
    startDate?: string,
    endDate?: string,
  ): Promise<{ auditLogs: AuditLog[]; total: number }> {
    const queryBuilder = this.auditLogReadRepository.createQueryBuilder('auditLog');

    if (entityType) {
      queryBuilder.andWhere('auditLog.entityType = :entityType', { entityType });
    }

    if (entityId) {
      queryBuilder.andWhere('auditLog.entityId = :entityId', { entityId });
    }

    if (action) {
      queryBuilder.andWhere('auditLog.action = :action', { action });
    }

    if (startDate && endDate) {
      queryBuilder.andWhere('auditLog.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    const [auditLogs, total] = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy('auditLog.createdAt', 'DESC')
      .getManyAndCount();

    return { auditLogs, total };
  }

  // =====================================================================
  // DeviceStatusHistory Management
  // =====================================================================

  async createDeviceStatusHistory(
    deviceId: string,
    oldStatus: string,
    newStatus: string,
    reason?: string,
    message?: string,
  ): Promise<DeviceStatusHistory> {
    const deviceStatusHistory = this.deviceStatusHistoryRepository.create({
      deviceId,
      status: newStatus,
      previousStatus: oldStatus,
      reason,
      message,
      changedAt: new Date(),
    });
    return await this.deviceStatusHistoryRepository.save(deviceStatusHistory);
  }

  async listDeviceStatusHistory(
    deviceId: string,
    page: number = 1,
    limit: number = 10,
    startDate?: string,
    endDate?: string,
  ): Promise<{ history: DeviceStatusHistory[]; total: number }> {
    const queryBuilder = this.deviceStatusHistoryReadRepository
      .createQueryBuilder('deviceStatusHistory')
      .where('deviceStatusHistory.deviceId = :deviceId', { deviceId });

    if (startDate && endDate) {
      queryBuilder.andWhere('deviceStatusHistory.changedAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    const [history, total] = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy('deviceStatusHistory.changedAt', 'DESC')
      .getManyAndCount();

    return { history, total };
  }

  // =====================================================================
  // Camera Registry - Extract Camera Information
  // =====================================================================

  async extractCameraInfo(registryDto: CameraRegistryDto): Promise<{
    camera_id: string;
    camera_ip: string;
    camera_port: number;
    serial_number: string;
    model?: string;
    manufacturer?: string;
    firmware_version?: string;
  }> {
    try {
      this.logger.log(
        `Extracting camera info from ${registryDto.camera_ip}:${registryDto.camera_port}`,
      );

      // 카메라에 접근하여 기본 정보 추출
      const cameraInfo = await this.connectToCamera(registryDto);

      return {
        camera_id: registryDto.camera_id,
        camera_ip: registryDto.camera_ip,
        camera_port: registryDto.camera_port,
        serial_number: cameraInfo.serial_number,
        model: cameraInfo.model,
        manufacturer: cameraInfo.manufacturer,
        firmware_version: cameraInfo.firmware_version,
      };
    } catch (error) {
      this.logger.error(
        `Failed to extract camera info: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      throw new Error(
        `Failed to connect to camera or extract information: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  private async connectToCamera(registryDto: CameraRegistryDto): Promise<{
    serial_number: string;
    model?: string;
    manufacturer?: string;
    firmware_version?: string;
  }> {
    const { camera_id, camera_pwd, camera_ip, camera_port } = registryDto;

    try {
      // 다양한 카메라 프로토콜 시도 (ONVIF, HTTP API, RTSP 등)

      // 1. ONVIF 프로토콜 시도
      try {
        const onvifInfo = await this.extractInfoViaONVIF(
          camera_ip,
          camera_port,
          camera_id,
          camera_pwd,
        );
        if (onvifInfo) {
          return onvifInfo;
        }
      } catch (error) {
        this.logger.debug(
          `ONVIF connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }

      // 2. HTTP API 시도 (일반적인 IP 카메라)
      try {
        const httpInfo = await this.extractInfoViaHTTP(
          camera_ip,
          camera_port,
          camera_id,
          camera_pwd,
        );
        if (httpInfo) {
          return httpInfo;
        }
      } catch (error) {
        this.logger.debug(
          `HTTP API connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }

      // 3. 기본 정보만 반환 (연결 실패 시)
      return {
        serial_number: `${camera_id}_${Date.now()}`, // 기본 시리얼 번호 생성
        model: 'Unknown',
        manufacturer: 'Unknown',
        firmware_version: 'Unknown',
      };
    } catch (error) {
      this.logger.error(
        `All connection methods failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      throw error;
    }
  }

  private async extractInfoViaONVIF(
    camera_ip: string,
    camera_port: number,
    username: string,
    password: string,
  ): Promise<{
    serial_number: string;
    model?: string;
    manufacturer?: string;
    firmware_version?: string;
  } | null> {
    try {
      // ONVIF 디바이스 정보 요청
      const onvifUrl = `http://${camera_ip}:${camera_port}/onvif/device_service`;

      const soapBody = `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope" xmlns:tds="http://www.onvif.org/ver10/device/wsdl">
  <soap:Header>
    <wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
      <wsse:UsernameToken>
        <wsse:Username>${username}</wsse:Username>
        <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordText">${password}</wsse:Password>
      </wsse:UsernameToken>
    </wsse:Security>
  </soap:Header>
  <soap:Body>
    <tds:GetDeviceInformation/>
  </soap:Body>
</soap:Envelope>`;

      const response = await axios.post(onvifUrl, soapBody, {
        headers: {
          'Content-Type': 'application/soap+xml; charset=utf-8',
        },
        timeout: 10000,
      });

      // XML 응답 파싱 (간단한 구현)
      const responseText = response.data;
      const serialMatch = responseText.match(/<SerialNumber>([^<]+)<\/SerialNumber>/i);
      const modelMatch = responseText.match(/<Model>([^<]+)<\/Model>/i);
      const manufacturerMatch = responseText.match(/<Manufacturer>([^<]+)<\/Manufacturer>/i);
      const firmwareMatch = responseText.match(/<FirmwareVersion>([^<]+)<\/FirmwareVersion>/i);

      if (serialMatch) {
        return {
          serial_number: serialMatch[1],
          model: modelMatch ? modelMatch[1] : undefined,
          manufacturer: manufacturerMatch ? manufacturerMatch[1] : undefined,
          firmware_version: firmwareMatch ? firmwareMatch[1] : undefined,
        };
      }

      return null;
    } catch (error) {
      throw new Error(
        `ONVIF connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  private async extractInfoViaHTTP(
    camera_ip: string,
    camera_port: number,
    username: string,
    password: string,
  ): Promise<{
    serial_number: string;
    model?: string;
    manufacturer?: string;
    firmware_version?: string;
  } | null> {
    try {
      // 일반적인 IP 카메라 HTTP API 엔드포인트들 시도
      const endpoints = [
        // Hikvision/Dahua 계열
        `/cgi-bin/magicBox.cgi?action=getDeviceType`,
        `/cgi-bin/global.cgi?action=getDeviceType`,
        `/cgi-bin/admin/param.cgi?action=list&group=DeviceInfo`,
        `/cgi-bin/admin/param.cgi?action=list&group=General`,

        // Axis 계열
        `/axis-cgi/param.cgi?action=list&group=Properties`,
        `/axis-cgi/param.cgi?action=list&group=System`,

        // 일반적인 API들
        `/api/system/deviceInfo`,
        `/ISAPI/System/deviceInfo`,
        `/cgi-bin/snapshot.cgi?action=getDeviceType`,

        // PTZ 카메라 정보 확인용
        `/cgi-bin/ptz.cgi?action=getStatus&channel=1`,
        `/cgi-bin/configManager.cgi?action=getConfig&name=General`,
      ];

      for (const endpoint of endpoints) {
        try {
          const url = `http://${camera_ip}:${camera_port}${endpoint}`;

          // Digest 인증과 Basic 인증 모두 시도
          const authMethods = [
            { type: 'digest' as const, auth: { username, password } },
            { type: 'basic' as const, auth: { username, password } },
          ];

          for (const authMethod of authMethods) {
            try {
              const response = await axios.get(url, {
                auth: authMethod.auth,
                timeout: 5000,
                headers: {
                  'User-Agent': 'Mozilla/5.0 (compatible; CameraRegistry/1.0)',
                },
              });

              // 응답에서 시리얼 번호 추출 시도
              const responseText = response.data.toString();

              // Dahua/Hikvision 스타일 응답 파싱 (type=DH-IPC-HFW4841T-ZAS)
              const typeMatch = responseText.match(/type=([^\r\n]+)/i);
              if (typeMatch) {
                const deviceType = typeMatch[1].trim();
                const manufacturer = this.extractManufacturerFromType(deviceType);
                const model = this.extractModelFromType(deviceType);

                return {
                  serial_number: `${deviceType}_${Date.now()}`, // 타입 기반 시리얼 번호 생성
                  model: model,
                  manufacturer: manufacturer,
                  firmware_version: this.extractValue(responseText, [
                    'firmware',
                    'version',
                    'software',
                    'deviceVersion',
                  ]),
                };
              }

              // 다양한 패턴으로 시리얼 번호 찾기
              const serialPatterns = [
                /serial[_-]?number[:\s=]+([a-zA-Z0-9\-_]+)/i,
                /device[_-]?id[:\s=]+([a-zA-Z0-9\-_]+)/i,
                /mac[:\s=]+([a-fA-F0-9]{2}[:-][a-fA-F0-9]{2}[:-][a-fA-F0-9]{2}[:-][a-fA-F0-9]{2}[:-][a-fA-F0-9]{2}[:-][a-fA-F0-9]{2})/i,
                /sn[:\s=]+([a-zA-Z0-9\-_]+)/i,
                /serial[:\s=]+([a-zA-Z0-9\-_]+)/i,
                /deviceSerialNumber[:\s=]+([a-zA-Z0-9\-_]+)/i,
              ];

              for (const pattern of serialPatterns) {
                const match = responseText.match(pattern);
                if (match) {
                  const serialNumber = match[1].replace(/[:-]/g, '').toUpperCase();

                  // 유효한 시리얼 번호인지 확인 (최소 6자리)
                  if (serialNumber.length >= 6) {
                    return {
                      serial_number: serialNumber,
                      model: this.extractValue(responseText, [
                        'model',
                        'product',
                        'device',
                        'deviceName',
                      ]),
                      manufacturer: this.extractValue(responseText, [
                        'manufacturer',
                        'vendor',
                        'brand',
                        'deviceVendor',
                      ]),
                      firmware_version: this.extractValue(responseText, [
                        'firmware',
                        'version',
                        'software',
                        'deviceVersion',
                      ]),
                    };
                  }
                }
              }

              // JSON 응답인 경우 파싱 시도
              try {
                const jsonData = JSON.parse(responseText);
                if (jsonData.serialNumber || jsonData.deviceId || jsonData.mac) {
                  return {
                    serial_number: (
                      jsonData.serialNumber ||
                      jsonData.deviceId ||
                      jsonData.mac ||
                      ''
                    )
                      .toString()
                      .replace(/[:-]/g, '')
                      .toUpperCase(),
                    model: jsonData.model || jsonData.product || jsonData.device,
                    manufacturer: jsonData.manufacturer || jsonData.vendor || jsonData.brand,
                    firmware_version: jsonData.firmware || jsonData.version || jsonData.software,
                  };
                }
              } catch (_jsonError) {
                // JSON 파싱 실패는 무시하고 계속 진행
              }

              break; // 성공한 인증 방법이 있으면 다음 엔드포인트로
            } catch (_authError) {
              // 인증 실패 시 다음 인증 방법 시도
              continue;
            }
          }
        } catch (_endpointError) {
          // 다음 엔드포인트 시도
          continue;
        }
      }

      return null;
    } catch (error) {
      throw new Error(
        `HTTP API connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  private extractValue(text: string, keywords: string[]): string | undefined {
    for (const keyword of keywords) {
      const patterns = [
        new RegExp(`${keyword}[:\\s=]+([^\\s\\n]+)`, 'i'),
        new RegExp(`${keyword}[:\\s=]+"([^"]+)"`, 'i'),
        new RegExp(`${keyword}[:\\s=]+'([^']+)'`, 'i'),
      ];

      for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match && match[1] && match[1].length > 0) {
          return match[1].trim();
        }
      }
    }
    return undefined;
  }

  private extractManufacturerFromType(deviceType: string): string {
    const type = deviceType.toUpperCase();

    if (type.startsWith('DH-')) return 'Dahua';
    if (type.startsWith('DS-')) return 'Hikvision';
    if (type.startsWith('AXIS')) return 'Axis';
    if (type.startsWith('IPC')) return 'Generic IP Camera';
    if (type.startsWith('CAM')) return 'Generic Camera';

    return 'Unknown';
  }

  private extractModelFromType(deviceType: string): string {
    // DH-IPC-HFW4841T-ZAS -> IPC-HFW4841T-ZAS
    return deviceType.replace(/^(DH-|DS-|AXIS)/i, '');
  }

  // =====================================================================
  // PTZ Control
  // =====================================================================

  async controlPtz(ptzDto: CameraPtzControlDto): Promise<{
    action: string;
    code: string;
    status: string;
    camera_ip: string;
    camera_port: number;
  }> {
    try {
      this.logger.log(
        `PTZ control: ${ptzDto.action} ${ptzDto.code} on ${ptzDto.camera_ip}:${ptzDto.camera_port}`,
      );

      const {
        camera_id,
        camera_pwd,
        camera_ip,
        camera_port,
        action,
        code,
        channel = 1,
        arg1 = 0,
        arg2 = 0,
        arg3 = 0,
      } = ptzDto;

      // PTZ 제어 URL 구성
      const ptzUrl = `http://${camera_ip}:${camera_port}/cgi-bin/ptz.cgi?action=${action}&code=${code}&channel=${channel}&arg1=${arg1}&arg2=${arg2}&arg3=${arg3}`;

      // Digest 인증으로 PTZ 제어 요청
      const response = await axios.get(ptzUrl, {
        auth: {
          username: camera_id,
          password: camera_pwd,
        },
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; PTZController/1.0)',
        },
      });

      // 응답 상태 확인
      const responseText = response.data.toString().toLowerCase();
      let status = 'unknown';

      if (responseText.includes('ok') || responseText.includes('success')) {
        status = 'success';
      } else if (responseText.includes('error') || responseText.includes('fail')) {
        status = 'error';
      } else {
        status = response.status === 200 ? 'success' : 'error';
      }

      return {
        action,
        code,
        status,
        camera_ip,
        camera_port,
      };
    } catch (error) {
      this.logger.error(
        `PTZ control failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      throw new Error(
        `Failed to execute PTZ control: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
}
