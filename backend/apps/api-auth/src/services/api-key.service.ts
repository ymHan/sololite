import { Injectable, Logger, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiKey, ApiKeyUsageLog } from '@libs/entities/auth-service';
import { ReadWriteSplitService } from '@libs/saga';
import { WinstonLoggerService } from '@libs/shared';
import { CreateApiKeyDto, UpdateApiKeyDto, ApiKeyQueryDto } from '../dto/api-key.dto';
import { OwnerType } from '@libs/entities/auth-service';

@Injectable()
export class ApiKeyService {
  private readonly logger = new Logger(ApiKeyService.name);

  constructor(
    @InjectRepository(ApiKey)
    private readonly apiKeyRepository: Repository<ApiKey>,
    @InjectRepository(ApiKeyUsageLog)
    private readonly usageLogRepository: Repository<ApiKeyUsageLog>,
    private readonly readWriteSplit: ReadWriteSplitService,
    private readonly logger: WinstonLoggerService,
  ) {}

  async createApiKey(createDto: CreateApiKeyDto): Promise<ApiKey> {
    try {
      const apiKey = this.apiKeyRepository.create({
        ...createDto,
        keyValue: this.generateApiKey(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const savedApiKey = await this.readWriteSplit.runWriteTransaction(async (manager) => {
        return await manager.save(ApiKey, apiKey);
      });

      this.logger.log(`API key created: ${savedApiKey.id}`);
      return savedApiKey;
    } catch (error) {
      this.logger.error(`Failed to create API key: ${error.message}`);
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
        where: { keyValue },
        relations: ['usageLogs'],
      });
    });
  }

  async updateApiKey(id: string, updateDto: UpdateApiKeyDto): Promise<ApiKey> {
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
        return await manager.findOne(ApiKey, { where: { id } });
      });

      this.logger.log(`API key updated: ${id}`);
      return updatedApiKey;
    } catch (error) {
      this.logger.error(`Failed to update API key: ${error.message}`);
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
      this.logger.error(`Failed to delete API key: ${error.message}`);
      throw new BadRequestException('Failed to delete API key');
    }
  }

  async listApiKeys(query: ApiKeyQueryDto): Promise<{ apiKeys: ApiKey[]; total: number }> {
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
      this.logger.error(`Failed to validate API key: ${error.message}`);
      return { isValid: false, error: 'Validation failed' };
    }
  }

  async logApiKeyUsage(apiKeyId: string, action: string, metadata?: any): Promise<void> {
    try {
      const usageLog = this.usageLogRepository.create({
        apiKeyId,
        action,
        metadata,
        timestamp: new Date(),
      });

      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.save(ApiKeyUsageLog, usageLog);
      });
    } catch (error) {
      this.logger.error(`Failed to log API key usage: ${error.message}`);
    }
  }

  async getApiKeyUsageStats(apiKeyId: string, timeRange?: { start: Date; end: Date }): Promise<any> {
    return this.readWriteSplit.runReadQuery(async (manager) => {
      const queryBuilder = manager.createQueryBuilder(ApiKeyUsageLog, 'log')
        .where('log.apiKeyId = :apiKeyId', { apiKeyId });

      if (timeRange) {
        queryBuilder.andWhere('log.timestamp BETWEEN :start AND :end', timeRange);
      }

      const logs = await queryBuilder.getMany();

      return {
        totalRequests: logs.length,
        uniqueActions: [...new Set(logs.map(log => log.action))].length,
        lastUsed: logs.length > 0 ? logs[logs.length - 1].timestamp : null,
      };
    });
  }

  private generateApiKey(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `ak_${result}`;
  }
}
