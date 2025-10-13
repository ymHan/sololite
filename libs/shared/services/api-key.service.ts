import { Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { ApiKey, OwnerType } from '@libs/entities/auth-service/api-key.entity';
import { Partner } from '@libs/entities/partner-service/partner.entity';
import { ReadWriteSplitService } from '@libs/saga';
import { ApiKeyUtils } from '@libs/shared/utils/api-key.utils';
import * as crypto from 'crypto';

export interface ApiKeyValidationResult {
  isValid: boolean;
  apiKey?: ApiKey;
  partner?: Partner;
  ownerType: OwnerType;
  ownerId?: string;
  scopes: string[];
  error?: string;
}

@Injectable()
export class ApiKeyService {
  constructor(
    private readonly readWriteSplit: ReadWriteSplitService,
  ) {}

  /**
   * API 키 검증
   * @param apiKeyValue - 검증할 API 키 값
   * @param requiredScopes - 필요한 스코프 목록
   * @param clientIp - 클라이언트 IP 주소
   * @returns 검증 결과
   */
  async validateApiKey(
    apiKeyValue: string,
    requiredScopes: string[] = [],
    clientIp?: string,
  ): Promise<ApiKeyValidationResult> {
    try {
      // API 키 형식 검증
      if (!this.isValidApiKeyFormat(apiKeyValue)) {
        return {
          isValid: false,
          ownerType: OwnerType.USER,
          scopes: [],
          error: 'Invalid API key format',
        };
      }

      // API 키에서 keyId 추출
      const keyId = this.extractKeyId(apiKeyValue);
      const keySecret = this.extractKeySecret(apiKeyValue);

      if (!keyId || !keySecret) {
        return {
          isValid: false,
          ownerType: OwnerType.USER,
          scopes: [],
          error: 'Invalid API key format',
        };
      }

      // 데이터베이스에서 API 키 조회
      const apiKey = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.createQueryBuilder(ApiKey, 'apiKey')
          .where('apiKey.keyId = :keyId', { keyId })
          .getOne();
      });

      if (!apiKey) {
        return {
          isValid: false,
          ownerType: OwnerType.USER,
          scopes: [],
          error: 'API key not found',
        };
      }

      // 비밀 키 검증
      if (!(await this.verifyKeySecret(keySecret, apiKey.keySecretHash))) {
        return {
          isValid: false,
          ownerType: OwnerType.USER,
          scopes: [],
          error: 'Invalid API key',
        };
      }

      // 활성 상태 및 만료 검증
      if (!apiKey.isActiveAndNotExpired()) {
        return {
          isValid: false,
          ownerType: apiKey.ownerType,
          scopes: apiKey.scopes,
          error: apiKey.isExpired() ? 'API key expired' : 'API key is inactive',
        };
      }

      // 스코프 검증
      if (requiredScopes.length > 0) {
        const hasRequiredScopes = requiredScopes.every(scope =>
          apiKey.hasScope(scope),
        );
        if (!hasRequiredScopes) {
          return {
            isValid: false,
            apiKey,
            ownerType: apiKey.ownerType,
            ownerId: apiKey.ownerId ?? undefined,
            scopes: apiKey.scopes,
            error: 'Insufficient permissions',
          };
        }
      }

      // 사용량 업데이트 (비동기로 처리)
      this.updateUsageStats(apiKey, clientIp).catch(console.error);

      // 파트너 정보 조회 (파트너 타입인 경우)
      let partner: Partner | undefined;
      if (apiKey.ownerType === OwnerType.PARTNER && apiKey.ownerId) {
        const foundPartner = await this.readWriteSplit.runReadQuery(async (manager) => {
          return await manager.findOne(Partner, {
            where: { id: apiKey.ownerId ?? '' },
          });
        });
        partner = foundPartner ?? undefined;
      }

      return {
        isValid: true,
        apiKey,
        partner,
        ownerType: apiKey.ownerType,
        ownerId: apiKey.ownerId ?? undefined,
        scopes: apiKey.scopes,
      };
    } catch (error) {
      console.error('API key validation error:', error);
      console.error('Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });
      return {
        isValid: false,
        ownerType: OwnerType.USER,
        scopes: [],
        error: 'Internal validation error',
      };
    }
  }

  /**
   * 파트너 API 키 검증 (레거시 지원)
   * @param apiKey - 파트너 API 키
   * @returns 파트너 정보
   */
  async validatePartnerApiKey(apiKey: string): Promise<Partner | null> {
    try {
      const partner = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(Partner, {
          where: { apiKey },
        });
      });

      if (!partner || !partner.isActive) {
        return null;
      }

      // API 키 만료 검증
      if (partner.apiKeyExpiresAt && partner.apiKeyExpiresAt < new Date()) {
        return null;
      }

      return partner;
    } catch (error) {
      console.error('Partner API key validation error:', error);
      return null;
    }
  }

  /**
   * API 키 생성
   * @param ownerType - 소유자 타입
   * @param ownerId - 소유자 ID
   * @param scopes - 스코프 목록
   * @param name - API 키 이름
   * @param expiresAt - 만료 시각
   * @returns 생성된 API 키 정보
   */
  async createApiKey(
    ownerType: OwnerType,
    ownerId: string | null,
    scopes: string[] = ['*'],
    name?: string,
    expiresAt?: Date,
  ): Promise<{ apiKey: ApiKey; keyValue: string }> {
    const keyId = this.generateKeyId();
    const keySecret = this.generateKeySecret();
    const keySecretHash = await this.hashKeySecret(keySecret);

    const apiKey = await this.readWriteSplit.runWriteTransaction(async (manager) => {
      const newApiKey = manager.create(ApiKey, {
        ownerType,
        ownerId,
        keyId,
        keySecretHash,
        name,
        scopes,
        expiresAt,
      });

      return await manager.save(ApiKey, newApiKey);
    });

    const keyValue = `${keyId}.${keySecret}`;

    return {
      apiKey,
      keyValue,
    };
  }

  /**
   * API 키 비활성화
   * @param keyId - API 키 ID
   */
  async revokeApiKey(keyId: string): Promise<void> {
    await this.readWriteSplit.runWriteTransaction(async (manager) => {
      await manager.update(ApiKey, { keyId }, { isActive: false, updatedAt: new Date() });
    });
  }

  /**
   * API 키 삭제
   * @param keyId - API 키 ID
   */
  async deleteApiKey(keyId: string): Promise<void> {
    await this.readWriteSplit.runWriteTransaction(async (manager) => {
      await manager.softDelete(ApiKey, { keyId });
    });
  }

  /**
   * API 키 형식 검증
   * @param apiKey - 검증할 API 키
   * @returns 유효한 형식인지 여부
   */
  private isValidApiKeyFormat(apiKey: string): boolean {
    // 형식: sk_live_xxxxxxxxxxxx.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
    const pattern = /^sk_(live|test)_[A-Za-z0-9_-]{12}\.[A-Za-z0-9_-]{48}$/;
    return pattern.test(apiKey);
  }

  /**
   * API 키에서 keyId 추출
   * @param apiKey - API 키
   * @returns keyId
   */
  private extractKeyId(apiKey: string): string | null {
    const parts = apiKey.split('.');
    return parts.length === 2 ? parts[0] ?? null : null;
  }

  /**
   * API 키에서 keySecret 추출
   * @param apiKey - API 키
   * @returns keySecret
   */
  private extractKeySecret(apiKey: string): string | null {
    const parts = apiKey.split('.');
    return parts.length === 2 ? parts[1] ?? null : null;
  }

  /**
   * keyId 생성
   * @returns 생성된 keyId
   */
  private generateKeyId(): string {
    const prefix = 'sk_live_';
    const randomPart = crypto.randomBytes(9).toString('base64url');
    return `${prefix}${randomPart}`;
  }

  /**
   * keySecret 생성
   * @returns 생성된 keySecret
   */
  private generateKeySecret(): string {
    return ApiKeyUtils.generateKeySecret();
  }

  /**
   * keySecret 해시화
   * @param keySecret - 원본 keySecret
   * @returns 해시된 keySecret
   */
  private async hashKeySecret(keySecret: string): Promise<string> {
    return ApiKeyUtils.hashKeySecret(keySecret);
  }

  /**
   * keySecret 검증
   * @param keySecret - 검증할 keySecret
   * @param hash - 저장된 해시
   * @returns 일치하는지 여부
   */
  private async verifyKeySecret(keySecret: string, hash: string): Promise<boolean> {
    return ApiKeyUtils.verifyKeySecret(keySecret, hash);
  }

  /**
   * API 키 목록 조회
   * @param options - 조회 옵션
   * @returns API 키 목록과 총 개수
   */
  async getApiKeys(options: {
    ownerType?: OwnerType;
    ownerId?: string;
    isActive?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<{ apiKeys: ApiKey[]; total: number }> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        const whereConditions: any = {};
        
        if (options.ownerType) {
          whereConditions.ownerType = options.ownerType;
        }
        
        if (options.ownerId) {
          whereConditions.ownerId = options.ownerId;
        }
        
        if (options.isActive !== undefined) {
          whereConditions.isActive = options.isActive;
        }

        const [apiKeys, total] = await manager.findAndCount(ApiKey, {
          where: whereConditions,
          order: { createdAt: 'DESC' },
          take: options.limit || 50,
          skip: options.offset || 0,
        });

        return { apiKeys, total };
      });
    } catch (error) {
      console.error('Failed to get API keys:', error);
      throw error;
    }
  }

  /**
   * ID로 API 키 조회
   * @param keyId - API 키 ID
   * @returns API 키 정보
   */
  async getApiKeyById(keyId: string): Promise<ApiKey | null> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(ApiKey, {
          where: { keyId },
        });
      });
    } catch (error) {
      console.error('Failed to get API key by ID:', error);
      throw error;
    }
  }

  /**
   * API 키 수정
   * @param keyId - API 키 ID
   * @param updateData - 수정할 데이터
   * @returns 수정된 API 키 정보
   */
  async updateApiKey(keyId: string, updateData: {
    name?: string;
    scopes?: string[];
    isActive?: boolean;
    expiresAt?: Date;
    rateLimitPerHour?: number;
  }): Promise<ApiKey | null> {
    try {
      return await this.readWriteSplit.runWriteTransaction(async (manager) => {
        const apiKey = await manager.findOne(ApiKey, { where: { keyId } });
        if (!apiKey) {
          return null;
        }

        Object.assign(apiKey, updateData);
        apiKey.updatedAt = new Date();

        return await manager.save(ApiKey, apiKey);
      });
    } catch (error) {
      console.error('Failed to update API key:', error);
      throw error;
    }
  }

  /**
   * API 키 사용량 통계 업데이트
   * @param apiKey - API 키 엔티티
   * @param clientIp - 클라이언트 IP 주소
   */
  private async updateUsageStats(apiKey: ApiKey, clientIp?: string): Promise<void> {
    try {
      // 사용량 증가
      apiKey.usageCount = (apiKey.usageCount || 0) + 1;
      apiKey.lastUsedAt = new Date();
      
      if (clientIp) {
        apiKey.lastUsedIp = clientIp;
      }

      // 비동기로 저장 (성능을 위해 await 하지 않음)
      this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.save(ApiKey, apiKey);
      }).catch(error => {
        console.error('Failed to update API key usage stats:', error);
      });
    } catch (error) {
      console.error('Failed to update usage stats:', error);
    }
  }
}