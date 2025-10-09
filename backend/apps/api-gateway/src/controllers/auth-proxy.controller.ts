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
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { GatewayService } from '../services/gateway.service';

@ApiTags('auth')
@Controller('api/v1/auth')
export class AuthProxyController {
  constructor(private readonly gatewayService: GatewayService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ 
    summary: '사용자 회원가입',
    description: '새로운 사용자 계정을 생성합니다. 이메일과 비밀번호가 필요합니다.'
  })
  @ApiResponse({ 
    status: 201, 
    description: '회원가입 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: '회원가입이 완료되었습니다.' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'uuid-string' },
            email: { type: 'string', example: 'user@example.com' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  })
  @ApiResponse({ 
    status: 400, 
    description: '잘못된 요청 - 필수 필드 누락 또는 형식 오류',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: '이메일 형식이 올바르지 않습니다.' },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  @ApiResponse({ 
    status: 409, 
    description: '이미 존재하는 이메일',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: '이미 존재하는 이메일입니다.' },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'user@example.com' },
        password: { type: 'string', example: 'password123' },
        name: { type: 'string', example: '홍길동' },
        phone: { type: 'string', example: '010-1234-5678' },
      },
      required: ['email', 'password', 'name'],
    },
  })
  async register(@Body() body: any, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/auth/register', 'POST', body);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '사용자 로그인' })
  @ApiResponse({ status: 200, description: '로그인 성공' })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'user@example.com' },
        password: { type: 'string', example: 'password123' },
      },
      required: ['email', 'password'],
    },
  })
  async login(@Body() body: any, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/auth/login', 'POST', body);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshToken(@Body() body: any, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/auth/refresh', 'POST', body);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Body() body: any, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/auth/logout', 'POST', body);
  }

  @Get('profile')
  async getProfile(@Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/auth/profile', 'GET');
  }

  @Get('validate')
  async validateToken(@Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/auth/validate', 'GET');
  }

  @Get('sessions')
  async getUserSessions(
    @Headers() headers: Record<string, string>,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    const queryParams = new URLSearchParams();
    if (limit) queryParams.append('limit', limit.toString());
    if (offset) queryParams.append('offset', offset.toString());

    const path = `/auth/sessions${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('auth', path, 'GET');
  }

  @Post('sessions/:sessionId/invalidate')
  async invalidateSession(
    @Param('sessionId') sessionId: string,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest(
      'auth',
      `/auth/sessions/${sessionId}/invalidate`,
      'POST',
    );
  }

  // ============================================
  // API 키 관리 엔드포인트
  // ============================================

  @Post('api-keys')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'API 키 생성 (관리자 전용)' })
  @ApiResponse({ status: 201, description: 'API 키 생성 성공' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  async createApiKey(@Body() body: any, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/api-keys', 'POST', body);
  }

  @Get('api-keys')
  @ApiOperation({ summary: 'API 키 목록 조회 (관리자 전용)' })
  @ApiResponse({ status: 200, description: 'API 키 목록 조회 성공' })
  async getApiKeys(
    @Query() query: any,
    @Headers() headers: Record<string, string>,
  ) {
    const queryParams = new URLSearchParams();
    if (query.ownerType) queryParams.append('ownerType', query.ownerType);
    if (query.ownerId) queryParams.append('ownerId', query.ownerId);
    if (query.isActive !== undefined) queryParams.append('isActive', query.isActive);
    if (query.page) queryParams.append('page', query.page);
    if (query.limit) queryParams.append('limit', query.limit);

    const path = `/api-keys${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('auth', path, 'GET');
  }

  @Get('api-keys/:keyId')
  @ApiOperation({ summary: 'API 키 상세 조회' })
  @ApiResponse({ status: 200, description: 'API 키 조회 성공' })
  @ApiResponse({ status: 404, description: 'API 키를 찾을 수 없음' })
  async getApiKey(
    @Param('keyId') keyId: string,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest('auth', `/api-keys/${keyId}`, 'GET');
  }

  @Post('api-keys/validate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'API 키 검증 (Public)' })
  @ApiResponse({ status: 200, description: 'API 키 검증 완료' })
  async validateApiKey(@Body() body: any, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/api-keys/validate', 'POST', body);
  }

  @Post('api-keys/validate-partner')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '파트너 API 키 검증' })
  @ApiResponse({ status: 200, description: '파트너 API 키 검증 완료' })
  async validatePartnerApiKey(@Body() body: any, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/api-keys/validate-partner', 'POST', body);
  }

  @Get('api-keys/my-keys')
  @ApiOperation({ summary: '내 API 키 목록 조회 (파트너 전용)' })
  @ApiResponse({ status: 200, description: 'API 키 목록 조회 성공' })
  async getMyApiKeys(@Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/api-keys/my-keys', 'GET');
  }

  @Post('api-keys/partner')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '파트너용 API 키 생성' })
  @ApiResponse({ status: 201, description: 'API 키 생성 성공' })
  async createPartnerApiKey(@Body() body: any, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/api-keys/partner', 'POST', body);
  }

  @Put('api-keys/:keyId')
  @ApiOperation({ summary: 'API 키 수정' })
  @ApiResponse({ status: 200, description: 'API 키 수정 성공' })
  async updateApiKey(
    @Param('keyId') keyId: string,
    @Body() body: any,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest('auth', `/api-keys/${keyId}`, 'PUT', body);
  }

  @Delete('api-keys/:keyId/revoke')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'API 키 비활성화 (리보크)' })
  @ApiResponse({ status: 204, description: 'API 키 비활성화 성공' })
  async revokeApiKey(
    @Param('keyId') keyId: string,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest('auth', `/api-keys/${keyId}/revoke`, 'DELETE');
  }

  @Delete('api-keys/:keyId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'API 키 삭제' })
  @ApiResponse({ status: 204, description: 'API 키 삭제 성공' })
  async deleteApiKey(
    @Param('keyId') keyId: string,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest('auth', `/api-keys/${keyId}`, 'DELETE');
  }

  // ============================================
  // API 키 모니터링 엔드포인트
  // ============================================

  @Get('api-key-monitoring/stats')
  @ApiOperation({ summary: 'API 키 통계 조회 (시스템 관리자 전용)' })
  @ApiResponse({ status: 200, description: '통계 조회 성공' })
  async getApiKeyStats(
    @Query() query: any,
    @Headers() headers: Record<string, string>,
  ) {
    const queryParams = new URLSearchParams();
    if (query.ownerType) queryParams.append('ownerType', query.ownerType);
    if (query.ownerId) queryParams.append('ownerId', query.ownerId);
    if (query.startDate) queryParams.append('startDate', query.startDate);
    if (query.endDate) queryParams.append('endDate', query.endDate);
    if (query.includeInactive) queryParams.append('includeInactive', query.includeInactive);

    const path = `/api-key-monitoring/stats${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('auth', path, 'GET');
  }

  @Get('api-key-monitoring/usage')
  @ApiOperation({ summary: 'API 키 사용량 상세 조회' })
  @ApiResponse({ status: 200, description: '사용량 조회 성공' })
  async getApiKeyUsage(
    @Query() query: any,
    @Headers() headers: Record<string, string>,
  ) {
    const queryParams = new URLSearchParams();
    if (query.keyId) queryParams.append('keyId', query.keyId);
    if (query.ownerType) queryParams.append('ownerType', query.ownerType);
    if (query.ownerId) queryParams.append('ownerId', query.ownerId);
    if (query.days) queryParams.append('days', query.days);
    if (query.limit) queryParams.append('limit', query.limit);
    if (query.offset) queryParams.append('offset', query.offset);

    const path = `/api-key-monitoring/usage${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('auth', path, 'GET');
  }

  @Get('api-key-monitoring/usage-trends')
  @ApiOperation({ summary: 'API 키 사용량 트렌드 분석' })
  @ApiResponse({ status: 200, description: '트렌드 조회 성공' })
  async getApiKeyUsageTrends(
    @Query() query: any,
    @Headers() headers: Record<string, string>,
  ) {
    const queryParams = new URLSearchParams();
    if (query.days) queryParams.append('days', query.days);
    if (query.keyId) queryParams.append('keyId', query.keyId);

    const path = `/api-key-monitoring/usage-trends${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('auth', path, 'GET');
  }

  @Get('api-key-monitoring/alerts')
  @ApiOperation({ summary: 'API 키 보안 알림 조회' })
  @ApiResponse({ status: 200, description: '알림 조회 성공' })
  async getApiKeyAlerts(
    @Query() query: any,
    @Headers() headers: Record<string, string>,
  ) {
    const queryParams = new URLSearchParams();
    if (query.severity) queryParams.append('severity', query.severity);

    const path = `/api-key-monitoring/alerts${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('auth', path, 'GET');
  }

  @Get('api-key-monitoring/performance')
  @ApiOperation({ summary: 'API 키 성능 메트릭' })
  @ApiResponse({ status: 200, description: '성능 메트릭 조회 성공' })
  async getApiKeyPerformance(
    @Query() query: any,
    @Headers() headers: Record<string, string>,
  ) {
    const queryParams = new URLSearchParams();
    if (query.timeWindow) queryParams.append('timeWindow', query.timeWindow);

    const path = `/api-key-monitoring/performance${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('auth', path, 'GET');
  }
}
