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
