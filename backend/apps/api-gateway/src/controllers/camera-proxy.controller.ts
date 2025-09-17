import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthGuard } from '../guards/auth.guard';
import { RolesGuard, ROLES_KEY } from '../guards/roles.guard';
import { SetMetadata } from '@nestjs/common';
import { GatewayService } from '../services/gateway.service';
import { AuthenticatedUser } from '../guards/auth.guard';

// Decorators
const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
const RequireSuperAdmin = () => SetMetadata('requireSuperAdmin', true);

@ApiTags('Camera Service Proxy')
@Controller('api/v1/camera')
@UseGuards(ThrottlerGuard, AuthGuard, RolesGuard)
@ApiBearerAuth()
export class CameraProxyController {
  private readonly logger = new Logger(CameraProxyController.name);

  constructor(private readonly gatewayService: GatewayService) {}

  @Post('devices')
  @Roles('admin', 'super-admin', 'camera-manager')
  @ApiOperation({ summary: 'Create a new camera device' })
  @ApiResponse({ status: 201, description: 'Device created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async createDevice(@Body() createDeviceDto: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Device creation request by user ${user.email}`);
    
    return this.gatewayService.routeCameraRequest('CreateDevice', createDeviceDto, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('devices/bulk')
  @Roles('admin', 'super-admin', 'camera-manager')
  @ApiOperation({ summary: 'Bulk create camera devices' })
  @ApiResponse({ status: 201, description: 'Devices created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async bulkCreateDevices(@Body() bulkCreateDto: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Bulk device creation request by user ${user.email}`);
    
    return this.gatewayService.routeCameraRequest('BulkCreateDevices', bulkCreateDto, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('devices')
  @Roles('admin', 'super-admin', 'camera-manager', 'camera-viewer')
  @ApiOperation({ summary: 'Get list of camera devices' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiQuery({ name: 'partnerId', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Devices retrieved successfully' })
  async getDevices(@Query() query: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Device list request by user ${user.email}`);
    
    // Filter by partner if user is not super admin
    const partnerId = user.isSuperAdmin ? query.partnerId : user.partnerId;
    
    return this.gatewayService.routeCameraRequest('ListDevices', {
      page: parseInt(query.page) || 1,
      page_size: parseInt(query.pageSize) || 20,
      partner_id: partnerId,
      status: query.status,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('devices/search')
  @Roles('admin', 'super-admin', 'camera-manager', 'camera-viewer')
  @ApiOperation({ summary: 'Search camera devices' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Search results retrieved successfully' })
  async searchDevices(@Query() query: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Device search request by user ${user.email}: ${query.query}`);
    
    return this.gatewayService.routeCameraRequest('SearchDevices', {
      query: query.query,
      page: parseInt(query.page) || 1,
      page_size: parseInt(query.pageSize) || 20,
      partner_id: user.isSuperAdmin ? query.partnerId : user.partnerId,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('devices/:id')
  @Roles('admin', 'super-admin', 'camera-manager', 'camera-viewer')
  @ApiOperation({ summary: 'Get camera device by ID' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Device retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Device not found' })
  async getDevice(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Device get request by user ${user.email} for device ${id}`);
    
    return this.gatewayService.routeCameraRequest('GetDevice', { id }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('devices/:id/status')
  @Roles('admin', 'super-admin', 'camera-manager', 'camera-viewer')
  @ApiOperation({ summary: 'Get comprehensive device status' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Device status retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Device not found' })
  async getDeviceStatus(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Device status request by user ${user.email} for device ${id}`);
    
    return this.gatewayService.routeCameraRequest('GetDeviceStatus', { device_id: id }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Put('devices/:id')
  @Roles('admin', 'super-admin', 'camera-manager')
  @ApiOperation({ summary: 'Update camera device' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Device updated successfully' })
  @ApiResponse({ status: 404, description: 'Device not found' })
  async updateDevice(@Param('id') id: string, @Body() updateDeviceDto: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Device update request by user ${user.email} for device ${id}`);
    
    return this.gatewayService.routeCameraRequest('UpdateDevice', {
      id,
      ...updateDeviceDto,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Delete('devices/:id')
  @Roles('admin', 'super-admin', 'camera-manager')
  @ApiOperation({ summary: 'Delete camera device' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Device deleted successfully' })
  @ApiResponse({ status: 404, description: 'Device not found' })
  async deleteDevice(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Device deletion request by user ${user.email} for device ${id}`);
    
    return this.gatewayService.routeCameraRequest('DeleteDevice', { id }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('devices/:id/firmware')
  @Roles('admin', 'super-admin', 'camera-manager')
  @ApiOperation({ summary: 'Update device firmware' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Firmware updated successfully' })
  @ApiResponse({ status: 404, description: 'Device or firmware not found' })
  async updateDeviceFirmware(@Param('id') id: string, @Body() firmwareDto: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Firmware update request by user ${user.email} for device ${id}`);
    
    return this.gatewayService.routeCameraRequest('UpdateDeviceFirmware', {
      device_id: id,
      firmware_id: firmwareDto.firmwareId,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('devices/:id/stream-profiles')
  @Roles('admin', 'super-admin', 'camera-manager', 'camera-viewer')
  @ApiOperation({ summary: 'Get device stream profiles' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Stream profiles retrieved successfully' })
  async getStreamProfiles(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Stream profiles request by user ${user.email} for device ${id}`);
    
    return this.gatewayService.routeCameraRequest('ListStreamProfiles', {
      device_id: id,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('devices/:id/stream-profiles')
  @Roles('admin', 'super-admin', 'camera-manager')
  @ApiOperation({ summary: 'Create stream profile for device' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 201, description: 'Stream profile created successfully' })
  async createStreamProfile(@Param('id') id: string, @Body() createProfileDto: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Stream profile creation request by user ${user.email} for device ${id}`);
    
    return this.gatewayService.routeCameraRequest('CreateStreamProfile', {
      device_id: id,
      ...createProfileDto,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('devices/:id/stream-profiles/configure')
  @Roles('admin', 'super-admin', 'camera-manager')
  @ApiOperation({ summary: 'Configure stream profile for device' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Stream profile configured successfully' })
  async configureStreamProfile(@Param('id') id: string, @Body() configureDto: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Stream profile configuration request by user ${user.email} for device ${id}`);
    
    return this.gatewayService.routeCameraRequest('ConfigureStreamProfile', {
      device_id: id,
      ...configureDto,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('devices/:id/validation')
  @Roles('admin', 'super-admin', 'camera-manager', 'camera-viewer')
  @ApiOperation({ summary: 'Validate device configuration' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Device configuration validated successfully' })
  async validateDeviceConfiguration(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Device validation request by user ${user.email} for device ${id}`);
    
    return this.gatewayService.routeCameraRequest('ValidateDeviceConfiguration', {
      device_id: id,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('statistics')
  @Roles('admin', 'super-admin', 'camera-manager')
  @ApiOperation({ summary: 'Get camera service statistics' })
  @ApiQuery({ name: 'partnerId', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Statistics retrieved successfully' })
  async getStatistics(@Query() query: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Statistics request by user ${user.email}`);
    
    const partnerId = user.isSuperAdmin ? query.partnerId : user.partnerId;
    
    return this.gatewayService.routeCameraRequest('GetDeviceStatistics', {
      partner_id: partnerId,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('dashboard')
  @Roles('admin', 'super-admin', 'camera-manager')
  @ApiOperation({ summary: 'Get camera service dashboard data' })
  @ApiQuery({ name: 'partnerId', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Dashboard data retrieved successfully' })
  async getDashboard(@Query() query: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Dashboard request by user ${user.email}`);
    
    const partnerId = user.isSuperAdmin ? query.partnerId : user.partnerId;
    
    return this.gatewayService.routeCameraRequest('GetDeviceDashboard', {
      partner_id: partnerId,
    }, {
      userId: user.id,
      partnerId: user.partnerId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
