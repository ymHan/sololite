import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { 
  Model, 
  Device, 
  NetworkInterface, 
  StreamProfile, 
  PublishTarget, 
  ModelCapabilities, 
  Firmware, 
  HealthCheck, 
  AuditLog, 
  DeviceStatusHistory 
} from '@libs/entities/camera-service';

@Injectable()
export class CameraService {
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

  async listModels(page: number = 1, limit: number = 10, search?: string): Promise<{ models: Model[]; total: number }> {
    const queryBuilder = this.modelReadRepository.createQueryBuilder('model');

    if (search) {
      queryBuilder.where(
        '(model.vendor ILIKE :search OR model.modelCode ILIKE :search OR model.family ILIKE :search)',
        { search: `%${search}%` }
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
    const model = await this.getModel(id);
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
      where: { id },
      relations: ['model'],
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
    partnerId?: string
  ): Promise<{ devices: Device[]; total: number }> {
    const queryBuilder = this.deviceReadRepository
      .createQueryBuilder('device')
      .leftJoinAndSelect('device.model', 'model');

    if (search) {
      queryBuilder.where(
        '(device.name ILIKE :search OR device.cameraKey ILIKE :search OR device.locationLabel ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    if (status) {
      queryBuilder.andWhere('device.status = :status', { status });
    }

    if (partnerId) {
      queryBuilder.andWhere('device.partnerId = :partnerId', { partnerId });
    }

    const [devices, total] = await queryBuilder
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
    const device = await this.getDevice(id);
    await this.deviceRepository.softDelete(id);
  }

  async updateDeviceStatus(id: string, status: string, reason?: string): Promise<Device> {
    const device = await this.getDevice(id);
    const oldStatus = device.status;
    device.status = status as any;
    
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
    limit: number = 10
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

  async updateNetworkInterface(id: string, data: Partial<NetworkInterface>): Promise<NetworkInterface> {
    const networkInterface = await this.getNetworkInterface(id);
    Object.assign(networkInterface, data);
    return await this.networkInterfaceRepository.save(networkInterface);
  }

  async deleteNetworkInterface(id: string): Promise<void> {
    const networkInterface = await this.getNetworkInterface(id);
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
    limit: number = 10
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
    const streamProfile = await this.getStreamProfile(id);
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
    limit: number = 10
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
    const publishTarget = await this.getPublishTarget(id);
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
    endDate?: string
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
    endDate?: string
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
    message?: string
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
    endDate?: string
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
}
