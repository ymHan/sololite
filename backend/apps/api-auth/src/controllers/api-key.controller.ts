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
} from '@nestjs/common';
import { ApiKeyService } from '../../../libs/shared/services/api-key.service';
import { ApiKeyGuard, ApiKeyMetadata } from '../../../libs/shared/guards/api-key.guard';
import { RequireApiKey, RequirePartnerApiKey } from '../../../libs/shared/decorators/api-key.decorator';
import { OwnerType } from '../../../libs/entities/auth-service/api-key.entity';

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
      createApiKeyDto.ownerId,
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
    // TODO: 페이지네이션 및 필터링 구현
    return {
      success: true,
      data: {
        message: 'API key list endpoint - implementation needed',
        query,
      },
    };
  }

  /**
   * 특정 API 키 조회
   */
  @Get(':keyId')
  @RequireApiKey(['api_key:read'], [OwnerType.ADMIN, OwnerType.SYSTEM])
  async getApiKey(@Param('keyId') keyId: string) {
    // TODO: 특정 API 키 조회 구현
    return {
      success: true,
      data: {
        message: 'API key detail endpoint - implementation needed',
        keyId,
      },
    };
  }

  /**
   * API 키 수정
   */
  @Put(':keyId')
  @RequireApiKey(['api_key:update'], [OwnerType.ADMIN, OwnerType.SYSTEM])
  async updateApiKey(
    @Param('keyId') keyId: string,
    @Body() updateApiKeyDto: UpdateApiKeyDto,
  ) {
    // TODO: API 키 수정 구현
    return {
      success: true,
      data: {
        message: 'API key update endpoint - implementation needed',
        keyId,
        updateData: updateApiKeyDto,
      },
    };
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
        partner: partner ? {
          id: partner.id,
          name: partner.name,
          isActive: partner.isActive,
          apiKeyExpiresAt: partner.apiKeyExpiresAt,
        } : null,
      },
    };
  }

  /**
   * 내 API 키 목록 조회 (파트너용)
   */
  @Get('my-keys')
  @RequirePartnerApiKey(['api_key:read'])
  async getMyApiKeys() {
    // TODO: 파트너의 API 키 목록 조회 구현
    return {
      success: true,
      data: {
        message: 'My API keys endpoint - implementation needed',
      },
    };
  }

  /**
   * 파트너용 API 키 생성
   */
  @Post('partner')
  @RequirePartnerApiKey(['api_key:create'])
  @HttpCode(HttpStatus.CREATED)
  async createPartnerApiKey(@Body() body: { name?: string; scopes?: string[] }) {
    // TODO: 파트너의 API 키 생성 구현
    return {
      success: true,
      data: {
        message: 'Partner API key creation endpoint - implementation needed',
        body,
      },
    };
  }
}
