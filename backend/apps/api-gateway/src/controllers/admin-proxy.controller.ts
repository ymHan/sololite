import { Controller, Post, Get, Put, Delete, Body, Headers, Param, Query } from '@nestjs/common';
import { URLSearchParams } from 'url';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiParam, ApiQuery } from '@nestjs/swagger';
import { GatewayService } from '../services/gateway.service';
import {
  CreateAdminUserRequest,
  UpdateAdminUserRequest,
  CreateSystemConfigRequest,
  UpdateSystemConfigRequest,
} from '../types/admin.types';

@ApiTags('admin')
@Controller('api/v1/admin')
export class AdminProxyController {
  constructor(private readonly gatewayService: GatewayService) {}

  @Get('health')
  @ApiOperation({ 
    summary: '관리자 서비스 헬스 체크',
    description: '관리자 서비스의 상태를 확인합니다.'
  })
  @ApiResponse({ 
    status: 200, 
    description: '서비스 정상 작동',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        timestamp: { type: 'string', format: 'date-time' },
        service: { type: 'string', example: 'admin-service' },
        version: { type: 'string', example: '1.0.0' }
      }
    }
  })
  async getHealth() {
    return { status: 'ok', service: 'admin-proxy' };
  }

  // Admin User Management
  @Post('users')
  @ApiOperation({ summary: 'Create Admin User' })
  @ApiBody({ type: CreateAdminUserRequest })
  @ApiResponse({ status: 201, description: 'Admin user created successfully' })
  async createAdminUser(@Body() body: CreateAdminUserRequest) {
    return this.gatewayService.proxyRequest('admin', '/admin/users', 'POST', body);
  }

  @Get('users/:id')
  @ApiOperation({ summary: 'Get Admin User' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'Admin user retrieved successfully' })
  async getAdminUser(@Param('id') id: string) {
    return this.gatewayService.proxyRequest('admin', `/admin/users/${id}`, 'GET');
  }

  @Get('users')
  @ApiOperation({ summary: 'List Admin Users' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'role', required: false })
  @ApiQuery({ name: 'is_active', required: false })
  @ApiResponse({ status: 200, description: 'Admin users retrieved successfully' })
  async listAdminUsers(
    @Headers() headers: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('role') role?: string,
    @Query('is_active') isActive?: boolean,
  ) {
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());
    if (search) queryParams.append('search', search);
    if (role) queryParams.append('role', role);
    if (isActive !== undefined) queryParams.append('is_active', isActive.toString());

    const queryString = queryParams.toString();
    const url = queryString ? `/admin/users?${queryString}` : '/admin/users';

    return this.gatewayService.proxyRequest('admin', url, 'GET', null, headers);
  }

  @Put('users/:id')
  @ApiOperation({ summary: 'Update Admin User' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiBody({ type: UpdateAdminUserRequest })
  @ApiResponse({ status: 200, description: 'Admin user updated successfully' })
  async updateAdminUser(@Param('id') id: string, @Body() body: UpdateAdminUserRequest) {
    return this.gatewayService.proxyRequest('admin', `/admin/users/${id}`, 'PUT', body);
  }

  @Delete('users/:id')
  @ApiOperation({ summary: 'Delete Admin User' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'Admin user deleted successfully' })
  async deleteAdminUser(@Param('id') id: string) {
    return this.gatewayService.proxyRequest('admin', `/admin/users/${id}`, 'DELETE');
  }

  // System Config Management
  @Post('configs')
  @ApiOperation({ summary: 'Create System Config' })
  @ApiBody({ type: CreateSystemConfigRequest })
  @ApiResponse({ status: 201, description: 'System config created successfully' })
  async createSystemConfig(@Body() body: CreateSystemConfigRequest) {
    return this.gatewayService.proxyRequest('admin', '/admin/configs', 'POST', body);
  }

  @Get('configs/:configKey')
  @ApiOperation({ summary: 'Get System Config' })
  @ApiParam({ name: 'configKey', description: 'Config Key' })
  @ApiResponse({ status: 200, description: 'System config retrieved successfully' })
  async getSystemConfig(@Param('configKey') configKey: string) {
    return this.gatewayService.proxyRequest('admin', `/admin/configs/${configKey}`, 'GET');
  }

  @Get('configs')
  @ApiOperation({ summary: 'List System Configs' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiResponse({ status: 200, description: 'System configs retrieved successfully' })
  async listSystemConfigs(
    @Headers() headers: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());
    if (category) queryParams.append('category', category);
    if (search) queryParams.append('search', search);

    const queryString = queryParams.toString();
    const url = queryString ? `/admin/configs?${queryString}` : '/admin/configs';

    return this.gatewayService.proxyRequest('admin', url, 'GET', null, headers);
  }

  @Put('configs/:configKey')
  @ApiOperation({ summary: 'Update System Config' })
  @ApiParam({ name: 'configKey', description: 'Config Key' })
  @ApiBody({ type: UpdateSystemConfigRequest })
  @ApiResponse({ status: 200, description: 'System config updated successfully' })
  async updateSystemConfig(
    @Param('configKey') configKey: string,
    @Body() body: UpdateSystemConfigRequest,
  ) {
    return this.gatewayService.proxyRequest('admin', `/admin/configs/${configKey}`, 'PUT', body);
  }

  // Audit Log Management
  @Get('audit-logs')
  @ApiOperation({ summary: 'List Audit Logs' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'user_id', required: false })
  @ApiQuery({ name: 'action', required: false })
  @ApiQuery({ name: 'resource_type', required: false })
  @ApiQuery({ name: 'start_date', required: false })
  @ApiQuery({ name: 'end_date', required: false })
  @ApiResponse({ status: 200, description: 'Audit logs retrieved successfully' })
  async listAuditLogs(
    @Headers() headers: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('user_id') userId?: string,
    @Query('action') action?: string,
    @Query('resource_type') resourceType?: string,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
  ) {
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());
    if (userId) queryParams.append('user_id', userId);
    if (action) queryParams.append('action', action);
    if (resourceType) queryParams.append('resource_type', resourceType);
    if (startDate) queryParams.append('start_date', startDate);
    if (endDate) queryParams.append('end_date', endDate);

    const queryString = queryParams.toString();
    const url = queryString ? `/admin/audit-logs?${queryString}` : '/admin/audit-logs';

    return this.gatewayService.proxyRequest('admin', url, 'GET', null, headers);
  }
}
