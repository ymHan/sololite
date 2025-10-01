import { Test, TestingModule } from '@nestjs/testing';
import { ApiKeyController } from './api-key.controller';
import { ApiKeyService } from '@libs/shared';
import { OwnerType } from '@libs/entities/auth-service';

describe('ApiKeyController', () => {
  let controller: ApiKeyController;
  let service: ApiKeyService;

  const mockApiKeyService = {
    createApiKey: jest.fn(),
    getApiKeyById: jest.fn(),
    getApiKeys: jest.fn(),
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

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('createApiKey', () => {
    it('API 키를 생성해야 함', async () => {
      const createApiKeyDto = {
        ownerType: OwnerType.PARTNER,
        ownerId: 'partner123',
        scopes: ['camera:read', 'camera:write'],
        name: 'Test API Key',
      };

      const mockApiKey = {
        id: 'key123',
        ownerType: OwnerType.PARTNER,
        ownerId: 'partner123',
        name: 'Test API Key',
        scopes: ['camera:read', 'camera:write'],
      };

      const mockKeyValue = 'sk_live_test123.secret';

      mockApiKeyService.createApiKey.mockResolvedValue({
        apiKey: mockApiKey,
        keyValue: mockKeyValue,
      });

      const result = await controller.createApiKey(createApiKeyDto);

      expect(result.success).toBe(true);
      expect(result.data.apiKey).toMatchObject({
        id: mockApiKey.id,
        name: mockApiKey.name,
        ownerType: mockApiKey.ownerType,
      });
      expect(result.data.keyValue).toBe(mockKeyValue);
      expect(mockApiKeyService.createApiKey).toHaveBeenCalledWith(
        createApiKeyDto.ownerType,
        createApiKeyDto.ownerId,
        createApiKeyDto.scopes,
        createApiKeyDto.name,
        undefined,
      );
    });

    it('기본 스코프로 API 키를 생성할 수 있어야 함', async () => {
      const createApiKeyDto = {
        ownerType: OwnerType.USER,
        ownerId: 'user123',
        name: 'My API Key',
      };

      mockApiKeyService.createApiKey.mockResolvedValue({
        apiKey: { id: 'key456' },
        keyValue: 'sk_test_456',
      });

      await controller.createApiKey(createApiKeyDto);

      expect(mockApiKeyService.createApiKey).toHaveBeenCalledWith(
        createApiKeyDto.ownerType,
        createApiKeyDto.ownerId,
        ['*'],
        createApiKeyDto.name,
        undefined,
      );
    });
  });

  describe('getApiKey', () => {
    it('ID로 API 키를 조회해야 함', async () => {
      const keyId = 'key123';
      const mockApiKey = {
        id: keyId,
        ownerType: OwnerType.PARTNER,
        ownerId: 'partner123',
        name: 'Test API Key',
        scopes: ['camera:read'],
        isActive: true,
      };

      mockApiKeyService.getApiKeyById.mockResolvedValue(mockApiKey);

      const result = await controller.getApiKey(keyId);

      expect(result.success).toBe(true);
      if (result.data) {
        expect(result.data.apiKey).toMatchObject({
          id: mockApiKey.id,
          name: mockApiKey.name,
        });
      }
      expect(mockApiKeyService.getApiKeyById).toHaveBeenCalledWith(keyId);
    });
  });

  describe('getApiKeys', () => {
    it('API 키 목록을 조회해야 함', async () => {
      const query = { 
        ownerId: 'partner123',
        page: 1,
        limit: 10,
      };

      const mockApiKeys = [
        { id: 'key1', name: 'API Key 1', isActive: true },
        { id: 'key2', name: 'API Key 2', isActive: true },
      ];

      mockApiKeyService.getApiKeys.mockResolvedValue({
        apiKeys: mockApiKeys,
        total: 2,
      });

      const result = await controller.getApiKeys(query);

      expect(result.success).toBe(true);
      if (result.data) {
        expect(result.data.apiKeys).toHaveLength(2);
        expect(result.data.pagination.total).toBe(2);
      }
      expect(mockApiKeyService.getApiKeys).toHaveBeenCalled();
    });

    it('필터링된 API 키 목록을 조회해야 함', async () => {
      const query = {
        ownerType: OwnerType.USER,
        ownerId: 'user123',
        isActive: true,
        page: 1,
        limit: 20,
      };

      mockApiKeyService.getApiKeys.mockResolvedValue({
        apiKeys: [],
        total: 0,
      });

      await controller.getApiKeys(query);

      expect(mockApiKeyService.getApiKeys).toHaveBeenCalled();
    });
  });

  describe('updateApiKey', () => {
    it('API 키를 업데이트해야 함', async () => {
      const keyId = 'key123';
      const updateDto = {
        name: 'Updated API Key',
        scopes: ['camera:read'],
        isActive: true,
      };

      const mockUpdatedKey = {
        id: keyId,
        name: updateDto.name,
        scopes: updateDto.scopes,
        isActive: updateDto.isActive,
        updatedAt: new Date(),
      };

      mockApiKeyService.updateApiKey.mockResolvedValue(mockUpdatedKey);

      const result = await controller.updateApiKey(keyId, updateDto);

      expect(result.success).toBe(true);
      if (result.data) {
        expect(result.data.apiKey).toMatchObject({
          name: updateDto.name,
        });
      }
      expect(mockApiKeyService.updateApiKey).toHaveBeenCalledWith(keyId, updateDto);
    });

    it('API 키를 비활성화할 수 있어야 함', async () => {
      const keyId = 'key123';
      const updateDto = {
        isActive: false,
      };

      mockApiKeyService.updateApiKey.mockResolvedValue({
        id: keyId,
        isActive: false,
      });

      await controller.updateApiKey(keyId, updateDto);

      expect(mockApiKeyService.updateApiKey).toHaveBeenCalledWith(keyId, updateDto);
    });
  });

  describe('revokeApiKey', () => {
    it('API 키를 폐기해야 함', async () => {
      const keyId = 'key123';

      mockApiKeyService.revokeApiKey.mockResolvedValue(undefined);

      const result = await controller.revokeApiKey(keyId);

      expect(result.success).toBe(true);
      expect(mockApiKeyService.revokeApiKey).toHaveBeenCalledWith(keyId);
    });
  });

  describe('deleteApiKey', () => {
    it('API 키를 삭제해야 함', async () => {
      const keyId = 'key123';

      mockApiKeyService.deleteApiKey.mockResolvedValue(undefined);

      await controller.deleteApiKey(keyId);

      expect(mockApiKeyService.deleteApiKey).toHaveBeenCalledWith(keyId);
    });
  });

  describe('validateApiKey', () => {
    it('API 키를 검증해야 함', async () => {
      const apiKey = 'sk_test_123';
      const mockValidation = {
        isValid: true,
        ownerType: OwnerType.PARTNER,
        ownerId: 'partner123',
        scopes: ['camera:read'],
      };

      mockApiKeyService.validateApiKey.mockResolvedValue(mockValidation);

      const result = await controller.validateApiKey({ apiKey });

      expect(result.success).toBe(true);
      expect(result.data.isValid).toBe(true);
      expect(mockApiKeyService.validateApiKey).toHaveBeenCalledWith(apiKey, []);
    });

    it('유효하지 않은 API 키를 거부해야 함', async () => {
      const apiKey = 'invalid_key';

      mockApiKeyService.validateApiKey.mockResolvedValue({
        isValid: false,
        error: 'Invalid API key',
      });

      const result = await controller.validateApiKey({ apiKey });

      expect(result.success).toBe(true);
      expect(result.data.isValid).toBe(false);
      expect(result.data.error).toBe('Invalid API key');
    });
  });
});
