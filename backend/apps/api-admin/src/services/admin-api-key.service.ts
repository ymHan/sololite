import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import * as crypto from 'crypto';
import { AdminApiKey } from '@libs/entities/admin-service';
import {
  CreateAdminApiKeyDto,
  UpdateAdminApiKeyDto,
  ListAdminApiKeysDto,
  RegenerateApiKeyDto,
} from '../dto/admin-api-key.dto';

@Injectable()
export class AdminApiKeyService {
  private readonly logger = new Logger(AdminApiKeyService.name);

  constructor(
    @InjectRepository(AdminApiKey)
    private readonly adminApiKeyRepository: Repository<AdminApiKey>,
  ) {}

  async create(createAdminApiKeyDto: CreateAdminApiKeyDto): Promise<AdminApiKey> {
    this.logger.debug(`Creating API key for admin: ${createAdminApiKeyDto.adminId}`);

    // API 키 생성
    const apiKey = this.generateApiKey();
    const apiKeyHash = this.hashApiKey(apiKey);

    const adminApiKey = this.adminApiKeyRepository.create({
      adminId: createAdminApiKeyDto.adminId,
      name: createAdminApiKeyDto.name,
      apiKeyHash,
      expiresAt: createAdminApiKeyDto.expiresAt ? new Date(createAdminApiKeyDto.expiresAt) : null,
    });

    const savedApiKey = await this.adminApiKeyRepository.save(adminApiKey);

    // API 키를 평문으로 반환 (저장 시에만 해시)
    savedApiKey.apiKeyHash = apiKey;

    this.logger.log(`Created API key: ${savedApiKey.id}`);
    return savedApiKey;
  }

  async findOne(id: string): Promise<AdminApiKey> {
    this.logger.debug(`Finding API key: ${id}`);

    const apiKey = await this.adminApiKeyRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['admin'],
    });

    if (!apiKey) {
      throw new NotFoundException(`API key with ID ${id} not found`);
    }

    // 해시된 키는 노출하지 않음
    apiKey.apiKeyHash = '***';

    return apiKey;
  }

  async findAll(listAdminApiKeysDto: ListAdminApiKeysDto): Promise<AdminApiKey[]> {
    this.logger.debug(`Finding API keys for admin: ${listAdminApiKeysDto.adminId}`);

    const options: FindManyOptions<AdminApiKey> = {
      where: {
        adminId: listAdminApiKeysDto.adminId,
        deletedAt: null,
        ...(listAdminApiKeysDto.isActive !== undefined && { isActive: listAdminApiKeysDto.isActive }),
      },
      relations: ['admin'],
      skip: (listAdminApiKeysDto.page - 1) * listAdminApiKeysDto.pageSize,
      take: listAdminApiKeysDto.pageSize,
      order: { createdAt: 'DESC' },
    };

    const apiKeys = await this.adminApiKeyRepository.find(options);

    // 해시된 키는 노출하지 않음
    apiKeys.forEach(apiKey => {
      apiKey.apiKeyHash = '***';
    });

    return apiKeys;
  }

  async update(id: string, updateAdminApiKeyDto: UpdateAdminApiKeyDto): Promise<AdminApiKey> {
    this.logger.debug(`Updating API key: ${id}`);

    const apiKey = await this.findOne(id);

    Object.assign(apiKey, updateAdminApiKeyDto);
    
    if (updateAdminApiKeyDto.expiresAt) {
      apiKey.expiresAt = new Date(updateAdminApiKeyDto.expiresAt);
    }

    const updatedApiKey = await this.adminApiKeyRepository.save(apiKey);

    // 해시된 키는 노출하지 않음
    updatedApiKey.apiKeyHash = '***';

    this.logger.log(`Updated API key: ${id}`);
    return updatedApiKey;
  }

  async remove(id: string): Promise<void> {
    this.logger.debug(`Soft deleting API key: ${id}`);

    const apiKey = await this.findOne(id);
    apiKey.deletedAt = new Date();
    await this.adminApiKeyRepository.save(apiKey);

    this.logger.log(`Soft deleted API key: ${id}`);
  }

  async regenerateApiKey(regenerateApiKeyDto: RegenerateApiKeyDto): Promise<AdminApiKey> {
    this.logger.debug(`Regenerating API key for admin: ${regenerateApiKeyDto.adminId}`);

    // 기존 API 키 비활성화
    await this.adminApiKeyRepository.update(
      {
        adminId: regenerateApiKeyDto.adminId,
        name: regenerateApiKeyDto.name,
        deletedAt: null,
      },
      { isActive: false, deletedAt: new Date() },
    );

    // 새 API 키 생성
    const createDto: CreateAdminApiKeyDto = {
      adminId: regenerateApiKeyDto.adminId,
      name: regenerateApiKeyDto.name,
    };

    return this.create(createDto);
  }

  async validateApiKey(apiKey: string): Promise<AdminApiKey | null> {
    this.logger.debug(`Validating API key`);

    const apiKeyHash = this.hashApiKey(apiKey);

    const adminApiKey = await this.adminApiKeyRepository.findOne({
      where: {
        apiKeyHash,
        isActive: true,
        deletedAt: null,
        ...(this.isExpired() ? {} : { expiresAt: null }),
      },
      relations: ['admin'],
    });

    if (!adminApiKey) {
      return null;
    }

    // 만료 확인
    if (adminApiKey.expiresAt && adminApiKey.expiresAt < new Date()) {
      return null;
    }

    return adminApiKey;
  }

  async deactivateApiKey(id: string): Promise<AdminApiKey> {
    this.logger.debug(`Deactivating API key: ${id}`);

    const apiKey = await this.findOne(id);
    apiKey.isActive = false;
    const updatedApiKey = await this.adminApiKeyRepository.save(apiKey);

    this.logger.log(`Deactivated API key: ${id}`);
    return updatedApiKey;
  }

  private generateApiKey(): string {
    return `sk_${crypto.randomBytes(32).toString('hex')}`;
  }

  private hashApiKey(apiKey: string): string {
    return crypto.createHash('sha256').update(apiKey).digest('hex');
  }

  private isExpired(): boolean {
    // 만료 확인 로직 (현재는 항상 false)
    return false;
  }
}
