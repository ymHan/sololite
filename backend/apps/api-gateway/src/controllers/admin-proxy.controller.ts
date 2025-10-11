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
  @ApiTags('Admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin Service Health Check' })
  @ApiResponse({ status: 200, description: 'Service is healthy' })
  async getHealth() {
    return this.gatewayService.proxyRequest('admin', '/admin/health', 'GET');
  }

  // Admin Users Management
  @Post('users')
  @ApiTags('Admin')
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
  @ApiTags('Admin')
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
  @ApiTags('Admin')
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
  @ApiTags('Admin')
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
  @ApiTags('Admin')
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
  @ApiTags('Admin')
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
  @ApiTags('Admin')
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
  @ApiTags('Admin')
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
  @ApiTags('Admin')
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
  @ApiTags('Admin')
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

  // =====================================================================
  // Permissions Management
  // =====================================================================

  @Post('permissions')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Admin')
  @ApiOperation({
    summary: '권한 생성',
    description: '새로운 권한을 생성합니다.',
  })
  async createPermission(@Body() body: unknown, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('admin', '/admin/permissions', 'POST', body, headers);
  }

  @Get('permissions')
  @ApiTags('Admin')
  @ApiOperation({
    summary: '권한 목록',
    description: '권한 목록을 조회합니다.',
  })
  async listPermissions(
    @Query() query: Record<string, string>,
    @Headers() headers: Record<string, string>,
  ) {
    const queryParams = new URLSearchParams(query);
    const url = queryParams.toString()
      ? `/admin/permissions?${queryParams.toString()}`
      : '/admin/permissions';
    return this.gatewayService.proxyRequest('admin', url, 'GET', undefined, headers);
  }

  @Get('permissions/:id')
  @ApiTags('Admin')
  @ApiOperation({
    summary: '권한 상세',
    description: '권한 상세 정보를 조회합니다.',
  })
  async getPermission(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/permissions/${id}`,
      'GET',
      undefined,
      headers,
    );
  }

  @Put('permissions/:id')
  @ApiTags('Admin')
  @ApiOperation({
    summary: '권한 수정',
    description: '권한 정보를 수정합니다.',
  })
  async updatePermission(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/permissions/${id}`,
      'PUT',
      body,
      headers,
    );
  }

  @Delete('permissions/:id')
  @ApiTags('Admin')
  @ApiOperation({
    summary: '권한 삭제',
    description: '권한을 삭제합니다.',
  })
  async deletePermission(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/permissions/${id}`,
      'DELETE',
      undefined,
      headers,
    );
  }

  // =====================================================================
  // Roles Management
  // =====================================================================

  @Post('roles')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Admin')
  @ApiOperation({
    summary: '역할 생성',
    description: '새로운 역할을 생성합니다.',
  })
  async createRole(@Body() body: unknown, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('admin', '/admin/roles', 'POST', body, headers);
  }

  @Get('roles')
  @ApiTags('Admin')
  @ApiOperation({
    summary: '역할 목록',
    description: '역할 목록을 조회합니다.',
  })
  async listRoles(
    @Query() query: Record<string, string>,
    @Headers() headers: Record<string, string>,
  ) {
    const queryParams = new URLSearchParams(query);
    const url = queryParams.toString() ? `/admin/roles?${queryParams.toString()}` : '/admin/roles';
    return this.gatewayService.proxyRequest('admin', url, 'GET', undefined, headers);
  }

  @Get('roles/:id')
  @ApiTags('Admin')
  @ApiOperation({
    summary: '역할 상세',
    description: '역할 상세 정보를 조회합니다.',
  })
  async getRole(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/roles/${id}`,
      'GET',
      undefined,
      headers,
    );
  }

  @Put('roles/:id')
  @ApiTags('Admin')
  @ApiOperation({
    summary: '역할 수정',
    description: '역할 정보를 수정합니다.',
  })
  async updateRole(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest('admin', `/admin/roles/${id}`, 'PUT', body, headers);
  }

  @Delete('roles/:id')
  @ApiTags('Admin')
  @ApiOperation({
    summary: '역할 삭제',
    description: '역할을 삭제합니다.',
  })
  async deleteRole(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/roles/${id}`,
      'DELETE',
      undefined,
      headers,
    );
  }

  // =====================================================================
  // Role-Permission Mapping
  // =====================================================================

  @Get('roles/:roleId/permissions')
  @ApiTags('Admin')
  @ApiOperation({
    summary: '역할 권한 목록',
    description: '특정 역할에 할당된 권한 목록을 조회합니다.',
  })
  async getRolePermissions(
    @Param('roleId') roleId: string,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/roles/${roleId}/permissions`,
      'GET',
      undefined,
      headers,
    );
  }

  @Post('roles/:roleId/permissions')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Admin')
  @ApiOperation({
    summary: '역할에 권한 추가',
    description: '역할에 권한을 추가합니다.',
  })
  async addPermissionsToRole(
    @Param('roleId') roleId: string,
    @Body() body: unknown,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/roles/${roleId}/permissions`,
      'POST',
      body,
      headers,
    );
  }

  @Delete('roles/:roleId/permissions/:permissionId')
  @ApiTags('Admin')
  @ApiOperation({
    summary: '역할에서 권한 제거',
    description: '역할에서 권한을 제거합니다.',
  })
  async removePermissionFromRole(
    @Param('roleId') roleId: string,
    @Param('permissionId') permissionId: string,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/roles/${roleId}/permissions/${permissionId}`,
      'DELETE',
      undefined,
      headers,
    );
  }

  // =====================================================================
  // Admin-Role Mapping
  // =====================================================================

  @Get('admins/:adminId/roles')
  @ApiTags('Admin')
  @ApiOperation({
    summary: '관리자 역할 목록',
    description: '특정 관리자에 할당된 역할 목록을 조회합니다.',
  })
  async getAdminRoles(
    @Param('adminId') adminId: string,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/admins/${adminId}/roles`,
      'GET',
      undefined,
      headers,
    );
  }

  @Post('admins/:adminId/roles')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Admin')
  @ApiOperation({
    summary: '관리자에 역할 할당',
    description: '관리자에 역할을 할당합니다.',
  })
  async assignRolesToAdmin(
    @Param('adminId') adminId: string,
    @Body() body: unknown,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/admins/${adminId}/roles`,
      'POST',
      body,
      headers,
    );
  }

  @Delete('admins/:adminId/roles/:roleId')
  @ApiTags('Admin')
  @ApiOperation({
    summary: '관리자에서 역할 제거',
    description: '관리자에서 역할을 제거합니다.',
  })
  async removeRoleFromAdmin(
    @Param('adminId') adminId: string,
    @Param('roleId') roleId: string,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/admins/${adminId}/roles/${roleId}`,
      'DELETE',
      undefined,
      headers,
    );
  }

  // =====================================================================
  // Admin Management (RBAC)
  // =====================================================================

  @Post('admins')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Admin')
  @ApiOperation({ summary: '관리자 생성 (RBAC)' })
  async createAdmin(@Body() body: unknown, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('admin', '/admin/admins', 'POST', body, headers);
  }

  @Get('admins')
  @ApiTags('Admin')
  @ApiOperation({ summary: '관리자 목록 (RBAC)' })
  async listAdmins(
    @Query() query: Record<string, string>,
    @Headers() headers: Record<string, string>,
  ) {
    const queryParams = new URLSearchParams(query);
    const url = queryParams.toString()
      ? `/admin/admins?${queryParams.toString()}`
      : '/admin/admins';
    return this.gatewayService.proxyRequest('admin', url, 'GET', undefined, headers);
  }

  @Get('admins/:id')
  @ApiTags('Admin')
  @ApiOperation({ summary: '관리자 상세 (RBAC)' })
  async getAdmin(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/admins/${id}`,
      'GET',
      undefined,
      headers,
    );
  }

  @Put('admins/:id')
  @ApiTags('Admin')
  @ApiOperation({ summary: '관리자 수정 (RBAC)' })
  async updateAdmin(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest('admin', `/admin/admins/${id}`, 'PUT', body, headers);
  }

  @Delete('admins/:id')
  @ApiTags('Admin')
  @ApiOperation({ summary: '관리자 삭제 (RBAC)' })
  async deleteAdmin(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/admins/${id}`,
      'DELETE',
      undefined,
      headers,
    );
  }

  // =====================================================================
  // Admin Sessions
  // =====================================================================

  @Get('sessions')
  @ApiTags('Admin')
  @ApiOperation({ summary: '세션 목록' })
  async listSessions(
    @Query() query: Record<string, string>,
    @Headers() headers: Record<string, string>,
  ) {
    const queryParams = new URLSearchParams(query);
    const url = queryParams.toString()
      ? `/admin/sessions?${queryParams.toString()}`
      : '/admin/sessions';
    return this.gatewayService.proxyRequest('admin', url, 'GET', undefined, headers);
  }

  @Get('sessions/:id')
  @ApiTags('Admin')
  @ApiOperation({ summary: '세션 상세' })
  async getSession(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/sessions/${id}`,
      'GET',
      undefined,
      headers,
    );
  }

  @Delete('sessions/:id')
  @ApiTags('Admin')
  @ApiOperation({ summary: '세션 삭제 (로그아웃)' })
  async deleteSession(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/sessions/${id}`,
      'DELETE',
      undefined,
      headers,
    );
  }

  // =====================================================================
  // Admin API Keys
  // =====================================================================

  @Post('api-keys')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Admin')
  @ApiOperation({ summary: 'API 키 생성' })
  async createApiKey(@Body() body: unknown, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('admin', '/admin/api-keys', 'POST', body, headers);
  }

  @Get('api-keys')
  @ApiTags('Admin')
  @ApiOperation({ summary: 'API 키 목록' })
  async listApiKeys(
    @Query() query: Record<string, string>,
    @Headers() headers: Record<string, string>,
  ) {
    const queryParams = new URLSearchParams(query);
    const url = queryParams.toString()
      ? `/admin/api-keys?${queryParams.toString()}`
      : '/admin/api-keys';
    return this.gatewayService.proxyRequest('admin', url, 'GET', undefined, headers);
  }

  @Get('api-keys/:id')
  @ApiTags('Admin')
  @ApiOperation({ summary: 'API 키 상세' })
  async getApiKey(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/api-keys/${id}`,
      'GET',
      undefined,
      headers,
    );
  }

  @Put('api-keys/:id')
  @ApiTags('Admin')
  @ApiOperation({ summary: 'API 키 수정' })
  async updateApiKey(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest('admin', `/admin/api-keys/${id}`, 'PUT', body, headers);
  }

  @Delete('api-keys/:id')
  @ApiTags('Admin')
  @ApiOperation({ summary: 'API 키 삭제' })
  async deleteApiKey(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/api-keys/${id}`,
      'DELETE',
      undefined,
      headers,
    );
  }

  // =====================================================================
  // Login Attempts
  // =====================================================================

  @Get('login-attempts')
  @ApiTags('Admin')
  @ApiOperation({ summary: '로그인 시도 목록' })
  async listLoginAttempts(
    @Query() query: Record<string, string>,
    @Headers() headers: Record<string, string>,
  ) {
    const queryParams = new URLSearchParams(query);
    const url = queryParams.toString()
      ? `/admin/login-attempts?${queryParams.toString()}`
      : '/admin/login-attempts';
    return this.gatewayService.proxyRequest('admin', url, 'GET', undefined, headers);
  }

  @Get('login-attempts/:id')
  @ApiTags('Admin')
  @ApiOperation({ summary: '로그인 시도 상세' })
  async getLoginAttempt(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/login-attempts/${id}`,
      'GET',
      undefined,
      headers,
    );
  }

  // =====================================================================
  // IP Access Control
  // =====================================================================

  @Post('ip-access-control')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Admin')
  @ApiOperation({ summary: 'IP 규칙 생성' })
  async createIpAccessControl(@Body() body: unknown, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      '/admin/ip-access-control',
      'POST',
      body,
      headers,
    );
  }

  @Get('ip-access-control')
  @ApiTags('Admin')
  @ApiOperation({ summary: 'IP 규칙 목록' })
  async listIpAccessControls(
    @Query() query: Record<string, string>,
    @Headers() headers: Record<string, string>,
  ) {
    const queryParams = new URLSearchParams(query);
    const url = queryParams.toString()
      ? `/admin/ip-access-control?${queryParams.toString()}`
      : '/admin/ip-access-control';
    return this.gatewayService.proxyRequest('admin', url, 'GET', undefined, headers);
  }

  @Get('ip-access-control/:id')
  @ApiTags('Admin')
  @ApiOperation({ summary: 'IP 규칙 상세' })
  async getIpAccessControl(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/ip-access-control/${id}`,
      'GET',
      undefined,
      headers,
    );
  }

  @Put('ip-access-control/:id')
  @ApiTags('Admin')
  @ApiOperation({ summary: 'IP 규칙 수정' })
  async updateIpAccessControl(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/ip-access-control/${id}`,
      'PUT',
      body,
      headers,
    );
  }

  @Delete('ip-access-control/:id')
  @ApiTags('Admin')
  @ApiOperation({ summary: 'IP 규칙 삭제' })
  async deleteIpAccessControl(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/ip-access-control/${id}`,
      'DELETE',
      undefined,
      headers,
    );
  }

  // =====================================================================
  // Security Policies
  // =====================================================================

  @Post('security-policies')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Admin')
  @ApiOperation({ summary: '보안 정책 생성' })
  async createSecurityPolicy(@Body() body: unknown, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      '/admin/security-policies',
      'POST',
      body,
      headers,
    );
  }

  @Get('security-policies')
  @ApiTags('Admin')
  @ApiOperation({ summary: '보안 정책 목록' })
  async listSecurityPolicies(
    @Query() query: Record<string, string>,
    @Headers() headers: Record<string, string>,
  ) {
    const queryParams = new URLSearchParams(query);
    const url = queryParams.toString()
      ? `/admin/security-policies?${queryParams.toString()}`
      : '/admin/security-policies';
    return this.gatewayService.proxyRequest('admin', url, 'GET', undefined, headers);
  }

  @Get('security-policies/:key')
  @ApiTags('Admin')
  @ApiOperation({ summary: '보안 정책 조회' })
  async getSecurityPolicy(@Param('key') key: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/security-policies/${key}`,
      'GET',
      undefined,
      headers,
    );
  }

  @Put('security-policies/:key')
  @ApiTags('Admin')
  @ApiOperation({ summary: '보안 정책 수정' })
  async updateSecurityPolicy(
    @Param('key') key: string,
    @Body() body: unknown,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/security-policies/${key}`,
      'PUT',
      body,
      headers,
    );
  }

  @Delete('security-policies/:key')
  @ApiTags('Admin')
  @ApiOperation({ summary: '보안 정책 삭제' })
  async deleteSecurityPolicy(
    @Param('key') key: string,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest(
      'admin',
      `/admin/security-policies/${key}`,
      'DELETE',
      undefined,
      headers,
    );
  }
}
