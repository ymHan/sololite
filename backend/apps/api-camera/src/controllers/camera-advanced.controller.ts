import { Controller, Logger } from '@nestjs/common';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { ModelService } from '../services/model.service';
import { DeviceService } from '../services/device.service';
import { NetworkInterfaceService } from '../services/network-interface.service';
import { StreamProfileService } from '../services/stream-profile.service';
import { PublishTargetService } from '../services/publish-target.service';
import { FirmwareService } from '../services/firmware.service';
import { HealthCheckService } from '../services/health-check.service';
import { AuditLogService } from '../services/audit-log.service';
import { CreateStreamProfileDto, UpdateStreamProfileDto } from '../dto/stream-profile.dto';

@Controller()
export class CameraAdvancedController {
  private readonly logger = new Logger(CameraAdvancedController.name);

  constructor(
    private readonly modelService: ModelService,
    private readonly deviceService: DeviceService,
    private readonly networkInterfaceService: NetworkInterfaceService,
    private readonly streamProfileService: StreamProfileService,
    private readonly publishTargetService: PublishTargetService,
    private readonly firmwareService: FirmwareService,
    private readonly healthCheckService: HealthCheckService,
    private readonly auditLogService: AuditLogService,
  ) {}

  // =============================================================================
  // 통합 관리 기능
  // =============================================================================

  @GrpcMethod('CameraService', 'GetDeviceStatus')
  async getDeviceStatus(data: { device_id: string }) {
    this.logger.debug(`Getting device status: ${data.device_id}`);
    
    try {
      const device = await this.deviceService.findOne(data.device_id);
      const networkInterfaces = await this.networkInterfaceService.findByDevice(data.device_id);
      const streamProfiles = await this.streamProfileService.findByDevice(data.device_id);
      const publishTargets = await this.publishTargetService.findByDevice(data.device_id);
      const latestHealthCheck = await this.healthCheckService.getLatestByDevice(data.device_id);

      return {
        device: this.mapDeviceToProto(device),
        network_interfaces: networkInterfaces.map(ni => this.mapNetworkInterfaceToProto(ni)),
        stream_profiles: streamProfiles.map(sp => this.mapStreamProfileToProto(sp)),
        publish_targets: publishTargets.map(pt => this.mapPublishTargetToProto(pt)),
        health_check: latestHealthCheck ? this.mapHealthCheckToProto(latestHealthCheck) : null,
        status: this.calculateDeviceStatus(device, latestHealthCheck),
      };
    } catch (error) {
      this.logger.error(`Failed to get device status: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('CameraService', 'BulkCreateDevices')
  async bulkCreateDevices(data: { devices: any[] }) {
    this.logger.debug(`Bulk creating devices: ${data.devices.length} devices`);
    
    try {
      const results = [];
      const errors = [];

      for (const deviceData of data.devices) {
        try {
          const device = await this.deviceService.create(deviceData);
          results.push(this.mapDeviceToProto(device));
        } catch (error) {
          errors.push({
            device_data: deviceData,
            error: error.message,
          });
        }
      }

      return {
        success_count: results.length,
        error_count: errors.length,
        devices: results,
        errors,
        message: `Successfully created ${results.length} devices, ${errors.length} errors`,
      };
    } catch (error) {
      this.logger.error(`Failed to bulk create devices: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('CameraService', 'UpdateDeviceFirmware')
  async updateDeviceFirmware(data: { device_id: string; firmware_id: string }) {
    this.logger.debug(`Updating device firmware: ${data.device_id} -> ${data.firmware_id}`);
    
    try {
      const device = await this.deviceService.findOne(data.device_id);
      const firmware = await this.firmwareService.findOne(data.firmware_id);

      // 펌웨어 호환성 검사
      if (!this.isFirmwareCompatible(device, firmware)) {
        throw new RpcException({
          code: 3, // INVALID_ARGUMENT
          message: 'Firmware is not compatible with device model',
        });
      }

      // 디바이스 펌웨어 업데이트
      const updatedDevice = await this.deviceService.update(device.id, {
        id: device.id,
        firmware_id: firmware.id,
        firmware_version: firmware.version,
      });

      // 펌웨어 업데이트 이력 기록
      await this.auditLogService.create({
        action: 'FIRMWARE_UPDATE',
        resourceType: 'device',
        resourceId: device.id,
        oldValue: { firmwareId: device.firmwareId },
        newValue: { firmwareId: firmware.id },
        metadata: {
          firmwareVersion: firmware.version,
          firmwareFile: firmware.filePath,
        },
      });

      return {
        device: this.mapDeviceToProto(updatedDevice),
        message: 'Device firmware updated successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to update device firmware: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('CameraService', 'ConfigureStreamProfile')
  async configureStreamProfile(data: any) {
    this.logger.debug(`Configuring stream profile for device: ${data.device_id}`);
    
    try {
      const device = await this.deviceService.findOne(data.device_id);
      
      // 스트림 프로필 생성/업데이트
      const streamProfileData: CreateStreamProfileDto = {
        device_id: data.device_id,
        role: data.role,
        resolution: data.resolution,
        fps: data.frame_rate || 30,
        frameRate: data.frame_rate,
        bitrate: data.bitrate,
        codec: data.codec,
      };

      let streamProfile;
      const existingProfile = await this.streamProfileService.findByDeviceAndRole(
        data.device_id,
        data.role
      );

      if (existingProfile) {
        const updateData: UpdateStreamProfileDto = {
          id: existingProfile.id,
          ...streamProfileData
        };
        streamProfile = await this.streamProfileService.update(
          existingProfile.id,
          updateData
        );
      } else {
        streamProfile = await this.streamProfileService.create(streamProfileData);
      }

      // 설정 변경 이력 기록
      await this.auditLogService.create({
        action: 'STREAM_PROFILE_CONFIGURE',
        resourceType: 'stream_profile',
        resourceId: streamProfile.id,
        newValue: streamProfileData,
        metadata: {
          deviceId: data.device_id,
          role: data.role,
        },
      });

      return {
        stream_profile: this.mapStreamProfileToProto(streamProfile),
        message: 'Stream profile configured successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to configure stream profile: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('CameraService', 'GetDeviceStatistics')
  async getDeviceStatistics(data: { device_id?: string; partner_id?: string }) {
    this.logger.debug(`Getting device statistics`);
    
    try {
      const stats = {
        total_devices: 0,
        active_devices: 0,
        offline_devices: 0,
        models: {},
        firmware_versions: {},
        stream_profiles: {},
        health_status: {},
      };

      // 전체 통계 또는 특정 조건별 통계
      const devices = data.device_id
        ? [await this.deviceService.findOne(data.device_id)]
        : await this.deviceService.findAll({ partner_id: data.partner_id, page: 1, pageSize: 1000, sortDir: 'desc', includeTotal: false });

      stats.total_devices = devices.length;

      for (const device of devices) {
        // 상태별 분류
        const healthCheck = await this.healthCheckService.getLatestByDevice(device.id);
        if (healthCheck?.isHealthy) {
          stats.active_devices++;
        } else {
          stats.offline_devices++;
        }

        // 모델별 통계
        stats.models[device.modelCode] = (stats.models[device.modelCode] || 0) + 1;

        // 펌웨어 버전별 통계
        const firmwareVersion = device.firmwareVersion || 'unknown';
        stats.firmware_versions[firmwareVersion] = (stats.firmware_versions[firmwareVersion] || 0) + 1;

        // 스트림 프로필 통계
        const streamProfiles = await this.streamProfileService.findByDevice(device.id);
        streamProfiles.forEach(profile => {
          const key = `${profile.role}_${profile.resolution}`;
          stats.stream_profiles[key] = (stats.stream_profiles[key] || 0) + 1;
        });

        // 헬스 상태 통계
        const healthStatus = healthCheck?.status || 'unknown';
        stats.health_status[healthStatus] = (stats.health_status[healthStatus] || 0) + 1;
      }

      return {
        statistics: stats,
        generated_at: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Failed to get device statistics: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('CameraService', 'SearchDevices')
  async searchDevices(data: any) {
    this.logger.debug(`Searching devices: ${data.query}`);
    
    try {
      const searchCriteria = {
        query: data.query,
        model_code: data.model_code,
        partner_id: data.partner_id,
        status: data.status,
        firmware_version: data.firmware_version,
        location: data.location,
        tags: data.tags,
        page: data.page || 1,
        page_size: data.page_size || 20,
      };

      const devices = await this.deviceService.search(searchCriteria);
      const totalCount = await this.deviceService.count(searchCriteria);

      return {
        devices: devices.map(device => this.mapDeviceToProto(device)),
        pagination: {
          page: searchCriteria.page,
          page_size: searchCriteria.page_size,
          total_count: totalCount,
          total_pages: Math.ceil(totalCount / searchCriteria.page_size),
        },
        search_criteria: searchCriteria,
      };
    } catch (error) {
      this.logger.error(`Failed to search devices: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('CameraService', 'ValidateDeviceConfiguration')
  async validateDeviceConfiguration(data: { device_id: string }) {
    this.logger.debug(`Validating device configuration: ${data.device_id}`);
    
    try {
      const device = await this.deviceService.findOne(data.device_id);
      const networkInterfaces = await this.networkInterfaceService.findByDevice(data.device_id);
      const streamProfiles = await this.streamProfileService.findByDevice(data.device_id);
      const publishTargets = await this.publishTargetService.findByDevice(data.device_id);

      const validation = {
        is_valid: true,
        errors: [],
        warnings: [],
        recommendations: [],
      };

      // 네트워크 인터페이스 검증
      if (networkInterfaces.length === 0) {
        validation.errors.push('Device has no network interfaces configured');
        validation.is_valid = false;
      }

      // 기본 스트림 프로필 검증
      const mainProfile = streamProfiles.find(sp => sp.role === 'main');
      if (!mainProfile) {
        validation.warnings.push('Device has no main stream profile configured');
      }

      // 펌웨어 버전 검증
      if (!device.firmwareVersion) {
        validation.warnings.push('Device firmware version not specified');
      }

      // 네트워크 설정 검증
      const primaryInterface = networkInterfaces.find(ni => ni.isPrimary);
      if (!primaryInterface) {
        validation.errors.push('No primary network interface configured');
        validation.is_valid = false;
      }

      // 권장사항 생성
      if (streamProfiles.length < 2) {
        validation.recommendations.push('Consider adding sub stream profiles for better performance');
      }

      if (!device.tags || device.tags.length === 0) {
        validation.recommendations.push('Add tags to better organize and identify the device');
      }

      return {
        device_id: data.device_id,
        validation,
        checked_at: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Failed to validate device configuration: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('CameraService', 'GetDeviceDashboard')
  async getDeviceDashboard(data: { partner_id?: string }) {
    this.logger.debug(`Getting device dashboard`);
    
    try {
      const devices = await this.deviceService.findAll({ partner_id: data.partner_id, page: 1, pageSize: 1000, sortDir: 'desc', includeTotal: false });
      
      const dashboard = {
        overview: {
          total_devices: devices.length,
          online_devices: 0,
          offline_devices: 0,
          warning_devices: 0,
        },
        recent_activities: [],
        health_summary: {},
        firmware_distribution: {},
        location_distribution: {},
      };

      // 각 디바이스의 상태 확인
      for (const device of devices) {
        const healthCheck = await this.healthCheckService.getLatestByDevice(device.id);
        
        if (healthCheck?.isHealthy) {
          dashboard.overview.online_devices++;
        } else if (healthCheck?.status === 'warning') {
          dashboard.overview.warning_devices++;
        } else {
          dashboard.overview.offline_devices++;
        }

        // 펌웨어 분포
        const firmwareVersion = device.firmwareVersion || 'unknown';
        dashboard.firmware_distribution[firmwareVersion] = 
          (dashboard.firmware_distribution[firmwareVersion] || 0) + 1;

        // 위치 분포
        const location = device.location || 'unknown';
        dashboard.location_distribution[location] = 
          (dashboard.location_distribution[location] || 0) + 1;
      }

      // 최근 활동 (감사 로그)
      const recentLogs = await this.auditLogService.findRecent(10);
      dashboard.recent_activities = recentLogs.map(log => ({
        action: log.action,
        resource_type: log.resourceType,
        resource_id: log.resourceId,
        timestamp: log.createdAt,
        details: log.newValue,
      }));

      return {
        dashboard,
        generated_at: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Failed to get device dashboard: ${error.message}`);
      throw error;
    }
  }

  // =============================================================================
  // Helper Methods
  // =============================================================================

  private calculateDeviceStatus(device: any, healthCheck: any): string {
    if (!healthCheck) return 'unknown';
    if (healthCheck.isHealthy) return 'online';
    if (healthCheck.status === 'warning') return 'warning';
    return 'offline';
  }

  private isFirmwareCompatible(device: any, firmware: any): boolean {
    // 펌웨어 호환성 검사 로직
    return firmware.compatibleModels && firmware.compatibleModels.includes(device.modelCode);
  }

  private mapDeviceToProto(device: any) {
    return {
      id: device.id,
      model_code: device.modelCode,
      serial_number: device.serialNumber,
      partner_id: device.partnerId,
      location: device.location,
      firmware_version: device.firmwareVersion,
      status: device.status,
      tags: device.tags,
      created_at: device.createdAt,
      updated_at: device.updatedAt,
    };
  }

  private mapNetworkInterfaceToProto(networkInterface: any) {
    return {
      id: networkInterface.id,
      device_id: networkInterface.deviceId,
      name: networkInterface.name,
      type: networkInterface.type,
      ip_address: networkInterface.ipAddress,
      subnet_mask: networkInterface.subnetMask,
      gateway: networkInterface.gateway,
      is_primary: networkInterface.isPrimary,
      created_at: networkInterface.createdAt,
      updated_at: networkInterface.updatedAt,
    };
  }

  private mapStreamProfileToProto(streamProfile: any) {
    return {
      id: streamProfile.id,
      device_id: streamProfile.deviceId,
      role: streamProfile.role,
      resolution: streamProfile.resolution,
      frame_rate: streamProfile.frameRate,
      bitrate: streamProfile.bitrate,
      codec: streamProfile.codec,
      quality: streamProfile.quality,
      created_at: streamProfile.createdAt,
      updated_at: streamProfile.updatedAt,
    };
  }

  private mapPublishTargetToProto(publishTarget: any) {
    return {
      id: publishTarget.id,
      device_id: publishTarget.deviceId,
      name: publishTarget.name,
      url: publishTarget.url,
      protocol: publishTarget.protocol,
      is_active: publishTarget.isActive,
      created_at: publishTarget.createdAt,
      updated_at: publishTarget.updatedAt,
    };
  }

  private mapHealthCheckToProto(healthCheck: any) {
    return {
      id: healthCheck.id,
      device_id: healthCheck.deviceId,
      status: healthCheck.status,
      is_healthy: healthCheck.isHealthy,
      response_time: healthCheck.responseTime,
      error_message: healthCheck.errorMessage,
      checked_at: healthCheck.checkedAt,
      created_at: healthCheck.createdAt,
    };
  }
}
