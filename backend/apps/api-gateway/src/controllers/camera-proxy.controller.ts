import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthGuard } from '../guards/auth.guard';
import { RolesGuard, ROLES_KEY } from '../guards/roles.guard';
import { SetMetadata } from '@nestjs/common';

// Decorators
const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

@Controller('api/v1/camera')
@ApiTags('Camera Management')
@UseGuards(ThrottlerGuard, AuthGuard, RolesGuard)
@ApiBearerAuth()
export class CameraProxyController {
  private readonly logger = new Logger(CameraProxyController.name);

  constructor() {}

  @Post('devices')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Create a new camera device' })
  @ApiResponse({ status: 201, description: 'Device created successfully' })
  async createDevice(@Body() createDeviceDto: any, @Request() _req) {
    // Mock response for now
    return {
      id: '1',
      name: createDeviceDto.name,
      model: createDeviceDto.model,
      status: 'OFFLINE',
      createdAt: new Date().toISOString(),
    };
  }

  @Get('devices')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get list of camera devices' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Devices retrieved successfully' })
  async getDevices(@Query('page') page = 1, @Query('limit') limit = 10) {
    // Mock response for now
    return {
      data: [],
      total: 0,
      page,
      limit,
    };
  }

  @Get('devices/:id')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get device by ID' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Device retrieved successfully' })
  async getDevice(@Param('id') id: string) {
    // Mock response for now
    return {
      id,
      name: 'Camera Device',
      model: 'Model-X',
      status: 'ONLINE',
      createdAt: new Date().toISOString(),
    };
  }

  @Put('devices/:id')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Update device' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Device updated successfully' })
  async updateDevice(@Param('id') id: string, @Body() updateDeviceDto: any) {
    // Mock response for now
    return {
      id,
      ...updateDeviceDto,
      updatedAt: new Date().toISOString(),
    };
  }

  @Delete('devices/:id')
  @Roles('super-admin')
  @ApiOperation({ summary: 'Delete device' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Device deleted successfully' })
  async deleteDevice(@Param('id') _id: string) {
    // Mock response for now
    return {
      success: true,
      message: 'Device deleted successfully',
    };
  }

  @Get('devices/:id/status')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get device status' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Device status retrieved successfully' })
  async getDeviceStatus(@Param('id') id: string) {
    // Mock response for now
    return {
      deviceId: id,
      status: 'ONLINE',
      lastSeen: new Date().toISOString(),
      health: 'GOOD',
    };
  }

  @Post('devices/:id/stream-profiles')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Create stream profile' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 201, description: 'Stream profile created successfully' })
  async createStreamProfile(@Param('id') id: string, @Body() createStreamProfileDto: any) {
    // Mock response for now
    return {
      id: '1',
      deviceId: id,
      name: createStreamProfileDto.name,
      resolution: createStreamProfileDto.resolution,
      createdAt: new Date().toISOString(),
    };
  }

  @Get('devices/:id/stream-profiles')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get device stream profiles' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Stream profiles retrieved successfully' })
  async getStreamProfiles(@Param('id') id: string) {
    // Mock response for now
    return {
      deviceId: id,
      profiles: [],
    };
  }
}
