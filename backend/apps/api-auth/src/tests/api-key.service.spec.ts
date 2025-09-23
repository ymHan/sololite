import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiKeyService } from '../../../libs/shared/services/api-key.service';
import { ApiKey, OwnerType } from '../../../libs/entities/auth-service/api-key.entity';
import { Partner } from '../../../libs/entities/partner-service/partner.entity';

describe('ApiKeyService', () => {
  let service: ApiKeyService;
  let apiKeyRepository: Repository<ApiKey>;
  let partnerRepository: Repository<Partner>;

  const mockApiKeyRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  };

  const mockPartnerRepository = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApiKeyService,
        {
          provide: getRepositoryToken(ApiKey),
          useValue: mockApiKeyRepository,
        },
        {
          provide: getRepositoryToken(Partner),
          useValue: mockPartnerRepository,
        },
      ],
    }).compile();

    service = module.get<ApiKeyService>(ApiKeyService);
    apiKeyRepository = module.get<Repository<ApiKey>>(getRepositoryToken(ApiKey));
    partnerRepository = module.get<Repository<Partner>>(getRepositoryToken(Partner));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validateApiKey', () => {
    const mockApiKey = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      ownerType: OwnerType.PARTNER,
      ownerId: '456e7890-e89b-12d3-a456-426614174000',
      keyId: 'sk_live_test123456',
      keySecretHash: 'hashed_secret',
      name: 'Test API Key',
      scopes: ['camera:read', 'camera:write'],
      isActive: true,
      expiresAt: null,
      lastUsedAt: null,
      lastUsedIp: null,
      usageCount: 0,
      rateLimitPerHour: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      isExpired: jest.fn().mockReturnValue(false),
      isActiveAndNotExpired: jest.fn().mockReturnValue(true),
      hasScope: jest.fn().mockReturnValue(true),
      incrementUsage: jest.fn(),
    } as any;

    it('should validate a valid API key', async () => {
      const apiKeyValue = 'sk_live_test123456.valid_secret_here';
      mockApiKeyRepository.findOne.mockResolvedValue(mockApiKey);

      // Mock crypto functions
      jest.spyOn(require('crypto'), 'createHash').mockReturnValue({
        update: jest.fn().mockReturnThis(),
        digest: jest.fn().mockReturnValue('hashed_secret'),
      });

      const result = await service.validateApiKey(apiKeyValue, ['camera:read']);

      expect(result.isValid).toBe(true);
      expect(result.apiKey).toEqual(mockApiKey);
      expect(result.ownerType).toBe(OwnerType.PARTNER);
      expect(result.scopes).toEqual(['camera:read', 'camera:write']);
    });

    it('should reject invalid API key format', async () => {
      const invalidApiKey = 'invalid_format';

      const result = await service.validateApiKey(invalidApiKey);

      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Invalid API key format');
    });

    it('should reject non-existent API key', async () => {
      const apiKeyValue = 'sk_live_nonexistent.valid_secret_here';
      mockApiKeyRepository.findOne.mockResolvedValue(null);

      const result = await service.validateApiKey(apiKeyValue);

      expect(result.isValid).toBe(false);
      expect(result.error).toBe('API key not found');
    });

    it('should reject inactive API key', async () => {
      const apiKeyValue = 'sk_live_test123456.valid_secret_here';
      const inactiveApiKey = { ...mockApiKey, isActive: false };
      inactiveApiKey.isActiveAndNotExpired = jest.fn().mockReturnValue(false);
      mockApiKeyRepository.findOne.mockResolvedValue(inactiveApiKey);

      // Mock crypto functions
      jest.spyOn(require('crypto'), 'createHash').mockReturnValue({
        update: jest.fn().mockReturnThis(),
        digest: jest.fn().mockReturnValue('hashed_secret'),
      });

      const result = await service.validateApiKey(apiKeyValue);

      expect(result.isValid).toBe(false);
      expect(result.error).toBe('API key is inactive');
    });

    it('should reject expired API key', async () => {
      const apiKeyValue = 'sk_live_test123456.valid_secret_here';
      const expiredApiKey = { ...mockApiKey, expiresAt: new Date('2020-01-01') };
      expiredApiKey.isExpired = jest.fn().mockReturnValue(true);
      expiredApiKey.isActiveAndNotExpired = jest.fn().mockReturnValue(false);
      mockApiKeyRepository.findOne.mockResolvedValue(expiredApiKey);

      // Mock crypto functions
      jest.spyOn(require('crypto'), 'createHash').mockReturnValue({
        update: jest.fn().mockReturnThis(),
        digest: jest.fn().mockReturnValue('hashed_secret'),
      });

      const result = await service.validateApiKey(apiKeyValue);

      expect(result.isValid).toBe(false);
      expect(result.error).toBe('API key expired');
    });

    it('should reject API key with insufficient scopes', async () => {
      const apiKeyValue = 'sk_live_test123456.valid_secret_here';
      const limitedApiKey = { ...mockApiKey };
      limitedApiKey.hasScope = jest.fn().mockReturnValue(false);
      mockApiKeyRepository.findOne.mockResolvedValue(limitedApiKey);

      // Mock crypto functions
      jest.spyOn(require('crypto'), 'createHash').mockReturnValue({
        update: jest.fn().mockReturnThis(),
        digest: jest.fn().mockReturnValue('hashed_secret'),
      });

      const result = await service.validateApiKey(apiKeyValue, ['admin:write']);

      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Insufficient permissions');
    });
  });

  describe('validatePartnerApiKey', () => {
    const mockPartner = {
      id: '456e7890-e89b-12d3-a456-426614174000',
      name: 'Test Partner',
      apiKey: '64charapikey123456789012345678901234567890123456789012345678901234',
      isActive: true,
      apiKeyExpiresAt: null,
    } as any;

    it('should validate a valid partner API key', async () => {
      const partnerApiKey = '64charapikey123456789012345678901234567890123456789012345678901234';
      mockPartnerRepository.findOne.mockResolvedValue(mockPartner);

      const result = await service.validatePartnerApiKey(partnerApiKey);

      expect(result).toEqual(mockPartner);
    });

    it('should return null for non-existent partner API key', async () => {
      const nonExistentApiKey = 'nonexistentapikey123456789012345678901234567890123456789012345678901234';
      mockPartnerRepository.findOne.mockResolvedValue(null);

      const result = await service.validatePartnerApiKey(nonExistentApiKey);

      expect(result).toBeNull();
    });

    it('should return null for inactive partner', async () => {
      const partnerApiKey = '64charapikey123456789012345678901234567890123456789012345678901234';
      const inactivePartner = { ...mockPartner, isActive: false };
      mockPartnerRepository.findOne.mockResolvedValue(inactivePartner);

      const result = await service.validatePartnerApiKey(partnerApiKey);

      expect(result).toBeNull();
    });

    it('should return null for expired partner API key', async () => {
      const partnerApiKey = '64charapikey123456789012345678901234567890123456789012345678901234';
      const expiredPartner = { 
        ...mockPartner, 
        apiKeyExpiresAt: new Date('2020-01-01') 
      };
      mockPartnerRepository.findOne.mockResolvedValue(expiredPartner);

      const result = await service.validatePartnerApiKey(partnerApiKey);

      expect(result).toBeNull();
    });
  });

  describe('createApiKey', () => {
    it('should create a new API key', async () => {
      const mockCreatedApiKey = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        ownerType: OwnerType.PARTNER,
        ownerId: '456e7890-e89b-12d3-a456-426614174000',
        keyId: 'sk_live_generated123',
        keySecretHash: 'hashed_secret',
        name: 'New API Key',
        scopes: ['camera:read'],
        isActive: true,
        expiresAt: null,
        usageCount: 0,
        rateLimitPerHour: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      } as any;

      mockApiKeyRepository.create.mockReturnValue(mockCreatedApiKey);
      mockApiKeyRepository.save.mockResolvedValue(mockCreatedApiKey);

      // Mock crypto functions
      jest.spyOn(require('crypto'), 'randomBytes').mockReturnValue({
        toString: jest.fn().mockReturnValue('random_string'),
      });
      jest.spyOn(require('crypto'), 'createHash').mockReturnValue({
        update: jest.fn().mockReturnThis(),
        digest: jest.fn().mockReturnValue('hashed_secret'),
      });

      const result = await service.createApiKey(
        OwnerType.PARTNER,
        '456e7890-e89b-12d3-a456-426614174000',
        ['camera:read'],
        'New API Key'
      );

      expect(result.apiKey).toEqual(mockCreatedApiKey);
      expect(result.keyValue).toMatch(/^sk_live_.*\..*$/);
      expect(mockApiKeyRepository.create).toHaveBeenCalled();
      expect(mockApiKeyRepository.save).toHaveBeenCalled();
    });
  });

  describe('revokeApiKey', () => {
    it('should revoke an API key', async () => {
      const keyId = 'sk_live_test123456';
      mockApiKeyRepository.update.mockResolvedValue({ affected: 1 });

      await service.revokeApiKey(keyId);

      expect(mockApiKeyRepository.update).toHaveBeenCalledWith(
        { keyId },
        { isActive: false, updatedAt: expect.any(Date) }
      );
    });
  });

  describe('deleteApiKey', () => {
    it('should delete an API key', async () => {
      const keyId = 'sk_live_test123456';
      mockApiKeyRepository.softDelete.mockResolvedValue({ affected: 1 });

      await service.deleteApiKey(keyId);

      expect(mockApiKeyRepository.softDelete).toHaveBeenCalledWith({ keyId });
    });
  });
});
