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
import { CreateModelDto, UpdateModelDto } from '../dto/model.dto';
import { CreateDeviceDto, UpdateDeviceDto } from '../dto/device.dto';
import { CreateStreamProfileDto, UpdateStreamProfileDto } from '../dto/stream-profile.dto';

// gRPC 요청/응답 타입들
type CreateModelRequest = any;
type UpdateModelRequest = any;
type GetModelRequest = { id: string };
type DeleteModelRequest = { id: string };
type ListModelsRequest = any;
type ListModelsResponse = any;

type CreateDeviceRequest = any;
type UpdateDeviceRequest = any;
type GetDeviceRequest = { id: string };
type DeleteDeviceRequest = { id: string };
type ListDevicesRequest = any;
type ListDevicesResponse = any;

type CreateNetworkInterfaceRequest = any;
type UpdateNetworkInterfaceRequest = any;
type GetNetworkInterfaceRequest = { id: string };
type DeleteNetworkInterfaceRequest = { id: string };
type ListNetworkInterfacesRequest = any;
type ListNetworkInterfacesResponse = any;

type CreateStreamProfileRequest = any;
type UpdateStreamProfileRequest = any;
type GetStreamProfileRequest = { id: string };
type DeleteStreamProfileRequest = { id: string };
type ListStreamProfilesRequest = any;
type ListStreamProfilesResponse = any;

type CreatePublishTargetRequest = any;
type UpdatePublishTargetRequest = any;
type GetPublishTargetRequest = { id: string };
type DeletePublishTargetRequest = { id: string };
type ListPublishTargetsRequest = any;
type ListPublishTargetsResponse = any;

type CreateFirmwareRequest = any;
type UpdateFirmwareRequest = any;
type GetFirmwareRequest = { id: string };
type DeleteFirmwareRequest = { id: string };
type ListFirmwaresRequest = any;
type ListFirmwaresResponse = any;

type CreateHealthCheckRequest = any;
type UpdateHealthCheckRequest = any;
type GetHealthCheckRequest = { id: string };
type DeleteHealthCheckRequest = { id: string };
type ListHealthChecksRequest = any;
type ListHealthChecksResponse = any;

type GetCameraAuditLogRequest = { id: number };
type ListCameraAuditLogsRequest = any;
type ListCameraAuditLogsResponse = any;

@Controller()
export class CameraController {
  private readonly logger = new Logger(CameraController.name);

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
  // MODEL CRUD
  // =============================================================================

  @GrpcMethod('CameraService', 'CreateModel')
  async createModel(request: CreateModelRequest) {
    try {
      this.logger.debug('CreateModel request:', request);
      return await this.modelService.create(request);
    } catch (error) {
      this.logger.error('CreateModel error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'GetModel')
  async getModel(request: GetModelRequest) {
    try {
      this.logger.debug('GetModel request:', request);
      return await this.modelService.findOne(request.id);
    } catch (error) {
      this.logger.error('GetModel error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'ListModels')
  async listModels(request: ListModelsRequest): Promise<ListModelsResponse> {
    try {
      this.logger.debug('ListModels request:', request);
      const models = await this.modelService.findAll(request);
      return { models };
    } catch (error) {
      this.logger.error('ListModels error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'UpdateModel')
  async updateModel(request: UpdateModelRequest) {
    try {
      this.logger.debug('UpdateModel request:', request);
      const { id, ...updateData } = request;
      return await this.modelService.update(id, updateData);
    } catch (error) {
      this.logger.error('UpdateModel error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'DeleteModel')
  async deleteModel(request: DeleteModelRequest) {
    try {
      this.logger.debug('DeleteModel request:', request);
      await this.modelService.remove(request.id);
      return {};
    } catch (error) {
      this.logger.error('DeleteModel error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  // =============================================================================
  // DEVICE CRUD
  // =============================================================================

  @GrpcMethod('CameraService', 'CreateDevice')
  async createDevice(request: CreateDeviceRequest) {
    try {
      this.logger.debug('CreateDevice request:', request);
      return await this.deviceService.create(request);
    } catch (error) {
      this.logger.error('CreateDevice error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'GetDevice')
  async getDevice(request: GetDeviceRequest) {
    try {
      this.logger.debug('GetDevice request:', request);
      return await this.deviceService.findOne(request.id);
    } catch (error) {
      this.logger.error('GetDevice error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'ListDevices')
  async listDevices(request: ListDevicesRequest): Promise<ListDevicesResponse> {
    try {
      this.logger.debug('ListDevices request:', request);
      const devices = await this.deviceService.findAll(request);
      return { devices };
    } catch (error) {
      this.logger.error('ListDevices error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'UpdateDevice')
  async updateDevice(request: UpdateDeviceRequest) {
    try {
      this.logger.debug('UpdateDevice request:', request);
      const { id, ...updateData } = request;
      return await this.deviceService.update(id, updateData);
    } catch (error) {
      this.logger.error('UpdateDevice error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'DeleteDevice')
  async deleteDevice(request: DeleteDeviceRequest) {
    try {
      this.logger.debug('DeleteDevice request:', request);
      await this.deviceService.remove(request.id);
      return {};
    } catch (error) {
      this.logger.error('DeleteDevice error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  // =============================================================================
  // NETWORK INTERFACE CRUD
  // =============================================================================

  @GrpcMethod('CameraService', 'CreateNetworkInterface')
  async createNetworkInterface(request: CreateNetworkInterfaceRequest) {
    try {
      this.logger.debug('CreateNetworkInterface request:', request);
      return await this.networkInterfaceService.create(request);
    } catch (error) {
      this.logger.error('CreateNetworkInterface error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'GetNetworkInterface')
  async getNetworkInterface(request: GetNetworkInterfaceRequest) {
    try {
      this.logger.debug('GetNetworkInterface request:', request);
      return await this.networkInterfaceService.findOne(request.id);
    } catch (error) {
      this.logger.error('GetNetworkInterface error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'ListNetworkInterfaces')
  async listNetworkInterfaces(
    request: ListNetworkInterfacesRequest,
  ): Promise<ListNetworkInterfacesResponse> {
    try {
      this.logger.debug('ListNetworkInterfaces request:', request);
      const networkInterfaces = await this.networkInterfaceService.findAll(request);
      return { network_interfaces: networkInterfaces };
    } catch (error) {
      this.logger.error('ListNetworkInterfaces error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'UpdateNetworkInterface')
  async updateNetworkInterface(request: UpdateNetworkInterfaceRequest) {
    try {
      this.logger.debug('UpdateNetworkInterface request:', request);
      const { id, ...updateData } = request;
      return await this.networkInterfaceService.update(id, updateData);
    } catch (error) {
      this.logger.error('UpdateNetworkInterface error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'DeleteNetworkInterface')
  async deleteNetworkInterface(request: DeleteNetworkInterfaceRequest) {
    try {
      this.logger.debug('DeleteNetworkInterface request:', request);
      await this.networkInterfaceService.remove(request.id);
      return {};
    } catch (error) {
      this.logger.error('DeleteNetworkInterface error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  // =============================================================================
  // STREAM PROFILE CRUD
  // =============================================================================

  @GrpcMethod('CameraService', 'CreateStreamProfile')
  async createStreamProfile(request: CreateStreamProfileRequest) {
    try {
      this.logger.debug('CreateStreamProfile request:', request);
      return await this.streamProfileService.create(request);
    } catch (error) {
      this.logger.error('CreateStreamProfile error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'GetStreamProfile')
  async getStreamProfile(request: GetStreamProfileRequest) {
    try {
      this.logger.debug('GetStreamProfile request:', request);
      return await this.streamProfileService.findOne(request.id);
    } catch (error) {
      this.logger.error('GetStreamProfile error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'ListStreamProfiles')
  async listStreamProfiles(
    request: ListStreamProfilesRequest,
  ): Promise<ListStreamProfilesResponse> {
    try {
      this.logger.debug('ListStreamProfiles request:', request);
      const profiles = await this.streamProfileService.findAll(request);
      return { profiles };
    } catch (error) {
      this.logger.error('ListStreamProfiles error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'UpdateStreamProfile')
  async updateStreamProfile(request: UpdateStreamProfileRequest) {
    try {
      this.logger.debug('UpdateStreamProfile request:', request);
      const { id, ...updateData } = request;
      return await this.streamProfileService.update(id, updateData);
    } catch (error) {
      this.logger.error('UpdateStreamProfile error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'DeleteStreamProfile')
  async deleteStreamProfile(request: DeleteStreamProfileRequest) {
    try {
      this.logger.debug('DeleteStreamProfile request:', request);
      await this.streamProfileService.remove(request.id);
      return {};
    } catch (error) {
      this.logger.error('DeleteStreamProfile error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  // =============================================================================
  // PUBLISH TARGET CRUD
  // =============================================================================

  @GrpcMethod('CameraService', 'CreatePublishTarget')
  async createPublishTarget(request: CreatePublishTargetRequest) {
    try {
      this.logger.debug('CreatePublishTarget request:', request);
      return await this.publishTargetService.create(request);
    } catch (error) {
      this.logger.error('CreatePublishTarget error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'GetPublishTarget')
  async getPublishTarget(request: GetPublishTargetRequest) {
    try {
      this.logger.debug('GetPublishTarget request:', request);
      return await this.publishTargetService.findOne(request.id);
    } catch (error) {
      this.logger.error('GetPublishTarget error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'ListPublishTargets')
  async listPublishTargets(
    request: ListPublishTargetsRequest,
  ): Promise<ListPublishTargetsResponse> {
    try {
      this.logger.debug('ListPublishTargets request:', request);
      const targets = await this.publishTargetService.findAll(request);
      return { targets };
    } catch (error) {
      this.logger.error('ListPublishTargets error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'UpdatePublishTarget')
  async updatePublishTarget(request: UpdatePublishTargetRequest) {
    try {
      this.logger.debug('UpdatePublishTarget request:', request);
      const { id, ...updateData } = request;
      return await this.publishTargetService.update(id, updateData);
    } catch (error) {
      this.logger.error('UpdatePublishTarget error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'DeletePublishTarget')
  async deletePublishTarget(request: DeletePublishTargetRequest) {
    try {
      this.logger.debug('DeletePublishTarget request:', request);
      await this.publishTargetService.remove(request.id);
      return {};
    } catch (error) {
      this.logger.error('DeletePublishTarget error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  // =============================================================================
  // FIRMWARE CRUD
  // =============================================================================

  @GrpcMethod('CameraService', 'CreateFirmware')
  async createFirmware(request: CreateFirmwareRequest) {
    try {
      this.logger.debug('CreateFirmware request:', request);
      return await this.firmwareService.create(request);
    } catch (error) {
      this.logger.error('CreateFirmware error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'GetFirmware')
  async getFirmware(request: GetFirmwareRequest) {
    try {
      this.logger.debug('GetFirmware request:', request);
      return await this.firmwareService.findOne(request.id);
    } catch (error) {
      this.logger.error('GetFirmware error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'ListFirmwares')
  async listFirmwares(request: ListFirmwaresRequest): Promise<ListFirmwaresResponse> {
    try {
      this.logger.debug('ListFirmwares request:', request);
      const firmwares = await this.firmwareService.findAll(request);
      return { firmwares };
    } catch (error) {
      this.logger.error('ListFirmwares error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'UpdateFirmware')
  async updateFirmware(request: UpdateFirmwareRequest) {
    try {
      this.logger.debug('UpdateFirmware request:', request);
      const { id, ...updateData } = request;
      return await this.firmwareService.update(id, updateData);
    } catch (error) {
      this.logger.error('UpdateFirmware error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'DeleteFirmware')
  async deleteFirmware(request: DeleteFirmwareRequest) {
    try {
      this.logger.debug('DeleteFirmware request:', request);
      await this.firmwareService.remove(request.id);
      return {};
    } catch (error) {
      this.logger.error('DeleteFirmware error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  // =============================================================================
  // HEALTH CHECK CRUD
  // =============================================================================

  @GrpcMethod('CameraService', 'CreateHealthCheck')
  async createHealthCheck(request: CreateHealthCheckRequest) {
    try {
      this.logger.debug('CreateHealthCheck request:', request);
      return await this.healthCheckService.create(request);
    } catch (error) {
      this.logger.error('CreateHealthCheck error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'GetHealthCheck')
  async getHealthCheck(request: GetHealthCheckRequest) {
    try {
      this.logger.debug('GetHealthCheck request:', request);
      return await this.healthCheckService.findOne(request.id);
    } catch (error) {
      this.logger.error('GetHealthCheck error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'ListHealthChecks')
  async listHealthChecks(request: ListHealthChecksRequest): Promise<ListHealthChecksResponse> {
    try {
      this.logger.debug('ListHealthChecks request:', request);
      const healthChecks = await this.healthCheckService.findAll(request);
      return { health_checks: healthChecks };
    } catch (error) {
      this.logger.error('ListHealthChecks error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'UpdateHealthCheck')
  async updateHealthCheck(request: UpdateHealthCheckRequest) {
    try {
      this.logger.debug('UpdateHealthCheck request:', request);
      const { id, ...updateData } = request;
      return await this.healthCheckService.update(id, updateData);
    } catch (error) {
      this.logger.error('UpdateHealthCheck error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'DeleteHealthCheck')
  async deleteHealthCheck(request: DeleteHealthCheckRequest) {
    try {
      this.logger.debug('DeleteHealthCheck request:', request);
      await this.healthCheckService.remove(request.id);
      return {};
    } catch (error) {
      this.logger.error('DeleteHealthCheck error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  // =============================================================================
  // AUDIT LOG
  // =============================================================================

  @GrpcMethod('CameraService', 'GetCameraAuditLog')
  async getCameraAuditLog(request: GetCameraAuditLogRequest) {
    try {
      this.logger.debug('GetCameraAuditLog request:', request);
      return await this.auditLogService.findOne(request.id);
    } catch (error) {
      this.logger.error('GetCameraAuditLog error:', error);
      if (error.status === 404) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }

  @GrpcMethod('CameraService', 'ListCameraAuditLogs')
  async listCameraAuditLogs(
    request: ListCameraAuditLogsRequest,
  ): Promise<ListCameraAuditLogsResponse> {
    try {
      this.logger.debug('ListCameraAuditLogs request:', request);
      const auditLogs = await this.auditLogService.findAll(request);
      return { audit_logs: auditLogs };
    } catch (error) {
      this.logger.error('ListCameraAuditLogs error:', error);
      throw new RpcException({
        code: 13, // INTERNAL
        message: error.message,
      });
    }
  }
}
