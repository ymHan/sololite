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

@Controller('api/v1/admin')
export class AdminProxyController {
  constructor(private readonly gatewayService: GatewayService) {}

  @Get('health')
  @ApiTags('Admin - Management')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin Service Health Check' })
  @ApiResponse({ status: 200, description: 'Service is healthy' })
  async getHealth() {
    return this.gatewayService.proxyRequest('admin', '/admin/health', 'GET');
  }

  // Admin Users Management
  @Post('users')
  @ApiTags('Admin - Users')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '관리자 사용자 생성' })
  @ApiResponse({ status: 201, description: '관리자 생성 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        username: { type: 'string', example: 'admin_user' },
        email: { type: 'string', example: 'admin@example.com' },
        password: { type: 'string', example: 'SecurePassword123!' },
        first_name: { type: 'string', example: '홍' },
        last_name: { type: 'string', example: '길동' },
        role: { type: 'string', enum: ['SUPER_ADMIN', 'ADMIN', 'OPERATOR'], example: 'ADMIN' },
        permissions: { type: 'string', example: '{"users":"read,write","configs":"read"}' },
        created_by: { type: 'string', example: 'super-admin-id' },
      },
      required: ['username', 'email', 'password', 'first_name', 'last_name', 'role'],
    },
  })
  async createAdminUser(
    @Body() body: Record<string, unknown>,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest('admin', '/admin/users', 'POST', body, headers);
  }

  @Get('users/:id')
  @ApiTags('Admin - Users')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '관리자 사용자 조회' })
  @ApiResponse({ status: 200, description: '관리자 조회 성공' })
  @ApiResponse({ status: 404, description: '관리자를 찾을 수 없음' })
  @ApiParam({ name: 'id', description: '관리자 사용자 ID' })
  async getAdminUser(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/users/${id}`,
      'GET',
      undefined,
      headers,
    );
  }

  @Get('users')
  @ApiTags('Admin - Users')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '관리자 사용자 목록 조회' })
  @ApiResponse({ status: 200, description: '관리자 목록 조회 성공' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지 크기' })
  @ApiQuery({ name: 'search', required: false, description: '검색어 (이름, 이메일)' })
  @ApiQuery({ name: 'role', required: false, description: '역할 필터' })
  @ApiQuery({ name: 'is_active', required: false, description: '활성 상태 필터' })
  async listAdminUsers(
    @Headers() headers: Record<string, string>,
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

    const path = `/admin/users${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('admin', path, 'GET', undefined, headers);
  }

  @Put('users/:id')
  @ApiTags('Admin - Users')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '관리자 사용자 수정' })
  @ApiResponse({ status: 200, description: '관리자 수정 성공' })
  @ApiResponse({ status: 404, description: '관리자를 찾을 수 없음' })
  @ApiParam({ name: 'id', description: '관리자 사용자 ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        username: { type: 'string', example: 'updated_username' },
        email: { type: 'string', example: 'updated@example.com' },
        first_name: { type: 'string', example: '홍' },
        last_name: { type: 'string', example: '길동' },
        role: { type: 'string', enum: ['SUPER_ADMIN', 'ADMIN', 'OPERATOR'], example: 'ADMIN' },
        permissions: { type: 'string', example: '{"users":"read,write","configs":"read"}' },
        is_active: { type: 'boolean', example: true },
      },
    },
  })
  async updateAdminUser(
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest('admin', `/admin/users/${id}`, 'PUT', body, headers);
  }

  @Delete('users/:id')
  @ApiTags('Admin - Users')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '관리자 사용자 삭제' })
  @ApiResponse({ status: 200, description: '관리자 삭제 성공' })
  @ApiResponse({ status: 404, description: '관리자를 찾을 수 없음' })
  @ApiParam({ name: 'id', description: '관리자 사용자 ID' })
  async deleteAdminUser(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/users/${id}`,
      'DELETE',
      undefined,
      headers,
    );
  }

  // System Configs Management
  @Post('configs')
  @ApiTags('Admin - System Configs')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '시스템 설정 생성' })
  @ApiResponse({ status: 201, description: '시스템 설정 생성 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        config_key: { type: 'string', example: 'max_upload_size' },
        category: { type: 'string', example: 'system' },
        config_value: { type: 'string', example: '10485760' },
        description: { type: 'string', example: '최대 업로드 크기 (바이트)' },
        value_type: {
          type: 'string',
          enum: ['STRING', 'NUMBER', 'BOOLEAN', 'JSON'],
          example: 'NUMBER',
        },
        is_encrypted: { type: 'boolean', example: false },
      },
      required: ['config_key', 'config_value', 'value_type'],
    },
  })
  async createSystemConfig(
    @Body() body: Record<string, unknown>,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest('admin', '/admin/configs', 'POST', body, headers);
  }

  @Get('configs/:configKey')
  @ApiTags('Admin - System Configs')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '시스템 설정 조회' })
  @ApiResponse({ status: 200, description: '시스템 설정 조회 성공' })
  @ApiResponse({ status: 404, description: '설정을 찾을 수 없음' })
  @ApiParam({ name: 'configKey', description: '설정 키' })
  async getSystemConfig(
    @Param('configKey') configKey: string,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/configs/${configKey}`,
      'GET',
      undefined,
      headers,
    );
  }

  @Get('configs')
  @ApiTags('Admin - System Configs')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '시스템 설정 목록 조회' })
  @ApiResponse({ status: 200, description: '시스템 설정 목록 조회 성공' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지 크기' })
  @ApiQuery({ name: 'category', required: false, description: '카테고리 필터' })
  @ApiQuery({ name: 'search', required: false, description: '검색어 (키, 설명)' })
  async listSystemConfigs(
    @Headers() headers: Record<string, string>,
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

    const path = `/admin/configs${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('admin', path, 'GET', undefined, headers);
  }

  @Put('configs/:configKey')
  @ApiTags('Admin - System Configs')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '시스템 설정 수정' })
  @ApiResponse({ status: 200, description: '시스템 설정 수정 성공' })
  @ApiResponse({ status: 404, description: '설정을 찾을 수 없음' })
  @ApiParam({ name: 'configKey', description: '설정 키' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        config_value: { type: 'string', example: '20971520' },
        description: { type: 'string', example: '업데이트된 설명' },
        is_active: { type: 'boolean', example: true },
      },
    },
  })
  async updateSystemConfig(
    @Param('configKey') configKey: string,
    @Body() body: Record<string, unknown>,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/configs/${configKey}`,
      'PUT',
      body,
      headers,
    );
  }

  // Audit Logs
  @Get('audit-logs')
  @ApiTags('Admin - Audit Logs')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '감사 로그 목록 조회' })
  @ApiResponse({ status: 200, description: '감사 로그 목록 조회 성공' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지 크기' })
  @ApiQuery({ name: 'user_id', required: false, description: '사용자 ID 필터' })
  @ApiQuery({ name: 'action', required: false, description: '액션 필터' })
  @ApiQuery({ name: 'resource_type', required: false, description: '리소스 타입 필터' })
  @ApiQuery({ name: 'start_date', required: false, description: '시작 날짜 (ISO 8601)' })
  @ApiQuery({ name: 'end_date', required: false, description: '종료 날짜 (ISO 8601)' })
  async listAuditLogs(
    @Headers() headers: Record<string, string>,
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

    const path = `/admin/audit-logs${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('admin', path, 'GET', undefined, headers);
  }
}
