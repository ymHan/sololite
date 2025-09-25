import { Test, TestingModule } from '@nestjs/testing';
import { ApiKeyController } from '../controllers/api-key.controller';
import { ApiKeyService } from '@libs/shared/services/api-key.service';

describe('ApiKeyController', () => {
  let controller: ApiKeyController;
  let service: ApiKeyService;

  const mockApiKeyService = {
    createApiKey: jest.fn(),
    getApiKey: jest.fn(),
    listApiKeys: jest.fn(),
    updateApiKey: jest.fn(),
    revokeApiKey: jest.fn(),
    deleteApiKey: jest.fn(),
    validateApiKey: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ApiKeyController],
      providers: [
        {
          provide: ApiKeyService,
          useValue: mockApiKeyService,
        },
      ],
    }).compile();

    controller = module.get<ApiKeyController>(ApiKeyController);
    service = module.get<ApiKeyService>(ApiKeyService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createApiKey', () => {
    it('should create a new API key', async () => {
      const createApiKeyDto = {
        ownerType: 'PARTNER',
        ownerId: 'partner123',
        scopes: ['camera:read', 'camera:write'],
        name: 'Test API Key',
      };

      const expectedResponse = {
        apiKey: { id: 'key123', ...createApiKeyDto },
        keyValue: 'sk_live_test123.secret',
      };

      mockApiKeyService.createApiKey.mockResolvedValue(expectedResponse);

      const result = await controller.createApiKey(createApiKeyDto);

      expect(result).toEqual(expectedResponse);
      expect(mockApiKeyService.createApiKey).toHaveBeenCalledWith(
        createApiKeyDto.ownerType,
        createApiKeyDto.ownerId,
        createApiKeyDto.scopes,
        createApiKeyDto.name
      );
    });
  });

  describe('getApiKey', () => {
    it('should return API key by id', async () => {
      const keyId = 'key123';
      const expectedResponse = {
        id: keyId,
        ownerType: 'PARTNER',
        ownerId: 'partner123',
        name: 'Test API Key',
        scopes: ['camera:read'],
        isActive: true,
      };

      mockApiKeyService.getApiKey.mockResolvedValue(expectedResponse);

      const result = await controller.getApiKey(keyId);

      expect(result).toEqual(expectedResponse);
      expect(mockApiKeyService.getApiKey).toHaveBeenCalledWith(keyId);
    });
  });

  describe('listApiKeys', () => {
    it('should return paginated list of API keys', async () => {
      const listApiKeysDto = { ownerId: 'partner123', page: 1, limit: 10 };
      const expectedResponse = {
        apiKeys: [
          { id: 'key1', name: 'API Key 1', isActive: true },
          { id: 'key2', name: 'API Key 2', isActive: true },
        ],
        total: 2,
      };

      mockApiKeyService.listApiKeys.mockResolvedValue(expectedResponse);

      const result = await controller.listApiKeys(listApiKeysDto);

      expect(result).toEqual(expectedResponse);
      expect(mockApiKeyService.listApiKeys).toHaveBeenCalledWith(listApiKeysDto);
    });
  });

  describe('updateApiKey', () => {
    it('should update API key', async () => {
      const keyId = 'key123';
      const updateApiKeyDto = {
        name: 'Updated API Key',
        scopes: ['camera:read'],
      };

      const expectedResponse = {
        id: keyId,
        ...updateApiKeyDto,
        updatedAt: new Date(),
      };

      mockApiKeyService.updateApiKey.mockResolvedValue(expectedResponse);

      const result = await controller.updateApiKey(keyId, updateApiKeyDto);

      expect(result).toEqual(expectedResponse);
      expect(mockApiKeyService.updateApiKey).toHaveBeenCalledWith(keyId, updateApiKeyDto);
    });
  });

  describe('revokeApiKey', () => {
    it('should revoke API key', async () => {
      const keyId = 'key123';
      const expectedResponse = { message: 'API key revoked successfully' };

      mockApiKeyService.revokeApiKey.mockResolvedValue(expectedResponse);

      const result = await controller.revokeApiKey(keyId);

      expect(result).toEqual(expectedResponse);
      expect(mockApiKeyService.revokeApiKey).toHaveBeenCalledWith(keyId);
    });
  });

  describe('deleteApiKey', () => {
    it('should delete API key', async () => {
      const keyId = 'key123';
      const expectedResponse = { message: 'API key deleted successfully' };

      mockApiKeyService.deleteApiKey.mockResolvedValue(expectedResponse);

      const result = await controller.deleteApiKey(keyId);

      expect(result).toEqual(expectedResponse);
      expect(mockApiKeyService.deleteApiKey).toHaveBeenCalledWith(keyId);
    });
  });

  describe('validateApiKey', () => {
    it('should validate API key', async () => {
      const validateApiKeyDto = { apiKey: 'sk_live_test123.secret' };
      const expectedResponse = {
        isValid: true,
        apiKey: { id: 'key123', name: 'Test API Key' },
        scopes: ['camera:read'],
      };

      mockApiKeyService.validateApiKey.mockResolvedValue(expectedResponse);

      const result = await controller.validateApiKey(validateApiKeyDto);

      expect(result).toEqual(expectedResponse);
      expect(mockApiKeyService.validateApiKey).toHaveBeenCalledWith(validateApiKeyDto.apiKey);
    });
  });
});
