import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  HttpCode,
  HttpStatus,
  Param,
  Query,
} from '@nestjs/common';
import { URLSearchParams } from 'url';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { GatewayService } from '../services/gateway.service';
import {
  RegisterDto,
  LoginDto,
  RefreshTokenDto,
  LogoutDto,
  CreateApiKeyDto,
  GetApiKeysQueryDto,
  ValidateApiKeyDto,
  ValidatePartnerApiKeyDto,
  CreatePartnerApiKeyDto,
  UpdateApiKeyDto,
  GetApiKeyStatsQueryDto,
  GetApiKeyUsageQueryDto,
  GetApiKeyUsageTrendsQueryDto,
  GetApiKeyAlertsQueryDto,
  GetApiKeyPerformanceQueryDto,
} from '../dto/auth.dto';

@Controller('api/v1/auth')
export class AuthProxyController {
  constructor(private readonly gatewayService: GatewayService) {}

  @Post('register')
  @ApiTags('Auth - Register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '사용자 회원가입',
    description: '새로운 사용자 계정을 생성합니다. 이메일과 비밀번호가 필요합니다.',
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
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: '잘못된 요청 - 필수 필드 누락 또는 형식 오류',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: '이메일 형식이 올바르지 않습니다.' },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 409,
    description: '이미 존재하는 이메일',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: '이미 존재하는 이메일입니다.' },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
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
  async register(@Body() body: RegisterDto) {
    return this.gatewayService.proxyRequest('auth', '/auth/register', 'POST', body);
  }

  @Post('login')
  @ApiTags('Auth - Login')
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
  async login(@Body() body: LoginDto) {
    return this.gatewayService.proxyRequest('auth', '/auth/login', 'POST', body);
  }

  @Post('refresh')
  @ApiTags('Auth - Token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Access Token 갱신',
    description: 'Refresh Token을 사용하여 새로운 Access Token을 발급받습니다.',
  })
  @ApiResponse({
    status: 200,
    description: '토큰 갱신 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        accessToken: { type: 'string', example: 'eyJhbGciOi...' },
        refreshToken: { type: 'string', example: 'refresh_...' },
        expiresIn: { type: 'number', example: 900 },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Refresh Token이 유효하지 않음' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        refreshToken: { type: 'string', example: 'refresh_...' },
      },
      required: ['refreshToken'],
    },
  })
  async refreshToken(@Body() body: RefreshTokenDto) {
    return this.gatewayService.proxyRequest('auth', '/auth/refresh', 'POST', body);
  }

  @Post('logout')
  @ApiTags('Auth - Login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '사용자 로그아웃',
    description: '현재 세션을 종료하고 Refresh Token을 무효화합니다.',
  })
  @ApiResponse({
    status: 200,
    description: '로그아웃 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Successfully logged out' },
      },
    },
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        refreshToken: { type: 'string', example: 'refresh_...' },
      },
    },
  })
  async logout(@Body() body: LogoutDto) {
    return this.gatewayService.proxyRequest('auth', '/auth/logout', 'POST', body);
  }

  @Get('profile')
  @ApiTags('Auth - Profile')
  @ApiOperation({
    summary: '사용자 프로필 조회',
    description: '현재 로그인한 사용자의 프로필 정보를 조회합니다. JWT 토큰 필요.',
  })
  @ApiResponse({
    status: 200,
    description: '프로필 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        user: {
          type: 'object',
          properties: {
            id: { type: 'string', example: '550e8400-...' },
            email: { type: 'string', example: 'user@example.com' },
            name: { type: 'string', example: '홍길동' },
            phone: { type: 'string', example: '010-1234-5678' },
            roles: { type: 'array', items: { type: 'string' }, example: ['user'] },
            permissions: { type: 'array', items: { type: 'string' }, example: ['video:view'] },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: '인증되지 않음 (JWT 토큰 필요)' })
  async getProfile() {
    return this.gatewayService.proxyRequest('auth', '/auth/profile', 'GET');
  }

  @Get('validate')
  @ApiTags('Auth - Token')
  @ApiOperation({
    summary: 'JWT 토큰 검증',
    description: 'JWT 토큰의 유효성을 검증합니다.',
  })
  @ApiResponse({
    status: 200,
    description: '토큰 검증 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        valid: { type: 'boolean', example: true },
        user: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            email: { type: 'string' },
            roles: { type: 'array', items: { type: 'string' } },
          },
        },
        expiresAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({ status: 401, description: '토큰이 유효하지 않음' })
  async validateToken() {
    return this.gatewayService.proxyRequest('auth', '/auth/validate', 'GET');
  }

  @Get('sessions')
  @ApiTags('Auth - Token')
  @ApiOperation({
    summary: '사용자 세션 목록 조회',
    description: '현재 사용자의 활성 세션 목록을 조회합니다.',
  })
  @ApiResponse({
    status: 200,
    description: '세션 목록 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        sessions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              ipAddress: { type: 'string', example: '192.168.1.100' },
              userAgent: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' },
              expiresAt: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: '인증되지 않음' })
  async getUserSessions(@Query('limit') limit?: number, @Query('offset') offset?: number) {
    const queryParams = new URLSearchParams();
    if (limit) queryParams.append('limit', limit.toString());
    if (offset) queryParams.append('offset', offset.toString());

    const path = `/auth/sessions${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('auth', path, 'GET');
  }

  @Post('sessions/:sessionId/invalidate')
  @ApiTags('Auth - Token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '세션 무효화',
    description: '특정 세션을 강제로 무효화합니다.',
  })
  @ApiResponse({
    status: 200,
    description: '세션 무효화 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Session invalidated successfully' },
      },
    },
  })
  @ApiResponse({ status: 401, description: '인증되지 않음' })
  @ApiResponse({ status: 404, description: '세션을 찾을 수 없음' })
  async invalidateSession(@Param('sessionId') sessionId: string) {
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
  @ApiTags('Auth - API Keys')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'API 키 생성 (관리자 전용)',
    description: `새로운 API 키를 생성합니다. Stripe 스타일 (sk_...) 키를 발급합니다.
    
⚠️ **주의**: keyValue(실제 키 값)는 생성 시 1회만 반환됩니다. 이후 복구 불가능!`,
  })
  @ApiResponse({
    status: 201,
    description: 'API 키 생성 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        apiKey: {
          type: 'object',
          properties: {
            keyId: { type: 'string', example: 'key_abc123...' },
            keyValue: { type: 'string', example: 'sk_xyz789...' },
            name: { type: 'string', example: 'Production API Key' },
            scopes: { type: 'array', items: { type: 'string' }, example: ['video:upload'] },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 403, description: '권한 없음 (ADMIN/SYSTEM 권한 필요)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        ownerType: {
          type: 'string',
          enum: ['SYSTEM', 'ADMIN', 'USER', 'PARTNER'],
          example: 'PARTNER',
        },
        ownerId: { type: 'string', example: '550e8400-...' },
        name: { type: 'string', example: 'Production API Key' },
        scopes: { type: 'array', items: { type: 'string' }, example: ['video:upload'] },
        expiresAt: { type: 'string', format: 'date-time', example: '2025-12-31T23:59:59Z' },
        rateLimitPerHour: { type: 'number', example: 1000 },
      },
      required: ['ownerType'],
    },
  })
  async createApiKey(@Body() body: CreateApiKeyDto) {
    return this.gatewayService.proxyRequest('auth', '/api-keys', 'POST', body);
  }

  @Get('api-keys')
  @ApiTags('Auth - API Keys')
  @ApiOperation({
    summary: 'API 키 목록 조회 (관리자 전용)',
    description: '페이지네이션을 지원하는 API 키 목록을 조회합니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'API 키 목록 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              keyId: { type: 'string' },
              name: { type: 'string' },
              scopes: { type: 'array', items: { type: 'string' } },
              isActive: { type: 'boolean' },
              lastUsedAt: { type: 'string', format: 'date-time' },
            },
          },
        },
        pagination: {
          type: 'object',
          properties: {
            page: { type: 'number' },
            limit: { type: 'number' },
            total: { type: 'number' },
          },
        },
      },
    },
  })
  async getApiKeys(@Query() query: GetApiKeysQueryDto) {
    const queryParams = new URLSearchParams();
    if (query.ownerType) queryParams.append('ownerType', query.ownerType);
    if (query.ownerId) queryParams.append('ownerId', query.ownerId);
    if (query.isActive !== undefined) queryParams.append('isActive', String(query.isActive));
    if (query.page) queryParams.append('page', query.page);
    if (query.limit) queryParams.append('limit', query.limit);

    const path = `/api-keys${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('auth', path, 'GET');
  }

  @Get('api-keys/:keyId')
  @ApiTags('Auth - API Keys')
  @ApiOperation({
    summary: 'API 키 상세 조회',
    description: '특정 API 키의 상세 정보를 조회합니다. 사용 통계 포함.',
  })
  @ApiResponse({
    status: 200,
    description: 'API 키 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        apiKey: {
          type: 'object',
          properties: {
            keyId: { type: 'string' },
            name: { type: 'string' },
            scopes: { type: 'array', items: { type: 'string' } },
            ownerType: { type: 'string' },
            ownerId: { type: 'string' },
            isActive: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
            usageStats: {
              type: 'object',
              properties: {
                totalRequests: { type: 'number' },
                last24Hours: { type: 'number' },
              },
            },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'API 키를 찾을 수 없음' })
  async getApiKey(@Param('keyId') keyId: string) {
    return this.gatewayService.proxyRequest('auth', `/api-keys/${keyId}`, 'GET');
  }

  @Post('api-keys/validate')
  @ApiTags('Auth - API Keys')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'API 키 검증 (Public)',
    description: 'API 키의 유효성을 검증하고 권한 스코프를 확인합니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'API 키 검증 완료',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        valid: { type: 'boolean', example: true },
        keyId: { type: 'string' },
        scopes: { type: 'array', items: { type: 'string' } },
        ownerInfo: {
          type: 'object',
          properties: {
            ownerType: { type: 'string' },
            ownerId: { type: 'string' },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'API 키가 유효하지 않음' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        apiKey: { type: 'string', example: 'sk_xyz789...' },
        requiredScopes: { type: 'array', items: { type: 'string' }, example: ['video:upload'] },
      },
      required: ['apiKey'],
    },
  })
  async validateApiKey(@Body() body: ValidateApiKeyDto) {
    return this.gatewayService.proxyRequest('auth', '/api-keys/validate', 'POST', body);
  }

  @Post('api-keys/validate-partner')
  @ApiTags('Auth - API Keys')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '파트너 API 키 검증',
    description: '파트너 조직의 API 키를 검증합니다.',
  })
  @ApiResponse({
    status: 200,
    description: '파트너 API 키 검증 완료',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        valid: { type: 'boolean', example: true },
        partnerId: { type: 'string' },
        partnerName: { type: 'string' },
        scopes: { type: 'array', items: { type: 'string' } },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'API 키가 유효하지 않음' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        apiKey: { type: 'string', example: 'sk_partner...' },
      },
      required: ['apiKey'],
    },
  })
  async validatePartnerApiKey(@Body() body: ValidatePartnerApiKeyDto) {
    return this.gatewayService.proxyRequest('auth', '/api-keys/validate-partner', 'POST', body);
  }

  @Get('api-keys/my-keys')
  @ApiTags('Auth - API Keys')
  @ApiOperation({
    summary: '내 API 키 목록 조회 (파트너 전용)',
    description: '현재 로그인한 사용자/파트너의 API 키 목록을 조회합니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'API 키 목록 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        apiKeys: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              keyId: { type: 'string' },
              name: { type: 'string' },
              scopes: { type: 'array', items: { type: 'string' } },
              isActive: { type: 'boolean' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: '인증되지 않음' })
  async getMyApiKeys() {
    return this.gatewayService.proxyRequest('auth', '/api-keys/my-keys', 'GET');
  }

  @Post('api-keys/partner')
  @ApiTags('Auth - API Keys')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '파트너용 API 키 생성',
    description: '현재 로그인한 파트너 계정의 API 키를 생성합니다.',
  })
  @ApiResponse({
    status: 201,
    description: 'API 키 생성 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        apiKey: {
          type: 'object',
          properties: {
            keyId: { type: 'string', example: 'key_partner...' },
            keyValue: { type: 'string', example: 'sk_partner...' },
            name: { type: 'string' },
            scopes: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: '인증되지 않음' })
  @ApiResponse({ status: 403, description: '파트너 계정이 아님' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'My API Key' },
        scopes: { type: 'array', items: { type: 'string' }, example: ['video:upload'] },
      },
      required: ['name', 'scopes'],
    },
  })
  async createPartnerApiKey(@Body() body: CreatePartnerApiKeyDto) {
    return this.gatewayService.proxyRequest('auth', '/api-keys/partner', 'POST', body);
  }

  @Put('api-keys/:keyId')
  @ApiTags('Auth - API Keys')
  @ApiOperation({
    summary: 'API 키 수정',
    description: 'API 키의 이름, 스코프, Rate Limit 등을 수정합니다.',
  })
  @ApiResponse({
    status: 200,
    description: 'API 키 수정 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        apiKey: {
          type: 'object',
          properties: {
            keyId: { type: 'string' },
            name: { type: 'string' },
            scopes: { type: 'array', items: { type: 'string' } },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'API 키를 찾을 수 없음' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Updated API Key' },
        scopes: { type: 'array', items: { type: 'string' }, example: ['video:upload'] },
        rateLimitPerHour: { type: 'number', example: 2000 },
      },
    },
  })
  async updateApiKey(@Param('keyId') keyId: string, @Body() body: UpdateApiKeyDto) {
    return this.gatewayService.proxyRequest('auth', `/api-keys/${keyId}`, 'PUT', body);
  }

  @Delete('api-keys/:keyId/revoke')
  @ApiTags('Auth - API Keys')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'API 키 비활성화 (리보크)',
    description: 'API 키를 즉시 비활성화합니다. 삭제되지 않고 비활성 상태로 전환됩니다.',
  })
  @ApiResponse({ status: 204, description: 'API 키 비활성화 성공' })
  @ApiResponse({ status: 404, description: 'API 키를 찾을 수 없음' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  async revokeApiKey(@Param('keyId') keyId: string) {
    return this.gatewayService.proxyRequest('auth', `/api-keys/${keyId}/revoke`, 'DELETE');
  }

  @Delete('api-keys/:keyId')
  @ApiTags('Auth - API Keys')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'API 키 삭제',
    description: 'API 키를 완전히 삭제합니다. 이 작업은 되돌릴 수 없습니다.',
  })
  @ApiResponse({ status: 204, description: 'API 키 삭제 성공' })
  @ApiResponse({ status: 404, description: 'API 키를 찾을 수 없음' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  async deleteApiKey(@Param('keyId') keyId: string) {
    return this.gatewayService.proxyRequest('auth', `/api-keys/${keyId}`, 'DELETE');
  }

  // ============================================
  // API 키 모니터링 엔드포인트
  // ============================================

  @Get('api-key-monitoring/stats')
  @ApiTags('Auth - API Keys')
  @ApiOperation({
    summary: 'API 키 통계 조회 (시스템 관리자 전용)',
    description: `API 키 사용 통계를 조회합니다.
    
**통계 정보:**
- 전체 API 키 수 (활성/비활성)
- 소유자 타입별 분포
- 만료 예정 키 목록
- 사용량 상위 키`,
  })
  @ApiResponse({
    status: 200,
    description: '통계 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            stats: {
              type: 'object',
              properties: {
                totalKeys: { type: 'number', example: 150 },
                activeKeys: { type: 'number', example: 120 },
                inactiveKeys: { type: 'number', example: 30 },
                totalRequests: { type: 'number', example: 50000 },
              },
            },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 403, description: '권한 없음 (SYSTEM 권한 필요)' })
  async getApiKeyStats(@Query() query: GetApiKeyStatsQueryDto) {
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
  @ApiTags('Auth - API Keys')
  @ApiOperation({
    summary: 'API 키 사용량 상세 조회',
    description: `API 키별 사용량 상세 내역을 조회합니다.
    
**조회 정보:**
- 시간별 사용 횟수
- 엔드포인트별 사용 통계
- 성공/실패율
- 평균 응답 시간`,
  })
  @ApiResponse({
    status: 200,
    description: '사용량 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            usage: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  timestamp: { type: 'string', format: 'date-time' },
                  requestCount: { type: 'number' },
                  successCount: { type: 'number' },
                  errorCount: { type: 'number' },
                },
              },
            },
            pagination: {
              type: 'object',
              properties: {
                total: { type: 'number' },
                limit: { type: 'number' },
                offset: { type: 'number' },
                hasMore: { type: 'boolean' },
              },
            },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 403, description: '권한 없음' })
  async getApiKeyUsage(@Query() query: GetApiKeyUsageQueryDto) {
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
  @ApiTags('Auth - API Keys')
  @ApiOperation({
    summary: 'API 키 사용량 트렌드 분석',
    description: `시간대별 API 키 사용량 트렌드를 분석합니다.
    
**트렌드 데이터:**
- 일별/시간별 사용량 그래프
- 증가/감소 추세
- 피크 시간대 분석`,
  })
  @ApiResponse({
    status: 200,
    description: '트렌드 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            trends: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  date: { type: 'string', example: '2025-10-10' },
                  requests: { type: 'number', example: 1000 },
                  errors: { type: 'number', example: 10 },
                },
              },
            },
            summary: {
              type: 'object',
              properties: {
                totalRequests: { type: 'number' },
                averageRequestsPerDay: { type: 'number' },
              },
            },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 403, description: '권한 없음' })
  async getApiKeyUsageTrends(@Query() query: GetApiKeyUsageTrendsQueryDto) {
    const queryParams = new URLSearchParams();
    if (query.days) queryParams.append('days', query.days);
    if (query.keyId) queryParams.append('keyId', query.keyId);

    const path = `/api-key-monitoring/usage-trends${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('auth', path, 'GET');
  }

  @Get('api-key-monitoring/alerts')
  @ApiTags('Auth - API Keys')
  @ApiOperation({
    summary: 'API 키 보안 알림 조회',
    description: `API 키 관련 보안 알림 및 경고를 조회합니다.
    
**알림 유형:**
- 만료 임박 (30일 이내)
- 비정상 사용 패턴 감지
- Rate Limit 초과
- 권한 없는 스코프 접근 시도`,
  })
  @ApiResponse({
    status: 200,
    description: '알림 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            alerts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  keyId: { type: 'string' },
                  severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
                  message: { type: 'string' },
                  timestamp: { type: 'string', format: 'date-time' },
                },
              },
            },
            summary: {
              type: 'object',
              properties: {
                total: { type: 'number' },
                critical: { type: 'number' },
                high: { type: 'number' },
              },
            },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 403, description: '권한 없음' })
  async getApiKeyAlerts(@Query() query: GetApiKeyAlertsQueryDto) {
    const queryParams = new URLSearchParams();
    if (query.severity) queryParams.append('severity', query.severity);

    const path = `/api-key-monitoring/alerts${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('auth', path, 'GET');
  }

  @Get('api-key-monitoring/performance')
  @ApiTags('Auth - API Keys')
  @ApiOperation({
    summary: 'API 키 성능 메트릭',
    description: `API 키별 성능 메트릭을 조회합니다.
    
**성능 지표:**
- 평균 응답 시간
- 성공률/실패율
- 가장 느린 엔드포인트 TOP 10
- 시간대별 에러 분포`,
  })
  @ApiResponse({
    status: 200,
    description: '성능 메트릭 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            performance: {
              type: 'object',
              properties: {
                averageResponseTime: { type: 'number', example: 150 },
                p95ResponseTime: { type: 'number', example: 300 },
                successRate: { type: 'number', example: 99.5 },
              },
            },
            topSlowestKeys: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  keyId: { type: 'string' },
                  avgResponseTime: { type: 'number' },
                },
              },
            },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 403, description: '권한 없음' })
  async getApiKeyPerformance(@Query() query: GetApiKeyPerformanceQueryDto) {
    const queryParams = new URLSearchParams();
    if (query.timeWindow) queryParams.append('timeWindow', query.timeWindow);

    const path = `/api-key-monitoring/performance${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('auth', path, 'GET');
  }
}
