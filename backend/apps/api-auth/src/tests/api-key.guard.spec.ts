import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiKeyGuard, ApiKeyMetadata } from '../../../libs/shared/guards/api-key.guard';
import { ApiKeyService } from '../../../libs/shared/services/api-key.service';
import { OwnerType } from '../../../libs/entities/auth-service/api-key.entity';

describe('ApiKeyGuard', () => {
  let guard: ApiKeyGuard;
  let apiKeyService: ApiKeyService;
  let reflector: Reflector;

  const mockApiKeyService = {
    validateApiKey: jest.fn(),
  };

  const mockReflector = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApiKeyGuard,
        {
          provide: ApiKeyService,
          useValue: mockApiKeyService,
        },
        {
          provide: Reflector,
          useValue: mockReflector,
        },
      ],
    }).compile();

    guard = module.get<ApiKeyGuard>(ApiKeyGuard);
    apiKeyService = module.get<ApiKeyService>(ApiKeyService);
    reflector = module.get<Reflector>(Reflector);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('canActivate', () => {
    const mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          headers: {},
          connection: { remoteAddress: '192.168.1.1' },
        }),
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as ExecutionContext;

    it('should allow access when API key is not required and not provided', async () => {
      mockReflector.get.mockReturnValue({ required: false });

      const result = await guard.canActivate(mockExecutionContext);

      expect(result).toBe(true);
      expect(mockApiKeyService.validateApiKey).not.toHaveBeenCalled();
    });

    it('should allow access when API key is not required and no metadata', async () => {
      mockReflector.get.mockReturnValue(null);

      const result = await guard.canActivate(mockExecutionContext);

      expect(result).toBe(true);
      expect(mockApiKeyService.validateApiKey).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when API key is required but not provided', async () => {
      mockReflector.get.mockReturnValue({ required: true });
      const context = {
        ...mockExecutionContext,
        switchToHttp: () => ({
          getRequest: () => ({
            headers: {},
            connection: { remoteAddress: '192.168.1.1' },
          }),
        }),
      } as ExecutionContext;

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    });

    it('should validate API key when provided in x-api-key header', async () => {
      const apiKey = 'sk_live_test123456.valid_secret_here';
      const metadata: ApiKeyMetadata = { required: true, scopes: ['camera:read'] };
      
      mockReflector.get.mockReturnValue(metadata);
      mockApiKeyService.validateApiKey.mockResolvedValue({
        isValid: true,
        apiKey: { id: '123', ownerType: OwnerType.PARTNER },
        ownerType: OwnerType.PARTNER,
        ownerId: '456',
        scopes: ['camera:read', 'camera:write'],
      });

      const context = {
        ...mockExecutionContext,
        switchToHttp: () => ({
          getRequest: () => ({
            headers: { 'x-api-key': apiKey },
            connection: { remoteAddress: '192.168.1.1' },
          }),
        }),
      } as ExecutionContext;

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(mockApiKeyService.validateApiKey).toHaveBeenCalledWith(
        apiKey,
        ['camera:read'],
        '192.168.1.1'
      );
    });

    it('should validate API key when provided in Authorization header', async () => {
      const apiKey = 'sk_live_test123456.valid_secret_here';
      const metadata: ApiKeyMetadata = { required: true, scopes: ['camera:read'] };
      
      mockReflector.get.mockReturnValue(metadata);
      mockApiKeyService.validateApiKey.mockResolvedValue({
        isValid: true,
        apiKey: { id: '123', ownerType: OwnerType.PARTNER },
        ownerType: OwnerType.PARTNER,
        ownerId: '456',
        scopes: ['camera:read', 'camera:write'],
      });

      const context = {
        ...mockExecutionContext,
        switchToHttp: () => ({
          getRequest: () => ({
            headers: { 'authorization': `Bearer ${apiKey}` },
            connection: { remoteAddress: '192.168.1.1' },
          }),
        }),
      } as ExecutionContext;

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(mockApiKeyService.validateApiKey).toHaveBeenCalledWith(
        apiKey,
        ['camera:read'],
        '192.168.1.1'
      );
    });

    it('should throw UnauthorizedException when API key validation fails', async () => {
      const apiKey = 'sk_live_test123456.invalid_secret';
      const metadata: ApiKeyMetadata = { required: true, scopes: ['camera:read'] };
      
      mockReflector.get.mockReturnValue(metadata);
      mockApiKeyService.validateApiKey.mockResolvedValue({
        isValid: false,
        ownerType: OwnerType.USER,
        scopes: [],
        error: 'Invalid API key',
      });

      const context = {
        ...mockExecutionContext,
        switchToHttp: () => ({
          getRequest: () => ({
            headers: { 'x-api-key': apiKey },
            connection: { remoteAddress: '192.168.1.1' },
          }),
        }),
      } as ExecutionContext;

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw ForbiddenException when owner type is not allowed', async () => {
      const apiKey = 'sk_live_test123456.valid_secret_here';
      const metadata: ApiKeyMetadata = { 
        required: true, 
        scopes: ['camera:read'],
        ownerTypes: [OwnerType.PARTNER]
      };
      
      mockReflector.get.mockReturnValue(metadata);
      mockApiKeyService.validateApiKey.mockResolvedValue({
        isValid: true,
        apiKey: { id: '123', ownerType: OwnerType.USER },
        ownerType: OwnerType.USER,
        ownerId: '456',
        scopes: ['camera:read', 'camera:write'],
      });

      const context = {
        ...mockExecutionContext,
        switchToHttp: () => ({
          getRequest: () => ({
            headers: { 'x-api-key': apiKey },
            connection: { remoteAddress: '192.168.1.1' },
          }),
        }),
      } as ExecutionContext;

      await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
    });

    it('should inject validated information into request object', async () => {
      const apiKey = 'sk_live_test123456.valid_secret_here';
      const metadata: ApiKeyMetadata = { required: true, scopes: ['camera:read'] };
      const mockRequest = {
        headers: { 'x-api-key': apiKey },
        connection: { remoteAddress: '192.168.1.1' },
      };
      
      mockReflector.get.mockReturnValue(metadata);
      mockApiKeyService.validateApiKey.mockResolvedValue({
        isValid: true,
        apiKey: { id: '123', ownerType: OwnerType.PARTNER },
        partner: { id: '456', name: 'Test Partner' },
        ownerType: OwnerType.PARTNER,
        ownerId: '456',
        scopes: ['camera:read', 'camera:write'],
      });

      const context = {
        ...mockExecutionContext,
        switchToHttp: () => ({
          getRequest: () => mockRequest,
        }),
      } as ExecutionContext;

      await guard.canActivate(context);

      expect(mockRequest).toHaveProperty('apiKey');
      expect(mockRequest).toHaveProperty('partner');
      expect(mockRequest).toHaveProperty('ownerType', OwnerType.PARTNER);
      expect(mockRequest).toHaveProperty('ownerId', '456');
      expect(mockRequest).toHaveProperty('scopes', ['camera:read', 'camera:write']);
    });

    it('should handle IP extraction from x-forwarded-for header', async () => {
      const apiKey = 'sk_live_test123456.valid_secret_here';
      const metadata: ApiKeyMetadata = { required: true };
      
      mockReflector.get.mockReturnValue(metadata);
      mockApiKeyService.validateApiKey.mockResolvedValue({
        isValid: true,
        apiKey: { id: '123', ownerType: OwnerType.PARTNER },
        ownerType: OwnerType.PARTNER,
        ownerId: '456',
        scopes: ['camera:read'],
      });

      const context = {
        ...mockExecutionContext,
        switchToHttp: () => ({
          getRequest: () => ({
            headers: { 
              'x-api-key': apiKey,
              'x-forwarded-for': '203.0.113.195, 70.41.3.18, 150.172.238.178'
            },
            connection: { remoteAddress: '192.168.1.1' },
          }),
        }),
      } as ExecutionContext;

      await guard.canActivate(context);

      expect(mockApiKeyService.validateApiKey).toHaveBeenCalledWith(
        apiKey,
        [],
        '203.0.113.195'
      );
    });

    it('should handle IP extraction from x-real-ip header', async () => {
      const apiKey = 'sk_live_test123456.valid_secret_here';
      const metadata: ApiKeyMetadata = { required: true };
      
      mockReflector.get.mockReturnValue(metadata);
      mockApiKeyService.validateApiKey.mockResolvedValue({
        isValid: true,
        apiKey: { id: '123', ownerType: OwnerType.PARTNER },
        ownerType: OwnerType.PARTNER,
        ownerId: '456',
        scopes: ['camera:read'],
      });

      const context = {
        ...mockExecutionContext,
        switchToHttp: () => ({
          getRequest: () => ({
            headers: { 
              'x-api-key': apiKey,
              'x-real-ip': '203.0.113.195'
            },
            connection: { remoteAddress: '192.168.1.1' },
          }),
        }),
      } as ExecutionContext;

      await guard.canActivate(context);

      expect(mockApiKeyService.validateApiKey).toHaveBeenCalledWith(
        apiKey,
        [],
        '203.0.113.195'
      );
    });
  });
});
