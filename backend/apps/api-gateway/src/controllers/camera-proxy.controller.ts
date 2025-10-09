import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Query,
} from '@nestjs/common';
import { URLSearchParams } from 'url';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiParam, ApiQuery } from '@nestjs/swagger';
import { GatewayService } from '../services/gateway.service';

@ApiTags('camera')
@Controller('api/v1/camera')
export class CameraProxyController {
  constructor(private readonly gatewayService: GatewayService) {}

  // Health Check
  @Get('health')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: '카메라 서비스 헬스 체크',
    description: '카메라 서비스의 상태를 확인합니다.'
  })
  @ApiResponse({ 
    status: 200, 
    description: '서비스 정상 작동',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        timestamp: { type: 'string', format: 'date-time' },
        service: { type: 'string', example: 'camera-service' },
        version: { type: 'string', example: '1.0.0' }
      }
    }
  })
  @ApiResponse({ 
    status: 503, 
    description: '서비스 비정상 상태',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'error' },
        error: { type: 'string', example: 'Service unavailable' },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  async getHealth() {
    return this.gatewayService.proxyRequest('camera', '/camera/health', 'GET');
  }

  // Model Management
  @Post('models')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create Camera Model' })
  @ApiBody({ type: Object })
  @ApiResponse({ status: 201, description: 'Camera model created successfully' })
  async createModel(@Body() body: any) {
    return this.gatewayService.proxyRequest('camera', '/camera/models', 'POST', body);
  }

  @Get('models/list')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List Camera Models' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Page size' })
  @ApiQuery({ name: 'search', required: false, description: 'Search term' })
  @ApiResponse({ status: 200, description: 'Camera models retrieved successfully' })
  async listModels(
    @Headers() headers: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
  ) {
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());
    if (search) queryParams.append('search', search);

    const queryString = queryParams.toString();
    const url = queryString ? `/camera/models?${queryString}` : '/camera/models';

    return this.gatewayService.proxyRequest('camera', url, 'GET', null, headers);
  }

  @Get('models/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get Camera Model' })
  @ApiParam({ name: 'id', description: 'Model ID' })
  @ApiResponse({ status: 200, description: 'Camera model retrieved successfully' })
  async getModel(@Param('id') id: string) {
    return this.gatewayService.proxyRequest('camera', `/camera/models/${id}`, 'GET');
  }

  @Put('models/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update Camera Model' })
  @ApiParam({ name: 'id', description: 'Model ID' })
  @ApiBody({ type: Object })
  @ApiResponse({ status: 200, description: 'Camera model updated successfully' })
  async updateModel(@Param('id') id: string, @Body() body: any) {
    return this.gatewayService.proxyRequest('camera', `/camera/models/${id}`, 'PUT', body);
  }

  @Delete('models/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete Camera Model' })
  @ApiParam({ name: 'id', description: 'Model ID' })
  @ApiResponse({ status: 200, description: 'Camera model deleted successfully' })
  async deleteModel(@Param('id') id: string) {
    return this.gatewayService.proxyRequest('camera', `/camera/models/${id}`, 'DELETE');
  }

  // Device Management
  @Post('devices')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create Camera Device' })
  @ApiBody({ type: Object })
  @ApiResponse({ status: 201, description: 'Camera device created successfully' })
  async createDevice(@Body() body: any) {
    return this.gatewayService.proxyRequest('camera', '/camera/devices', 'POST', body);
  }

  @Get('devices/list')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List Camera Devices' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Page size' })
  @ApiQuery({ name: 'search', required: false, description: 'Search term' })
  @ApiQuery({ name: 'status', required: false, description: 'Device status' })
  @ApiQuery({ name: 'partnerId', required: false, description: 'Partner ID' })
  @ApiResponse({ status: 200, description: 'Camera devices retrieved successfully' })
  async listDevices(
    @Headers() headers: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('partnerId') partnerId?: string,
  ) {
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());
    if (search) queryParams.append('search', search);
    if (status) queryParams.append('status', status);
    if (partnerId) queryParams.append('partnerId', partnerId);

    const queryString = queryParams.toString();
    const url = queryString ? `/camera/devices?${queryString}` : '/camera/devices';

    return this.gatewayService.proxyRequest('camera', url, 'GET', null, headers);
  }

  @Get('devices/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get Camera Device' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Camera device retrieved successfully' })
  async getDevice(@Param('id') id: string) {
    return this.gatewayService.proxyRequest('camera', `/camera/devices/${id}`, 'GET');
  }

  @Put('devices/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update Camera Device' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiBody({ type: Object })
  @ApiResponse({ status: 200, description: 'Camera device updated successfully' })
  async updateDevice(@Param('id') id: string, @Body() body: any) {
    return this.gatewayService.proxyRequest('camera', `/camera/devices/${id}`, 'PUT', body);
  }

  @Put('devices/:id/status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update Camera Device Status' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiBody({ type: Object })
  @ApiResponse({ status: 200, description: 'Camera device status updated successfully' })
  async updateDeviceStatus(@Param('id') id: string, @Body() body: any) {
    return this.gatewayService.proxyRequest('camera', `/camera/devices/${id}/status`, 'PUT', body);
  }

  @Delete('devices/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete Camera Device' })
  @ApiParam({ name: 'id', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Camera device deleted successfully' })
  async deleteDevice(@Param('id') id: string) {
    return this.gatewayService.proxyRequest('camera', `/camera/devices/${id}`, 'DELETE');
  }

  // Network Interface Management
  @Post('devices/:deviceId/network-interfaces')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create Network Interface' })
  @ApiParam({ name: 'deviceId', description: 'Device ID' })
  @ApiBody({ type: Object })
  @ApiResponse({ status: 201, description: 'Network interface created successfully' })
  async createNetworkInterface(@Param('deviceId') deviceId: string, @Body() body: any) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/devices/${deviceId}/network-interfaces`,
      'POST',
      body,
    );
  }

  @Get('devices/:deviceId/network-interfaces')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List Network Interfaces' })
  @ApiParam({ name: 'deviceId', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Network interfaces retrieved successfully' })
  async listNetworkInterfaces(@Param('deviceId') deviceId: string) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/devices/${deviceId}/network-interfaces`,
      'GET',
    );
  }

  // Stream Profile Management
  @Post('devices/:deviceId/stream-profiles')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create Stream Profile' })
  @ApiParam({ name: 'deviceId', description: 'Device ID' })
  @ApiBody({ type: Object })
  @ApiResponse({ status: 201, description: 'Stream profile created successfully' })
  async createStreamProfile(@Param('deviceId') deviceId: string, @Body() body: any) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/devices/${deviceId}/stream-profiles`,
      'POST',
      body,
    );
  }

  @Get('devices/:deviceId/stream-profiles')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List Stream Profiles' })
  @ApiParam({ name: 'deviceId', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Stream profiles retrieved successfully' })
  async listStreamProfiles(@Param('deviceId') deviceId: string) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/devices/${deviceId}/stream-profiles`,
      'GET',
    );
  }

  // Publish Target Management
  @Post('devices/:deviceId/publish-targets')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create Publish Target' })
  @ApiParam({ name: 'deviceId', description: 'Device ID' })
  @ApiBody({ type: Object })
  @ApiResponse({ status: 201, description: 'Publish target created successfully' })
  async createPublishTarget(@Param('deviceId') deviceId: string, @Body() body: any) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/devices/${deviceId}/publish-targets`,
      'POST',
      body,
    );
  }

  @Get('devices/:deviceId/publish-targets')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List Publish Targets' })
  @ApiParam({ name: 'deviceId', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Publish targets retrieved successfully' })
  async listPublishTargets(@Param('deviceId') deviceId: string) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/devices/${deviceId}/publish-targets`,
      'GET',
    );
  }

  // Health Check Management
  @Get('devices/:deviceId/health-checks')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List Health Checks' })
  @ApiParam({ name: 'deviceId', description: 'Device ID' })
  @ApiResponse({ status: 200, description: 'Health checks retrieved successfully' })
  async listHealthChecks(@Param('deviceId') deviceId: string) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/devices/${deviceId}/health-checks`,
      'GET',
    );
  }

  // Audit Log Management
  @Get('audit-logs')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List Audit Logs' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Page size' })
  @ApiQuery({ name: 'entityType', required: false, description: 'Entity type' })
  @ApiQuery({ name: 'entityId', required: false, description: 'Entity ID' })
  @ApiQuery({ name: 'action', required: false, description: 'Action type' })
  @ApiResponse({ status: 200, description: 'Audit logs retrieved successfully' })
  async listAuditLogs(
    @Headers() headers: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('entityType') entityType?: string,
    @Query('entityId') entityId?: string,
    @Query('action') action?: string,
  ) {
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());
    if (entityType) queryParams.append('entityType', entityType);
    if (entityId) queryParams.append('entityId', entityId);
    if (action) queryParams.append('action', action);

    const queryString = queryParams.toString();
    const url = queryString ? `/camera/audit-logs?${queryString}` : '/camera/audit-logs';

    return this.gatewayService.proxyRequest('camera', url, 'GET', null, headers);
  }

  // Device Status History
  @Get('devices/:deviceId/status-history')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List Device Status History' })
  @ApiParam({ name: 'deviceId', description: 'Device ID' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Page size' })
  @ApiResponse({ status: 200, description: 'Device status history retrieved successfully' })
  async listDeviceStatusHistory(
    @Param('deviceId') deviceId: string,
    @Headers() headers: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());

    const queryString = queryParams.toString();
    const url = queryString
      ? `/camera/devices/${deviceId}/status-history?${queryString}`
      : `/camera/devices/${deviceId}/status-history`;

    return this.gatewayService.proxyRequest('camera', url, 'GET', null, headers);
  }
}
