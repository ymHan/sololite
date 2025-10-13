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
  HttpStatus,
  HttpCode,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiParam, ApiQuery, ApiSecurity } from '@nestjs/swagger';
import { ApiKeyService } from '@libs/shared';
import { ApiKeyGuard, ApiKeyMetadata } from '@libs/shared';
import { RequireApiKey, RequirePartnerApiKey } from '@libs/shared';
import { OwnerType } from '@libs/entities/auth-service';

/**
 * API 키 관리 컨트롤러
 * 
 * API 키의 생성, 조회, 수정, 삭제 등의 관리 기능을 제공합니다.
 * 권한 기반 접근 제어를 통해 사용자 타입별로 다른 작업을 허용합니다.
 * 
 * 주요 기능:
 * - API 키 생성 및 관리
 * - 권한별 API 키 접근 제어
 * - 파트너 API 키 관리
 * - API 키 검증 및 통계
 * 
 * 보안을 위해 ApiKeyGuard를 사용하여 모든 요청을 인증합니다.
 */

export interface CreateApiKeyDto {
  ownerType: OwnerType;
  ownerId?: string;
  name?: string;
  scopes?: string[];
  expiresAt?: Date;
  rateLimitPerHour?: number;
}

export interface UpdateApiKeyDto {
  name?: string;
  scopes?: string[];
  isActive?: boolean;
  expiresAt?: Date;
  rateLimitPerHour?: number;
}

export interface ApiKeyListQuery {
  ownerType?: OwnerType;
  ownerId?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

@ApiTags('API 키 관리 (API Keys)')
@ApiSecurity('api-key')
@Controller('api-keys')
@UseGuards(ApiKeyGuard)
export class ApiKeyController {
  constructor(private readonly apiKeyService: ApiKeyService) {}

  /**
   * API 키 생성
   */
  @Post()
  @RequireApiKey(['api_key:create'], [OwnerType.ADMIN, OwnerType.SYSTEM])
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ 
    summary: 'API 키 생성',
    description: `새로운 API 키를 생성합니다 (관리자 및 시스템 전용).
    
**Stripe 스타일 API 키:**
- 형식: \`sk_[22자 랜덤 문자열]\`
- keyId: 공개 식별자 (로그, 모니터링용)
- secret: 실제 인증에 사용 (bcrypt 해싱 후 저장, salt rounds: 14)

**소유자 타입:**
- SYSTEM: 시스템 레벨 (모든 권한)
- ADMIN: 관리자 (관리 기능)
- USER: 일반 사용자
- PARTNER: 파트너 조직

**권한 스코프:**
- "*": 모든 권한
- "api_key:read": API 키 조회
- "api_key:create": API 키 생성
- 등등...

**주의:**
- keyValue(실제 키 값)는 생성 시 1회만 반환됩니다
- 이후에는 복구 불가능하므로 안전하게 보관해야 합니다`
  })
  @ApiBody({
    description: 'API 키 생성 요청',
    schema: {
      type: 'object',
      required: ['ownerType'],
      properties: {
        ownerType: { type: 'string', enum: ['SYSTEM', 'ADMIN', 'USER', 'PARTNER'], example: 'PARTNER', description: '소유자 타입' },
        ownerId: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000', description: '소유자 ID (UUID)' },
        name: { type: 'string', example: 'Production API Key', description: 'API 키 이름 (식별용)' },
        scopes: { type: 'array', items: { type: 'string' }, example: ['video:upload', 'clip:create'], description: '권한 스코프 목록' },
        expiresAt: { type: 'string', format: 'date-time', example: '2025-12-31T23:59:59Z', description: '만료 시간 (선택, null이면 무기한)' },
        rateLimitPerHour: { type: 'number', example: 1000, description: '시간당 API 호출 제한 (선택)' }
      }
    }
  })
  @ApiResponse({ 
    status: 201, 
    description: 'API 키 생성 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            apiKey: {
              type: 'object',
              properties: {
                id: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
                keyId: { type: 'string', example: 'key_abc123xyz789', description: '공개 식별자' },
                name: { type: 'string', example: 'Production API Key' },
                ownerType: { type: 'string', example: 'PARTNER' },
                ownerId: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440001' },
                scopes: { type: 'array', items: { type: 'string' }, example: ['video:upload'] },
                isActive: { type: 'boolean', example: true },
                expiresAt: { type: 'string', format: 'date-time', nullable: true },
                createdAt: { type: 'string', format: 'date-time' },
                rateLimitPerHour: { type: 'number', example: 1000 }
              }
            },
            keyValue: { type: 'string', example: 'sk_abc123xyz789def456ghi789', description: '⚠️ 실제 API 키 값 (1회만 표시, 안전하게 보관 필요!)' }
          }
        }
      }
    }
  })
  @ApiResponse({ status: 400, description: '잘못된 요청 (필수 필드 누락)' })
  @ApiResponse({ status: 403, description: '권한 없음 (ADMIN 또는 SYSTEM 권한 필요)' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
  async createApiKey(@Body() createApiKeyDto: CreateApiKeyDto) {
    const { apiKey, keyValue } = await this.apiKeyService.createApiKey(
      createApiKeyDto.ownerType,
      createApiKeyDto.ownerId || null,
      createApiKeyDto.scopes || ['*'],
      createApiKeyDto.name,
      createApiKeyDto.expiresAt,
    );

    return {
      success: true,
      data: {
        apiKey: {
          id: apiKey.id,
          keyId: apiKey.keyId,
          name: apiKey.name,
          ownerType: apiKey.ownerType,
          ownerId: apiKey.ownerId,
          scopes: apiKey.scopes,
          isActive: apiKey.isActive,
          expiresAt: apiKey.expiresAt,
          createdAt: apiKey.createdAt,
          rateLimitPerHour: apiKey.rateLimitPerHour,
        },
        keyValue, // 생성 시에만 반환
      },
    };
  }

  /**
   * API 키 목록 조회
   */
  @Get()
  @RequireApiKey(['api_key:read'], [OwnerType.ADMIN, OwnerType.SYSTEM])
  @ApiOperation({ 
    summary: 'API 키 목록 조회',
    description: `등록된 모든 API 키 목록을 조회합니다 (관리자 전용).
    
**필터링 옵션:**
- ownerType: 소유자 타입별 필터링
- ownerId: 특정 소유자의 키만 조회
- isActive: 활성화 상태 필터링

**페이지네이션:**
- 기본: 페이지당 20개
- 최대: 100개까지 조회 가능

**응답 정보:**
- API 키 메타데이터 (keyValue는 포함 안 됨)
- 사용 통계 (lastUsedAt, usageCount)
- 페이지네이션 정보`
  })
  @ApiQuery({ name: 'ownerType', required: false, enum: ['SYSTEM', 'ADMIN', 'USER', 'PARTNER'], description: '소유자 타입 필터' })
  @ApiQuery({ name: 'ownerId', required: false, type: String, description: '소유자 ID 필터' })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean, description: '활성화 상태 필터 (true/false)' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1, description: '페이지 번호 (기본값: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20, description: '페이지당 항목 수 (기본값: 20)' })
  @ApiResponse({ 
    status: 200, 
    description: 'API 키 목록 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            apiKeys: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  keyId: { type: 'string', example: 'key_abc123' },
                  name: { type: 'string', example: 'Production API Key' },
                  ownerType: { type: 'string', example: 'PARTNER' },
                  scopes: { type: 'array', items: { type: 'string' } },
                  isActive: { type: 'boolean' },
                  usageCount: { type: 'number', example: 1250 },
                  lastUsedAt: { type: 'string', format: 'date-time', nullable: true }
                }
              }
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'number', example: 1 },
                limit: { type: 'number', example: 20 },
                total: { type: 'number', example: 156 },
                totalPages: { type: 'number', example: 8 },
                hasNext: { type: 'boolean', example: true },
                hasPrev: { type: 'boolean', example: false }
              }
            }
          }
        }
      }
    }
  })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
  async getApiKeys(@Query() query: ApiKeyListQuery) {
    try {
      const page = query.page || 1;
      const limit = query.limit || 20;
      const offset = (page - 1) * limit;

      const queryParams: {
        ownerType?: OwnerType;
        ownerId?: string;
        isActive?: boolean;
        limit?: number;
        offset?: number;
      } = {
        limit,
        offset,
      };
      
      if (query.ownerType) queryParams.ownerType = query.ownerType;
      if (query.ownerId) queryParams.ownerId = query.ownerId;
      if (query.isActive !== undefined) queryParams.isActive = query.isActive;

      const { apiKeys, total } = await this.apiKeyService.getApiKeys(queryParams);

      return {
        success: true,
        data: {
          apiKeys: apiKeys.map((apiKey) => ({
            id: apiKey.id,
            keyId: apiKey.keyId,
            name: apiKey.name,
            ownerType: apiKey.ownerType,
            ownerId: apiKey.ownerId,
            scopes: apiKey.scopes,
            isActive: apiKey.isActive,
            expiresAt: apiKey.expiresAt,
            createdAt: apiKey.createdAt,
            lastUsedAt: apiKey.lastUsedAt,
            usageCount: apiKey.usageCount,
          })),
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasNext: page * limit < total,
            hasPrev: page > 1,
          },
        },
      };
    } catch (error) {
      console.error('Failed to get API keys:', error);
      return {
        success: false,
        error: 'Failed to retrieve API keys',
      };
    }
  }

  /**
   * 특정 API 키 조회
   */
  @Get(':keyId')
  @RequireApiKey(['api_key:read'], [OwnerType.ADMIN, OwnerType.SYSTEM])
  @ApiOperation({ 
    summary: '특정 API 키 상세 조회',
    description: `keyId로 특정 API 키의 상세 정보를 조회합니다.
    
**조회 정보:**
- API 키 메타데이터 (이름, 소유자, 스코프)
- 활성화 상태 및 만료 시간
- 사용 통계 (마지막 사용 시간, IP, 총 사용 횟수)
- Rate Limit 설정

**보안:**
- keyValue(실제 키 값)는 절대 반환되지 않습니다
- 해시된 값만 DB에 저장됨`
  })
  @ApiParam({ name: 'keyId', description: 'API 키 공개 식별자', example: 'key_abc123xyz789' })
  @ApiResponse({ 
    status: 200, 
    description: 'API 키 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            apiKey: {
              type: 'object',
              properties: {
                id: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
                keyId: { type: 'string', example: 'key_abc123xyz789' },
                name: { type: 'string', example: 'Production API Key' },
                ownerType: { type: 'string', example: 'PARTNER' },
                ownerId: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440001' },
                scopes: { type: 'array', items: { type: 'string' }, example: ['video:upload', 'clip:create'] },
                isActive: { type: 'boolean', example: true },
                expiresAt: { type: 'string', format: 'date-time', nullable: true },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
                lastUsedAt: { type: 'string', format: 'date-time', nullable: true },
                lastUsedIp: { type: 'string', example: '192.168.1.100', nullable: true },
                usageCount: { type: 'number', example: 1250 }
              }
            }
          }
        }
      }
    }
  })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiResponse({ status: 404, description: 'API 키를 찾을 수 없음' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
  async getApiKey(@Param('keyId') keyId: string) {
    try {
      const apiKey = await this.apiKeyService.getApiKeyById(keyId);

      if (!apiKey) {
        return {
          success: false,
          error: 'API key not found',
        };
      }

      return {
        success: true,
        data: {
          apiKey: {
            id: apiKey.id,
            keyId: apiKey.keyId,
            name: apiKey.name,
            ownerType: apiKey.ownerType,
            ownerId: apiKey.ownerId,
            scopes: apiKey.scopes,
            isActive: apiKey.isActive,
            expiresAt: apiKey.expiresAt,
            createdAt: apiKey.createdAt,
            updatedAt: apiKey.updatedAt,
            lastUsedAt: apiKey.lastUsedAt,
            lastUsedIp: apiKey.lastUsedIp,
            usageCount: apiKey.usageCount,
          },
        },
      };
    } catch (error) {
      console.error('Failed to get API key:', error);
      return {
        success: false,
        error: 'Failed to retrieve API key',
      };
    }
  }

  /**
   * API 키 수정
   */
  @Put(':keyId')
  @RequireApiKey(['api_key:update'], [OwnerType.ADMIN, OwnerType.SYSTEM])
  async updateApiKey(@Param('keyId') keyId: string, @Body() updateApiKeyDto: UpdateApiKeyDto) {
    try {
      const updateParams: {
        name?: string;
        scopes?: string[];
        isActive?: boolean;
        expiresAt?: Date;
        rateLimitPerHour?: number;
      } = {};
      
      if (updateApiKeyDto.name !== undefined) updateParams.name = updateApiKeyDto.name;
      if (updateApiKeyDto.scopes !== undefined) updateParams.scopes = updateApiKeyDto.scopes;
      if (updateApiKeyDto.isActive !== undefined) updateParams.isActive = updateApiKeyDto.isActive;
      if (updateApiKeyDto.expiresAt !== undefined) updateParams.expiresAt = updateApiKeyDto.expiresAt;
      if (updateApiKeyDto.rateLimitPerHour !== undefined) updateParams.rateLimitPerHour = updateApiKeyDto.rateLimitPerHour;

      const updatedApiKey = await this.apiKeyService.updateApiKey(keyId, updateParams);

      if (!updatedApiKey) {
        return {
          success: false,
          error: 'API key not found',
        };
      }

      return {
        success: true,
        data: {
          apiKey: {
            id: updatedApiKey.id,
            keyId: updatedApiKey.keyId,
            name: updatedApiKey.name,
            ownerType: updatedApiKey.ownerType,
            ownerId: updatedApiKey.ownerId,
            scopes: updatedApiKey.scopes,
            isActive: updatedApiKey.isActive,
            expiresAt: updatedApiKey.expiresAt,
            updatedAt: updatedApiKey.updatedAt,
          },
        },
      };
    } catch (error) {
      console.error('Failed to update API key:', error);
      return {
        success: false,
        error: 'Failed to update API key',
      };
    }
  }

  /**
   * API 키 비활성화 (리보크)
   */
  @Delete(':keyId/revoke')
  @RequireApiKey(['api_key:revoke'], [OwnerType.ADMIN, OwnerType.SYSTEM])
  @HttpCode(HttpStatus.NO_CONTENT)
  async revokeApiKey(@Param('keyId') keyId: string) {
    await this.apiKeyService.revokeApiKey(keyId);
    return {
      success: true,
      message: 'API key revoked successfully',
    };
  }

  /**
   * API 키 삭제
   */
  @Delete(':keyId')
  @RequireApiKey(['api_key:delete'], [OwnerType.ADMIN, OwnerType.SYSTEM])
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteApiKey(@Param('keyId') keyId: string) {
    await this.apiKeyService.deleteApiKey(keyId);
    return {
      success: true,
      message: 'API key deleted successfully',
    };
  }

  /**
   * API 키 검증 (테스트용)
   */
  @Post('validate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'API 키 검증 (Public)',
    description: `API 키의 유효성을 검증합니다. 인증이 필요 없는 Public 엔드포인트입니다.
    
**검증 항목:**
- API 키 형식 검증 (sk_ 접두사)
- Secret 해시 매칭 (bcrypt compare)
- 활성화 상태 확인 (isActive)
- 만료 시간 확인
- 권한 스코프 확인

**사용 시나리오:**
- 개발/테스트 환경에서 API 키 테스트
- 클라이언트 통합 전 검증
- 트러블슈팅 및 디버깅

**보안 고려사항:**
- 프로덕션 환경에서는 이 엔드포인트 비활성화 권장
- Rate Limiting 적용 필요`
  })
  @ApiBody({
    description: 'API 키 검증 요청',
    schema: {
      type: 'object',
      required: ['apiKey'],
      properties: {
        apiKey: { type: 'string', example: 'sk_abc123xyz789def456ghi789', description: 'API 키 전체 값' },
        scopes: { type: 'array', items: { type: 'string' }, example: ['video:upload'], description: '확인할 권한 스코프 (선택)' }
      }
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'API 키 검증 완료',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            isValid: { type: 'boolean', example: true, description: 'API 키 유효 여부' },
            ownerType: { type: 'string', example: 'PARTNER' },
            ownerId: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440001' },
            scopes: { type: 'array', items: { type: 'string' } },
            error: { type: 'string', nullable: true, example: 'API key expired', description: '에러 메시지 (무효한 경우)' }
          }
        }
      }
    }
  })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
  async validateApiKey(@Body() body: { apiKey: string; scopes?: string[] }) {
    const validationResult = await this.apiKeyService.validateApiKey(
      body.apiKey,
      body.scopes || [],
    );

    return {
      success: true,
      data: {
        isValid: validationResult.isValid,
        ownerType: validationResult.ownerType,
        ownerId: validationResult.ownerId,
        scopes: validationResult.scopes,
        error: validationResult.error,
      },
    };
  }

  /**
   * 파트너 API 키 검증 (레거시 지원)
   */
  @Post('validate-partner')
  @HttpCode(HttpStatus.OK)
  async validatePartnerApiKey(@Body() body: { apiKey: string }) {
    const partner = await this.apiKeyService.validatePartnerApiKey(body.apiKey);

    return {
      success: true,
      data: {
        isValid: !!partner,
        partner: partner
          ? {
              id: partner.id,
              name: partner.name,
              isActive: partner.isActive,
              apiKeyExpiresAt: partner.apiKeyExpiresAt,
            }
          : null,
      },
    };
  }

  /**
   * 내 API 키 목록 조회 (파트너용)
   */
  @Get('my-keys')
  @RequirePartnerApiKey(['api_key:read'])
  async getMyApiKeys(@Request() req: any) {
    try {
      // 현재 요청의 API 키 메타데이터에서 파트너 정보 추출
      const apiKeyMetadata = req.apiKeyMetadata;
      const partnerId = apiKeyMetadata?.ownerId;

      if (!partnerId) {
        return {
          success: false,
          error: 'Partner ID not found in API key metadata',
        };
      }

      const { apiKeys, total } = await this.apiKeyService.getApiKeys({
        ownerType: OwnerType.PARTNER,
        ownerId: partnerId,
        limit: 100, // 파트너는 자신의 키만 조회
        offset: 0,
      });

      return {
        success: true,
        data: {
          apiKeys: apiKeys.map((apiKey) => ({
            id: apiKey.id,
            keyId: apiKey.keyId,
            name: apiKey.name,
            scopes: apiKey.scopes,
            isActive: apiKey.isActive,
            expiresAt: apiKey.expiresAt,
            createdAt: apiKey.createdAt,
            lastUsedAt: apiKey.lastUsedAt,
            usageCount: apiKey.usageCount,
          })),
          total,
        },
      };
    } catch (error) {
      console.error('Failed to get my API keys:', error);
      return {
        success: false,
        error: 'Failed to retrieve your API keys',
      };
    }
  }

  /**
   * 파트너용 API 키 생성
   */
  @Post('partner')
  @RequirePartnerApiKey(['api_key:create'])
  @HttpCode(HttpStatus.CREATED)
  async createPartnerApiKey(
    @Body() body: { name?: string; scopes?: string[] },
    @Request() req: any,
  ) {
    try {
      // 현재 요청의 API 키 메타데이터에서 파트너 정보 추출
      const apiKeyMetadata = req.apiKeyMetadata;
      const partnerId = apiKeyMetadata?.ownerId;

      if (!partnerId) {
        return {
          success: false,
          error: 'Partner ID not found in API key metadata',
        };
      }

      const { apiKey, keyValue } = await this.apiKeyService.createApiKey(
        OwnerType.PARTNER,
        partnerId,
        body.scopes || ['*'],
        body.name || `Partner API Key ${new Date().toISOString()}`,
        undefined, // 만료일 없음
      );

      return {
        success: true,
        data: {
          apiKey: {
            id: apiKey.id,
            keyId: apiKey.keyId,
            name: apiKey.name,
            scopes: apiKey.scopes,
            isActive: apiKey.isActive,
            expiresAt: apiKey.expiresAt,
            createdAt: apiKey.createdAt,
          },
          keyValue, // 생성 시에만 반환
        },
      };
    } catch (error) {
      console.error('Failed to create partner API key:', error);
      return {
        success: false,
        error: 'Failed to create API key',
      };
    }
  }
}
