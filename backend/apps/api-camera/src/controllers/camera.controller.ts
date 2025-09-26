import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { CameraService } from '../services/camera.service';
import { Model, Device } from '@libs/entities/camera-service';
import { Logger } from '@nestjs/common';
import { CameraRegistryDto, CameraRegistryResponseDto, CameraPtzControlDto, CameraPtzResponseDto } from '../dto/camera.dto';

@Controller('camera')
export class CameraController {
  private readonly logger = new Logger(CameraController.name);

  constructor(private readonly cameraService: CameraService) {}

  // =====================================================================
  // Health Check
  // =====================================================================

  @Get('health')
  async healthCheck() {
    return {
      success: true,
      message: 'Camera Service is healthy',
      timestamp: new Date().toISOString(),
      service: 'camera-service',
    };
  }

  // =====================================================================
  // Camera Registry
  // =====================================================================

  @Post('registry')
  @HttpCode(HttpStatus.OK)
  async registerCamera(@Body() registryDto: CameraRegistryDto): Promise<CameraRegistryResponseDto> {
    try {
      this.logger.log(`Registering camera: ${registryDto.camera_id} at ${registryDto.camera_ip}:${registryDto.camera_port}`);

      const cameraInfo = await this.cameraService.extractCameraInfo(registryDto);

      return {
        success: true,
        message: 'Camera information extracted successfully',
        data: cameraInfo,
      };
    } catch (error) {
      this.logger.error('Failed to register camera:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to extract camera information',
        data: null,
      };
    }
  }

  @Post('ptz/control')
  @HttpCode(HttpStatus.OK)
  async controlPtz(@Body() ptzDto: CameraPtzControlDto): Promise<CameraPtzResponseDto> {
    try {
      this.logger.log(`PTZ control: ${ptzDto.action} ${ptzDto.code} on ${ptzDto.camera_ip}:${ptzDto.camera_port}`);

      const ptzResult = await this.cameraService.controlPtz(ptzDto);

      return {
        success: true,
        message: 'PTZ control command executed successfully',
        data: ptzResult,
      };
    } catch (error) {
      this.logger.error('Failed to control PTZ:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to execute PTZ control command',
        data: null,
      };
    }
  }

  // =====================================================================
  // Model Management
  // =====================================================================

  @Post('models')
  @HttpCode(HttpStatus.CREATED)
  async createModel(@Body() data: Partial<Model>) {
    try {
      this.logger.log('Creating new camera model');

      const model = await this.cameraService.createModel(data);

      return {
        success: true,
        message: 'Model created successfully',
        data: model,
      };
    } catch (error) {
      this.logger.error('Failed to create model:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create model',
        data: null as any,
      };
    }
  }

  @Get('models')
  async listModels(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('search') search?: string,
  ) {
    try {
      this.logger.log('Listing camera models');

      const result = await this.cameraService.listModels(parseInt(page), parseInt(limit), search);

      return {
        success: true,
        message: 'Models retrieved successfully',
        data: result.models,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: Math.ceil(result.total / parseInt(limit)),
        },
      };
    } catch (error) {
      this.logger.error('Failed to list models:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list models',
        data: [] as any[],
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: 0,
          pages: 0,
        },
      };
    }
  }

  @Get('models/:id')
  async getModel(@Param('id') id: string) {
    try {
      this.logger.log(`Getting model: ${id}`);

      const model = await this.cameraService.getModel(id);

      return {
        success: true,
        message: 'Model retrieved successfully',
        data: model,
      };
    } catch (error) {
      this.logger.error('Failed to get model:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get model',
        data: null as any,
      };
    }
  }

  @Put('models/:id')
  async updateModel(@Param('id') id: string, @Body() data: Partial<Model>) {
    try {
      this.logger.log(`Updating model: ${id}`);

      const model = await this.cameraService.updateModel(id, data);

      return {
        success: true,
        message: 'Model updated successfully',
        data: model,
      };
    } catch (error) {
      this.logger.error('Failed to update model:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to update model',
        data: null as any,
      };
    }
  }

  @Delete('models/:id')
  async deleteModel(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting model: ${id}`);

      await this.cameraService.deleteModel(id);

      return {
        success: true,
        message: 'Model deleted successfully',
        data: { id },
      };
    } catch (error) {
      this.logger.error('Failed to delete model:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to delete model',
        data: null as any,
      };
    }
  }

  // =====================================================================
  // Device Management
  // =====================================================================

  @Post('devices')
  @HttpCode(HttpStatus.CREATED)
  async createDevice(@Body() data: Partial<Device>) {
    try {
      this.logger.log('Creating new camera device');

      const device = await this.cameraService.createDevice(data);

      return {
        success: true,
        message: 'Device created successfully',
        data: device,
      };
    } catch (error) {
      this.logger.error('Failed to create device:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create device',
        data: null as any,
      };
    }
  }

  @Get('devices')
  async listDevices(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('partnerId') partnerId?: string,
  ) {
    try {
      this.logger.log('Listing camera devices');

      const result = await this.cameraService.listDevices(
        parseInt(page),
        parseInt(limit),
        search,
        status,
        partnerId,
      );

      return {
        success: true,
        message: 'Devices retrieved successfully',
        data: result.devices,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: Math.ceil(result.total / parseInt(limit)),
        },
      };
    } catch (error) {
      this.logger.error('Failed to list devices:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list devices',
        data: [] as any[],
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: 0,
          pages: 0,
        },
      };
    }
  }

  @Get('devices/:id')
  async getDevice(@Param('id') id: string) {
    try {
      this.logger.log(`Getting device: ${id}`);

      const device = await this.cameraService.getDevice(id);

      return {
        success: true,
        message: 'Device retrieved successfully',
        data: device,
      };
    } catch (error) {
      this.logger.error('Failed to get device:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get device',
        data: null as any,
      };
    }
  }

  @Put('devices/:id')
  async updateDevice(@Param('id') id: string, @Body() data: Partial<Device>) {
    try {
      this.logger.log(`Updating device: ${id}`);

      const device = await this.cameraService.updateDevice(id, data);

      return {
        success: true,
        message: 'Device updated successfully',
        data: device,
      };
    } catch (error) {
      this.logger.error('Failed to update device:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to update device',
        data: null as any,
      };
    }
  }

  @Put('devices/:id/status')
  async updateDeviceStatus(
    @Param('id') id: string,
    @Body() data: { status: string; reason?: string },
  ) {
    try {
      this.logger.log(`Updating device status: ${id} to ${data.status}`);

      const device = await this.cameraService.updateDeviceStatus(id, data.status, data.reason);

      return {
        success: true,
        message: 'Device status updated successfully',
        data: device,
      };
    } catch (error) {
      this.logger.error('Failed to update device status:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to update device status',
        data: null as any,
      };
    }
  }

  @Delete('devices/:id')
  async deleteDevice(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting device: ${id}`);

      await this.cameraService.deleteDevice(id);

      return {
        success: true,
        message: 'Device deleted successfully',
        data: { id },
      };
    } catch (error) {
      this.logger.error('Failed to delete device:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to delete device',
        data: null as any,
      };
    }
  }
}
