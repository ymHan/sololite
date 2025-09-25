import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiKeyService } from '../services/api-key.service';
import { ApiKey } from '@libs/entities/auth-service/api-key.entity';
import { CreateApiKeyDto } from '../dto/api-key.dto';

describe('ApiKeyService - Database Tests', () => {
  let service: ApiKeyService;
  let apiKeyRepository: Repository<ApiKey>;

  const mockApiKeyRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApiKeyService,
        {
          provide: getRepositoryToken(ApiKey),
          useValue: mockApiKeyRepository,
        },
      ],
    }).compile();

    service = module.get<ApiKeyService>(ApiKeyService);
    apiKeyRepository = module.get<Repository<ApiKey>>(getRepositoryToken(ApiKey));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createApiKey', () => {
    it('should create and save an API key', async () => {
      const createApiKeyDto: CreateApiKeyDto = {
        partnerId: 'partner123',
        description: 'Test Key',
      };
      const newApiKey = {
        id: '1',
        ...createApiKeyDto,
        key: 'generated-key',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockApiKeyRepository.create.mockReturnValue(newApiKey);
      mockApiKeyRepository.save.mockResolvedValue(newApiKey);

      const result = await service.createApiKey(createApiKeyDto);
      expect(result).toEqual(newApiKey);
      expect(mockApiKeyRepository.create).toHaveBeenCalledWith(createApiKeyDto);
      expect(mockApiKeyRepository.save).toHaveBeenCalledWith(newApiKey);
    });
  });

  describe('validateApiKey', () => {
    it('should validate API key', async () => {
      const apiKey = 'valid-api-key';
      const apiKeyEntity = { id: '1', key: apiKey, isActive: true, partnerId: 'partner123' };
      mockApiKeyRepository.findOne.mockResolvedValue(apiKeyEntity);

      const result = await service.validateApiKey(apiKey);
      expect(result).toEqual({ isValid: true, partnerId: 'partner123' });
      expect(mockApiKeyRepository.findOne).toHaveBeenCalledWith({ where: { key: apiKey } });
    });

    it('should return invalid for nonexistent API key', async () => {
      mockApiKeyRepository.findOne.mockResolvedValue(null);

      const result = await service.validateApiKey('invalid-api-key');
      expect(result).toEqual({ isValid: false, partnerId: null });
    });

    it('should return invalid for inactive API key', async () => {
      const apiKeyEntity = { id: '1', key: 'valid-api-key', isActive: false, partnerId: 'partner123' };
      mockApiKeyRepository.findOne.mockResolvedValue(apiKeyEntity);

      const result = await service.validateApiKey('valid-api-key');
      expect(result).toEqual({ isValid: false, partnerId: null });
    });
  });

  describe('getApiKey', () => {
    it('should return an API key if found', async () => {
      const apiKey = { id: '1', key: 'generated-key', partnerId: 'partner123' };
      mockApiKeyRepository.findOne.mockResolvedValue(apiKey);

      const result = await service.getApiKey('1');
      expect(result).toEqual(apiKey);
      expect(mockApiKeyRepository.findOne).toHaveBeenCalledWith({ where: { id: '1' } });
    });

    it('should return null if API key not found', async () => {
      mockApiKeyRepository.findOne.mockResolvedValue(null);

      const result = await service.getApiKey('2');
      expect(result).toBeNull();
    });
  });

  describe('listApiKeys', () => {
    it('should return a list of API keys', async () => {
      const apiKeys = [{ id: '1', key: 'generated-key', partnerId: 'partner123' }];
      mockApiKeyRepository.find.mockResolvedValue(apiKeys);

      const result = await service.listApiKeys();
      expect(result).toEqual(apiKeys);
      expect(mockApiKeyRepository.find).toHaveBeenCalled();
    });
  });

  describe('revokeApiKey', () => {
    it('should revoke an API key', async () => {
      mockApiKeyRepository.softDelete.mockResolvedValue({ affected: 1 });

      await service.revokeApiKey('1');
      expect(mockApiKeyRepository.softDelete).toHaveBeenCalledWith('1');
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      mockApiKeyRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.getApiKey('test-key')).rejects.toThrow('Database error');
    });

    it('should handle API key creation errors gracefully', async () => {
      mockApiKeyRepository.create.mockRejectedValue(new Error('API key creation failed'));

      await expect(service.createApiKey({ partnerId: 'test', description: 'Test' })).rejects.toThrow('API key creation failed');
    });

    it('should handle API key validation errors gracefully', async () => {
      mockApiKeyRepository.findOne.mockRejectedValue(new Error('API key validation failed'));

      await expect(service.validateApiKey('test-key')).rejects.toThrow('API key validation failed');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent API key operations', async () => {
      const apiKey = { id: '1', key: 'generated-key', partnerId: 'partner123' };
      mockApiKeyRepository.findOne.mockResolvedValue(apiKey);

      const operations = [
        service.getApiKey('1'),
        service.getApiKey('1'),
        service.getApiKey('1'),
      ];

      const results = await Promise.all(operations);
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toEqual(apiKey);
      });
    });

    it('should handle large API key lists efficiently', async () => {
      const largeApiKeyList = Array.from({ length: 1000 }, (_, i) => ({
        id: `${i}`,
        key: `api-key-${i}`,
        partnerId: `partner${i}`,
      }));
      mockApiKeyRepository.find.mockResolvedValue(largeApiKeyList);

      const start = Date.now();
      const result = await service.listApiKeys();
      const duration = Date.now() - start;

      expect(result).toHaveLength(1000);
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});