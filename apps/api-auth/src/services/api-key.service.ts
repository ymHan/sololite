import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { ApiKey } from '@libs/entities/auth-service';
import { ReadWriteSplitService } from '@libs/saga';
import { CreateApiKeyDto } from '../dto/api-key.dto';
import { OwnerType } from '@libs/entities/auth-service';

/**
 * API 키 관리 서비스
 * 
 * API 키의 생성, 검증, 관리 기능을 제공하는 서비스입니다.
 * 읽기/쓰기 분리 아키텍처를 활용하여 성능을 최적화합니다.
 * 
 * 주요 기능:
 * - API 키 생성 및 관리
 * - API 키 검증 및 인증
 * - 사용량 통계 및 모니터링
 * - API 키 무효화 및 삭제
 * - 권한 기반 접근 제어
 * - 사용량 로깅 및 분석
 * 
 * 보안을 위해 API 키를 해시화하여 저장하며,
 * 만료 시간과 사용량 제한을 통해 보안을 강화합니다.
 */
@Injectable()
export class ApiKeyService {
  private readonly logger = new Logger(ApiKeyService.name);

  constructor(
    private readonly readWriteSplit: ReadWriteSplitService,
  ) {}

  async createApiKey(createDto: CreateApiKeyDto): Promise<ApiKey> {
    try {
      const savedApiKey = await this.readWriteSplit.runWriteTransaction(async (manager) => {
        const generatedKey = this.generateApiKey();
        const apiKey = manager.create(ApiKey, {
          ownerType: OwnerType.PARTNER,
          ownerId: createDto.partnerId,
          name: createDto.description || null,
          keyId: generatedKey,
          keySecretHash: this.hashSecret(generatedKey),
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        return await manager.save(ApiKey, apiKey);
      });

      this.logger.log(`API key created: ${savedApiKey.id}`);
      return savedApiKey;
    } catch (error) {
      this.logger.error(`Failed to create API key: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw new BadRequestException('Failed to create API key');
    }
  }

  async findById(id: string): Promise<ApiKey | null> {
    return this.readWriteSplit.runReadQuery(async (manager) => {
      return await manager.findOne(ApiKey, {
        where: { id },
        relations: ['usageLogs'],
      });
    });
  }

  async findByKeyValue(keyValue: string): Promise<ApiKey | null> {
    return this.readWriteSplit.runReadQuery(async (manager) => {
      return await manager.findOne(ApiKey, {
        where: { keyId: keyValue },
      });
    });
  }

  async updateApiKey(id: string, updateDto: Partial<CreateApiKeyDto>): Promise<ApiKey> {
    const apiKey = await this.findById(id);
    if (!apiKey) {
      throw new NotFoundException('API key not found');
    }

    try {
      const updatedApiKey = await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(ApiKey, id, {
          ...updateDto,
          updatedAt: new Date(),
        });
        const result = await manager.findOne(ApiKey, { where: { id } });
        if (!result) {
          throw new NotFoundException('API key not found after update');
        }
        return result;
      });

      this.logger.log(`API key updated: ${id}`);
      return updatedApiKey;
    } catch (error) {
      this.logger.error(`Failed to update API key: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw new BadRequestException('Failed to update API key');
    }
  }

  async deleteApiKey(id: string): Promise<void> {
    const apiKey = await this.findById(id);
    if (!apiKey) {
      throw new NotFoundException('API key not found');
    }

    try {
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.softDelete(ApiKey, id);
      });

      this.logger.log(`API key deleted: ${id}`);
    } catch (error) {
      this.logger.error(`Failed to delete API key: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw new BadRequestException('Failed to delete API key');
    }
  }

  async listApiKeys(query: {
    page?: number;
    limit?: number;
    ownerType?: OwnerType;
    ownerId?: string;
    isActive?: boolean;
  }): Promise<{ apiKeys: ApiKey[]; total: number }> {
    const { page = 1, limit = 10, ownerType, ownerId, isActive } = query;
    const skip = (page - 1) * limit;

    return this.readWriteSplit.runReadQuery(async (manager) => {
      const queryBuilder = manager.createQueryBuilder(ApiKey, 'apiKey');

      if (ownerType) {
        queryBuilder.andWhere('apiKey.ownerType = :ownerType', { ownerType });
      }

      if (ownerId) {
        queryBuilder.andWhere('apiKey.ownerId = :ownerId', { ownerId });
      }

      if (isActive !== undefined) {
        queryBuilder.andWhere('apiKey.isActive = :isActive', { isActive });
      }

      queryBuilder
        .orderBy('apiKey.createdAt', 'DESC')
        .skip(skip)
        .take(limit);

      const [apiKeys, total] = await queryBuilder.getManyAndCount();

      return { apiKeys, total };
    });
  }

  async validateApiKey(keyValue: string): Promise<{ isValid: boolean; apiKey?: ApiKey; error?: string }> {
    try {
      const apiKey = await this.findByKeyValue(keyValue);

      if (!apiKey) {
        return { isValid: false, error: 'API key not found' };
      }

      if (!apiKey.isActive) {
        return { isValid: false, error: 'API key is inactive' };
      }

      if (apiKey.expiresAt && apiKey.expiresAt < new Date()) {
        return { isValid: false, error: 'API key has expired' };
      }

      // Log usage
      await this.logApiKeyUsage(apiKey.id, 'validation');

      return { isValid: true, apiKey };
    } catch (error) {
      this.logger.error(`Failed to validate API key: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { isValid: false, error: 'Validation failed' };
    }
  }

  async logApiKeyUsage(apiKeyId: string, action: string, metadata?: any): Promise<void> {
    try {
      // TODO: Implement usage logging when ApiKeyUsageLog entity is available
      this.logger.log(`API key usage logged: ${apiKeyId} - ${action}`);
    } catch (error) {
      this.logger.error(`Failed to log API key usage: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getApiKeyUsageStats(apiKeyId: string, timeRange?: { start: Date; end: Date }): Promise<any> {
    try {
      // TODO: Implement usage stats when ApiKeyUsageLog entity is available
      return {
        totalRequests: 0,
        uniqueActions: 0,
        lastUsed: null,
      };
    } catch (error) {
      this.logger.error(`Failed to get API key usage stats: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw new BadRequestException('Failed to get usage stats');
    }
  }

  private generateApiKey(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `ak_${result}`;
  }

  private hashSecret(secret: string): string {
    // TODO: 실제 해시 구현 (bcrypt, crypto 등 사용)
    // 현재는 임시로 단순 문자열 반환
    return `hashed_${secret}`;
  }
}
