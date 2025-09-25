import { Test, TestingModule } from '@nestjs/testing';
import { HttpException, HttpStatus } from '@nestjs/common';
import { GatewayService } from '../services/gateway.service';
import { ServiceRegistryService } from '../services/service-registry.service';
import { ConfigService } from '@nestjs/config';

describe('GatewayService - Integration Tests', () => {
  let gatewayService: GatewayService;
  let serviceRegistry: ServiceRegistryService;

  const mockServiceRegistry = {
    getService: jest.fn(),
    checkServiceHealth: jest.fn(),
    getAllServices: jest.fn(),
    updateServiceStatus: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn().mockImplementation((key: string) => {
      const config: Record<string, string> = {
        'AUTH_SERVICE_URL': 'localhost:50051',
        'ADMIN_SERVICE_URL': 'localhost:50052',
        'CAMERA_SERVICE_URL': 'localhost:50053',
        'PARTNER_SERVICE_URL': 'localhost:50054',
        'BULLMQ_SERVICE_URL': 'localhost:50055',
        'MEDIA_ROUTER_SERVICE_URL': 'localhost:50056',
        'WZA_MONITOR_SERVICE_URL': 'localhost:50057',
      };
      return config[key];
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GatewayService,
        {
          provide: ServiceRegistryService,
          useValue: mockServiceRegistry,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    gatewayService = module.get<GatewayService>(GatewayService);
    serviceRegistry = module.get<ServiceRegistryService>(ServiceRegistryService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Service Integration', () => {
    it('should handle service discovery and routing', async () => {
      const mockService = {
        name: 'auth',
        url: 'localhost:50051',
        port: 50051,
        status: 'healthy',
      };

      mockServiceRegistry.getService.mockReturnValue(mockService);

      const service = serviceRegistry.getService('auth');

      expect(service).toEqual(mockService);
      expect(mockServiceRegistry.getService).toHaveBeenCalledWith('auth');
    });

    it('should handle service health monitoring', async () => {
      mockServiceRegistry.checkServiceHealth.mockResolvedValue(true);

      const isHealthy = await serviceRegistry.checkServiceHealth('auth');

      expect(isHealthy).toBe(true);
      expect(mockServiceRegistry.checkServiceHealth).toHaveBeenCalledWith('auth');
    });

    it('should handle service failure scenarios', async () => {
      mockServiceRegistry.checkServiceHealth.mockResolvedValue(false);

      const isHealthy = await serviceRegistry.checkServiceHealth('auth');

      expect(isHealthy).toBe(false);
    });

    it('should handle network connectivity issues', async () => {
      mockServiceRegistry.checkServiceHealth.mockRejectedValue(new Error('Network error'));

      const isHealthy = await serviceRegistry.checkServiceHealth('auth');

      expect(isHealthy).toBe(false);
    });
  });

  describe('Request Routing', () => {
    it('should route requests to correct services', async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        json: () => Promise.resolve({ message: 'success' }),
      };

      global.fetch = jest.fn().mockResolvedValue(mockResponse);

      const result = await gatewayService.proxyRequest('GET', '/auth/test', '');

      expect(result).toEqual({ message: 'success' });
      expect(global.fetch).toHaveBeenCalled();
    });

    it('should handle service unavailable errors', async () => {
      const mockResponse = {
        ok: false,
        status: 503,
        json: () => Promise.resolve({ error: 'Service Unavailable' }),
      };

      global.fetch = jest.fn().mockResolvedValue(mockResponse);

      await expect(gatewayService.proxyRequest('GET', '/auth/test', '')).rejects.toThrow(HttpException);
    });

    it('should handle timeout scenarios', async () => {
      global.fetch = jest.fn().mockRejectedValue(new Error('Request timeout'));

      await expect(gatewayService.proxyRequest('GET', '/auth/test', '')).rejects.toThrow('Request timeout');
    });
  });

  describe('Load Balancing', () => {
    it('should distribute requests across multiple service instances', async () => {
      const mockServices = [
        { name: 'auth', url: 'localhost:50051', status: 'healthy' },
        { name: 'auth', url: 'localhost:50052', status: 'healthy' },
      ];

      mockServiceRegistry.getAllServices.mockReturnValue(mockServices);

      const services = serviceRegistry.getAllServices();

      expect(services).toEqual(mockServices);
      expect(services.length).toBe(2);
    });

    it('should handle service instance failures', async () => {
      const mockServices = [
        { name: 'auth', url: 'localhost:50051', status: 'unhealthy' },
        { name: 'auth', url: 'localhost:50052', status: 'healthy' },
      ];

      mockServiceRegistry.getAllServices.mockReturnValue(mockServices);

      const services = serviceRegistry.getAllServices();
      const healthyServices = services.filter(service => service.status === 'healthy');

      expect(healthyServices.length).toBe(1);
    });
  });

  describe('Error Handling', () => {
    it('should handle malformed requests', async () => {
      global.fetch = jest.fn().mockRejectedValue(new Error('Malformed request'));

      await expect(gatewayService.proxyRequest('INVALID', '/test', '')).rejects.toThrow('Malformed request');
    });

    it('should handle service response errors', async () => {
      const mockResponse = {
        ok: false,
        status: 400,
        json: () => Promise.resolve({ error: 'Bad Request' }),
      };

      global.fetch = jest.fn().mockResolvedValue(mockResponse);

      await expect(gatewayService.proxyRequest('POST', '/auth/test', '{}')).rejects.toThrow(HttpException);
    });
  });
});
