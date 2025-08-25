import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { ClientGrpc } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { GRPC_ADMIN } from '@libs/grpc/tokens';
import { Public } from '../guards/partner-auth.guard';

@ApiTags('admin')
@Controller('admin')
export class AdminController {
  private adminService: any;

  constructor(
    @Inject(GRPC_ADMIN) private readonly adminClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.adminService = this.adminClient.getService<any>('AdminService');
  }

  @Post()
  @Public() // 관리자 생성은 인증 없이 가능 (초기 설정용)
  @ApiOperation({ summary: '관리자 생성', description: '새로운 관리자를 생성합니다.' })
  @ApiResponse({ status: 201, description: '관리자가 성공적으로 생성되었습니다.' })
  @ApiResponse({ status: 400, description: '잘못된 요청입니다.' })
  async createAdmin(@Body() createAdminDto: any) {
    return this.adminService.createAdmin(createAdminDto);
  }

  @Get(':id')
  @ApiOperation({ summary: '관리자 조회', description: 'ID로 관리자를 조회합니다.' })
  @ApiParam({ name: 'id', description: '관리자 ID' })
  @ApiResponse({ status: 200, description: '관리자 정보를 반환합니다.' })
  @ApiResponse({ status: 404, description: '관리자를 찾을 수 없습니다.' })
  @ApiBearerAuth('JWT-auth')
  async getAdmin(@Param('id') id: string) {
    return this.adminService.getAdmin({ id });
  }

  @Get()
  @ApiOperation({ summary: '관리자 목록 조회', description: '관리자 목록을 페이지네이션과 함께 조회합니다.' })
  @ApiQuery({ name: 'page', description: '페이지 번호', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', description: '페이지 크기', required: false, type: Number })
  @ApiQuery({ name: 'status', description: '관리자 상태', required: false, enum: ['ACTIVE', 'LOCKED', 'SUSPENDED'] })
  @ApiResponse({ status: 200, description: '관리자 목록을 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async listAdmins(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 10,
    @Query('status') status?: string,
  ) {
    return this.adminService.listAdmins({ page, pageSize, status });
  }

  @Put(':id')
  @ApiOperation({ summary: '관리자 수정', description: '기존 관리자 정보를 수정합니다.' })
  @ApiParam({ name: 'id', description: '관리자 ID' })
  @ApiResponse({ status: 200, description: '관리자가 성공적으로 수정되었습니다.' })
  @ApiResponse({ status: 404, description: '관리자를 찾을 수 없습니다.' })
  @ApiBearerAuth('JWT-auth')
  async updateAdmin(@Param('id') id: string, @Body() updateAdminDto: any) {
    return this.adminService.updateAdmin({ id, ...updateAdminDto });
  }

  @Delete(':id')
  @ApiOperation({ summary: '관리자 삭제', description: '관리자를 삭제합니다.' })
  @ApiParam({ name: 'id', description: '관리자 ID' })
  @ApiResponse({ status: 200, description: '관리자가 성공적으로 삭제되었습니다.' })
  @ApiResponse({ status: 404, description: '관리자를 찾을 수 없습니다.' })
  @ApiBearerAuth('JWT-auth')
  async deleteAdmin(@Param('id') id: string) {
    return this.adminService.deleteAdmin({ id });
  }

  // 역할 관리
  @Post('roles')
  @ApiOperation({ summary: '관리자 역할 생성', description: '새로운 관리자 역할을 생성합니다.' })
  @ApiResponse({ status: 201, description: '역할이 성공적으로 생성되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async createAdminRole(@Body() createRoleDto: any) {
    return this.adminService.createAdminRole(createRoleDto);
  }

  @Get('roles')
  @ApiOperation({ summary: '관리자 역할 목록 조회', description: '관리자 역할 목록을 조회합니다.' })
  @ApiResponse({ status: 200, description: '역할 목록을 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async listAdminRoles(@Query() query: any) {
    return this.adminService.listAdminRoles(query);
  }

  // 권한 관리
  @Post('permissions')
  @ApiOperation({ summary: '관리자 권한 생성', description: '새로운 관리자 권한을 생성합니다.' })
  @ApiResponse({ status: 201, description: '권한이 성공적으로 생성되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async createAdminPermission(@Body() createPermissionDto: any) {
    return this.adminService.createAdminPermission(createPermissionDto);
  }

  @Get('permissions')
  @ApiOperation({ summary: '관리자 권한 목록 조회', description: '관리자 권한 목록을 조회합니다.' })
  @ApiResponse({ status: 200, description: '권한 목록을 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async listAdminPermissions(@Query() query: any) {
    return this.adminService.listAdminPermissions(query);
  }

  // API 키 관리
  @Post('api-keys')
  @ApiOperation({ summary: '관리자 API 키 생성', description: '새로운 관리자 API 키를 생성합니다.' })
  @ApiResponse({ status: 201, description: 'API 키가 성공적으로 생성되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async createAdminApiKey(@Body() createApiKeyDto: any) {
    return this.adminService.createAdminApiKey(createApiKeyDto);
  }

  @Get('api-keys')
  @ApiOperation({ summary: '관리자 API 키 목록 조회', description: '관리자 API 키 목록을 조회합니다.' })
  @ApiResponse({ status: 200, description: 'API 키 목록을 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async listAdminApiKeys(@Query() query: any) {
    return this.adminService.listAdminApiKeys(query);
  }

  @Get('api-keys/:id')
  @ApiOperation({ summary: '관리자 API 키 조회', description: 'ID로 관리자 API 키를 조회합니다.' })
  @ApiParam({ name: 'id', description: 'API 키 ID' })
  @ApiResponse({ status: 200, description: 'API 키 정보를 반환합니다.' })
  @ApiResponse({ status: 404, description: 'API 키를 찾을 수 없습니다.' })
  @ApiBearerAuth('JWT-auth')
  async getAdminApiKey(@Param('id') id: string) {
    return this.adminService.getAdminApiKey({ id });
  }

  @Put('api-keys/:id')
  @ApiOperation({ summary: '관리자 API 키 수정', description: '기존 관리자 API 키를 수정합니다.' })
  @ApiParam({ name: 'id', description: 'API 키 ID' })
  @ApiResponse({ status: 200, description: 'API 키가 성공적으로 수정되었습니다.' })
  @ApiResponse({ status: 404, description: 'API 키를 찾을 수 없습니다.' })
  @ApiBearerAuth('JWT-auth')
  async updateAdminApiKey(@Param('id') id: string, @Body() updateApiKeyDto: any) {
    return this.adminService.updateAdminApiKey({ id, ...updateApiKeyDto });
  }

  @Delete('api-keys/:id')
  @ApiOperation({ summary: '관리자 API 키 삭제', description: '관리자 API 키를 삭제합니다.' })
  @ApiParam({ name: 'id', description: 'API 키 ID' })
  @ApiResponse({ status: 200, description: 'API 키가 성공적으로 삭제되었습니다.' })
  @ApiResponse({ status: 404, description: 'API 키를 찾을 수 없습니다.' })
  @ApiBearerAuth('JWT-auth')
  async deleteAdminApiKey(@Param('id') id: string) {
    return this.adminService.deleteAdminApiKey({ id });
  }

  // 세션 조회
  @Get('sessions')
  @ApiOperation({ summary: '관리자 세션 목록 조회', description: '관리자 세션 목록을 조회합니다.' })
  @ApiResponse({ status: 200, description: '세션 목록을 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async listAdminSessions(@Query() query: any) {
    return this.adminService.listAdminSessions(query);
  }

  // 로그인 시도 조회
  @Get('login-attempts')
  @ApiOperation({ summary: '관리자 로그인 시도 목록 조회', description: '관리자 로그인 시도 목록을 조회합니다.' })
  @ApiResponse({ status: 200, description: '로그인 시도 목록을 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async listAdminLoginAttempts(@Query() query: any) {
    return this.adminService.listAdminLoginAttempts(query);
  }

  // 감사 로그 조회
  @Get('audit-logs')
  @ApiOperation({ summary: '관리자 감사 로그 목록 조회', description: '관리자 감사 로그 목록을 조회합니다.' })
  @ApiResponse({ status: 200, description: '감사 로그 목록을 반환합니다.' })
  @ApiBearerAuth('JWT-auth')
  async listAdminAuditLogs(@Query() query: any) {
    return this.adminService.listAdminAuditLogs(query);
  }

  @Get('audit-logs/:id')
  @ApiOperation({ summary: '관리자 감사 로그 조회', description: 'ID로 관리자 감사 로그를 조회합니다.' })
  @ApiParam({ name: 'id', description: '감사 로그 ID' })
  @ApiResponse({ status: 200, description: '감사 로그 정보를 반환합니다.' })
  @ApiResponse({ status: 404, description: '감사 로그를 찾을 수 없습니다.' })
  @ApiBearerAuth('JWT-auth')
  async getAdminAuditLog(@Param('id') id: string) {
    return this.adminService.getAdminAuditLog({ id });
  }
}
