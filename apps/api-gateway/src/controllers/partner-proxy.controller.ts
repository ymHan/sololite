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
  Logger,
} from '@nestjs/common';
import { URLSearchParams } from 'url';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiParam, ApiQuery } from '@nestjs/swagger';
import { GatewayService } from '../services/gateway.service';
import {
  CreatePartnerDto,
  UpdatePartnerDto,
  ListPartnersQueryDto,
  CreatePartnerSettingDto,
  CreatePartnerPermissionDto,
  ValidatePartnerApiKeyDto,
} from '../dto/partner.dto';

@Controller('api/v1/partner')
export class PartnerProxyController {
  private readonly logger = new Logger(PartnerProxyController.name);

  constructor(private readonly gatewayService: GatewayService) {}

  @Get('health')
  @ApiTags('Partner - 관리')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Partner Service Health Check' })
  @ApiResponse({ status: 200, description: 'Service is healthy' })
  async getHealth() {
    return this.gatewayService.proxyPartnerRequest('/partner/health', 'GET');
  }

  @Post()
  @ApiTags('Partner - 관리')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '파트너 생성' })
  @ApiResponse({ status: 201, description: '파트너 생성 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Partner Company' },
        description: { type: 'string', example: 'Partner description' },
        type: {
          type: 'string',
          enum: ['ORGANIZATION', 'INDIVIDUAL', 'ENTERPRISE', 'GOVERNMENT', 'NON_PROFIT'],
          example: 'ENTERPRISE',
        },
        contact_email: { type: 'string', example: 'contact@partner.com' },
        contact_phone: { type: 'string', example: '010-1234-5678' },
        address: { type: 'string', example: 'Seoul, Korea' },
        website: { type: 'string', example: 'https://partner.com' },
        settings: { type: 'string', example: '{}' },
        created_by: { type: 'string', example: 'user-uuid' },
      },
      required: ['name', 'type', 'created_by'],
    },
  })
  async createPartner(@Body() body: CreatePartnerDto, @Headers() headers: Record<string, string>) {
    this.logger.log(`[Gateway] Creating partner: ${JSON.stringify(body)}`);
    return this.gatewayService.proxyPartnerRequest('/partner', 'POST', body, headers);
  }

  @Get(':id')
  @ApiTags('Partner - 관리')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '파트너 조회' })
  @ApiResponse({ status: 200, description: '파트너 조회 성공' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없음' })
  @ApiParam({ name: 'id', description: '파트너 ID' })
  async getPartner(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyPartnerRequest(`/partner/${id}`, 'GET', undefined, headers);
  }

  @Get()
  @ApiTags('Partner - 관리')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '파트너 목록 조회' })
  @ApiResponse({ status: 200, description: '파트너 목록 조회 성공' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지 크기' })
  @ApiQuery({ name: 'search', required: false, description: '검색어' })
  @ApiQuery({ name: 'status', required: false, description: '상태' })
  @ApiQuery({ name: 'type', required: false, description: '타입' })
  async listPartners(
    @Headers() headers: Record<string, string>,
    @Query() query: ListPartnersQueryDto,
  ) {
    const queryParams = new URLSearchParams();
    if (query.page) queryParams.append('page', query.page.toString());
    if (query.limit) queryParams.append('limit', query.limit.toString());
    if (query.search) queryParams.append('search', query.search);
    if (query.status) queryParams.append('status', query.status.toString());
    if (query.type) queryParams.append('type', query.type.toString());

    const path = `/partner${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyPartnerRequest(path, 'GET', undefined, headers);
  }

  @Put(':id')
  @ApiTags('Partner - 관리')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '파트너 수정' })
  @ApiResponse({ status: 200, description: '파트너 수정 성공' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없음' })
  @ApiParam({ name: 'id', description: '파트너 ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Updated Partner Name' },
        description: { type: 'string', example: 'Updated description' },
        status: { type: 'number', example: 1 },
        contact_email: { type: 'string', example: 'updated@partner.com' },
        contact_phone: { type: 'string', example: '010-9876-5432' },
        address: { type: 'string', example: 'Updated Address' },
        website: { type: 'string', example: 'https://updated.com' },
        settings: { type: 'string', example: '{}' },
      },
    },
  })
  async updatePartner(
    @Param('id') id: string,
    @Body() body: UpdatePartnerDto,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyPartnerRequest(`/partner/${id}`, 'PUT', body, headers);
  }

  @Delete(':id')
  @ApiTags('Partner - 관리')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '파트너 삭제' })
  @ApiResponse({ status: 200, description: '파트너 삭제 성공' })
  @ApiResponse({ status: 404, description: '파트너를 찾을 수 없음' })
  @ApiParam({ name: 'id', description: '파트너 ID' })
  async deletePartner(@Param('id') id: string, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyPartnerRequest(`/partner/${id}`, 'DELETE', undefined, headers);
  }

  // Partner Settings
  @Post(':id/settings')
  @ApiTags('Partner - 관리')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '파트너 설정 생성' })
  @ApiResponse({ status: 201, description: '파트너 설정 생성 성공' })
  @ApiParam({ name: 'id', description: '파트너 ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        key: { type: 'string', example: 'max_requests' },
        value: { type: 'string', example: '1000' },
        description: { type: 'string', example: 'Maximum requests per day' },
      },
      required: ['key', 'value'],
    },
  })
  async createPartnerSetting(
    @Param('id') id: string,
    @Body() body: CreatePartnerSettingDto,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyPartnerRequest(
      `/partner/${id}/settings`,
      'POST',
      body,
      headers,
    );
  }

  @Get(':id/settings')
  @ApiTags('Partner - 관리')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '파트너 설정 목록 조회' })
  @ApiResponse({ status: 200, description: '파트너 설정 목록 조회 성공' })
  @ApiParam({ name: 'id', description: '파트너 ID' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지 크기' })
  async listPartnerSettings(
    @Param('id') id: string,
    @Headers() headers: Record<string, string>,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());

    const path = `/partner/${id}/settings${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyPartnerRequest(path, 'GET', undefined, headers);
  }

  // Partner Permissions
  @Post(':id/permissions')
  @ApiTags('Partner - 권한')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '파트너 권한 생성' })
  @ApiResponse({ status: 201, description: '파트너 권한 생성 성공' })
  @ApiParam({ name: 'id', description: '파트너 ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        resource: { type: 'string', example: 'api' },
        action: { type: 'string', example: 'read' },
        conditions: { type: 'string', example: '{"time": "business_hours"}' },
      },
      required: ['resource', 'action'],
    },
  })
  async createPartnerPermission(
    @Param('id') id: string,
    @Body() body: CreatePartnerPermissionDto,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyPartnerRequest(
      `/partner/${id}/permissions`,
      'POST',
      body,
      headers,
    );
  }

  @Get(':id/permissions')
  @ApiTags('Partner - 권한')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '파트너 권한 목록 조회' })
  @ApiResponse({ status: 200, description: '파트너 권한 목록 조회 성공' })
  @ApiParam({ name: 'id', description: '파트너 ID' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지 크기' })
  async listPartnerPermissions(
    @Param('id') id: string,
    @Headers() headers: Record<string, string>,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());

    const path = `/partner/${id}/permissions${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyPartnerRequest(path, 'GET', undefined, headers);
  }

  // Partner Usage
  @Get(':id/usage')
  @ApiTags('Partner - 통계')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '파트너 사용량 조회' })
  @ApiResponse({ status: 200, description: '파트너 사용량 조회 성공' })
  @ApiParam({ name: 'id', description: '파트너 ID' })
  @ApiQuery({ name: 'resource', required: false, description: '리소스 타입' })
  @ApiQuery({ name: 'period', required: false, description: '기간' })
  async getPartnerUsage(
    @Param('id') id: string,
    @Headers() headers: Record<string, string>,
    @Query('resource') resource?: string,
    @Query('period') period?: string,
  ) {
    const queryParams = new URLSearchParams();
    if (resource) queryParams.append('resource', resource);
    if (period) queryParams.append('period', period);

    const path = `/partner/${id}/usage${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyPartnerRequest(path, 'GET', undefined, headers);
  }

  // API Key Validation
  @Post('validate-api-key')
  @ApiTags('Partner - 권한')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'API 키 검증' })
  @ApiResponse({ status: 200, description: 'API 키 검증 성공' })
  @ApiResponse({ status: 401, description: '유효하지 않은 API 키' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        api_key: { type: 'string', example: 'partner-api-key-12345' },
      },
      required: ['api_key'],
    },
  })
  async validateApiKey(
    @Body() body: ValidatePartnerApiKeyDto,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyPartnerRequest(
      '/partner/validate-api-key',
      'POST',
      body,
      headers,
    );
  }

  // Audit Logs
  @Get(':id/audit-logs')
  @ApiTags('Partner - 통계')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '파트너 감사 로그 조회' })
  @ApiResponse({ status: 200, description: '파트너 감사 로그 조회 성공' })
  @ApiParam({ name: 'id', description: '파트너 ID' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지 크기' })
  @ApiQuery({ name: 'action', required: false, description: '액션 타입' })
  @ApiQuery({ name: 'start_date', required: false, description: '시작 날짜' })
  @ApiQuery({ name: 'end_date', required: false, description: '종료 날짜' })
  async listAuditLogs(
    @Param('id') id: string,
    @Headers() headers: Record<string, string>,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('action') action?: string,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
  ) {
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());
    if (action) queryParams.append('action', action);
    if (startDate) queryParams.append('start_date', startDate);
    if (endDate) queryParams.append('end_date', endDate);

    const path = `/partner/${id}/audit-logs${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyPartnerRequest(path, 'GET', undefined, headers);
  }
}
