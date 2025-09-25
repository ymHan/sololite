import { Test, TestingModule } from '@nestjs/testing';
import { HttpException, HttpStatus } from '@nestjs/common';
import { ServiceRegistryService } from '../services/service-registry.service';
import { GatewayService } from '../services/gateway.service';
import { AuthProxyController } from '../controllers/auth-proxy.controller';

describe('AuthProxyController', () => {
  let controller: AuthProxyController;
  let serviceRegistry: ServiceRegistryService;
  let gatewayService: GatewayService;

  const mockServiceRegistry = {
    getService: jest.fn(),
    checkServiceHealth: jest.fn(),
  };

  const mockGatewayService = {
    proxyRequest: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthProxyController],
      providers: [
        {
          provide: ServiceRegistryService,
          useValue: mockServiceRegistry,
        },
        {
          provide: GatewayService,
          useValue: mockGatewayService,
        },
      ],
    }).compile();

    controller = module.get<AuthProxyController>(AuthProxyController);
    serviceRegistry = module.get<ServiceRegistryService>(ServiceRegistryService);
    gatewayService = module.get<GatewayService>(GatewayService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should successfully proxy login request', async () => {
      const loginData = { email: 'test@example.com', password: 'password123' };
      const expectedResponse = { token: 'jwt_token', user: { id: 1, email: 'test@example.com' } };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.login(loginData, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('auth', '/auth/login', 'POST', loginData);
    });

    it('should handle service unavailable error', async () => {
      const loginData = { email: 'test@example.com', password: 'password123' };

      mockGatewayService.proxyRequest.mockRejectedValue(
        new HttpException('Auth Service not available', HttpStatus.SERVICE_UNAVAILABLE)
      );

      await expect(controller.login(loginData, {})).rejects.toThrow(HttpException);
    });
  });

  describe('register', () => {
    it('should successfully proxy register request', async () => {
      const registerData = { email: 'new@example.com', password: 'password123', name: 'New User' };
      const expectedResponse = { message: 'User registered successfully', userId: 2 };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.register(registerData, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('auth', '/auth/register', 'POST', registerData);
    });
  });

  describe('refreshToken', () => {
    it('should successfully refresh token', async () => {
      const refreshData = { refreshToken: 'refresh_token_here' };
      const expectedResponse = { token: 'new_jwt_token', refreshToken: 'new_refresh_token' };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.refreshToken(refreshData, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('auth', '/auth/refresh', 'POST', refreshData);
    });
  });

  describe('logout', () => {
    it('should successfully logout', async () => {
      const logoutData = { token: 'jwt_token_here' };
      const expectedResponse = { message: 'Logged out successfully' };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.logout(logoutData, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('auth', '/auth/logout', 'POST', logoutData);
    });
  });
});
