import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GatewayService } from '../services/gateway.service';
import { ServiceRegistryService } from '../services/service-registry.service';
import { ConfigService } from '@nestjs/config';

describe('GatewayService - Database Tests', () => {
  let service: GatewayService;
  let serviceRegistryService: ServiceRegistryService;
  let configService: ConfigService;

  const mockServiceRegistryService = {
    getService: jest.fn(),
    getAllServices: jest.fn(),
    updateServiceStatus: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      if (key === 'GATEWAY_TIMEOUT') return 5000;
      if (key === 'GATEWAY_RETRY_ATTEMPTS') return 3;
      return null;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GatewayService,
        {
          provide: ServiceRegistryService,
          useValue: mockServiceRegistryService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<GatewayService>(GatewayService);
    serviceRegistryService = module.get<ServiceRegistryService>(ServiceRegistryService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('proxyRequest', () => {
    it('should proxy request to service', async () => {
      const serviceName = 'api-auth';
      const endpoint = 'login';
      const body = { username: 'test', password: 'password' };
      const headers = { 'Content-Type': 'application/json' };
      const serviceInfo = {
        id: '1',
        name: serviceName,
        url: 'http://localhost:3001',
        port: 3001,
        status: 'healthy',
      };

      mockServiceRegistryService.getService.mockResolvedValue(serviceInfo);

      // Mock fetch globally
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true, token: 'mock-token' }),
        status: 200,
        statusText: 'OK',
      });

      const result = await service.proxyRequest(serviceName, endpoint, 'POST', body);
      expect(result).toEqual({ success: true, token: 'mock-token' });
      expect(mockServiceRegistryService.getService).toHaveBeenCalledWith(serviceName);
      expect(global.fetch).toHaveBeenCalledWith(
        `${serviceInfo.url}/${endpoint}`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify(body),
        })
      );
    });

    it('should handle service not found', async () => {
      mockServiceRegistryService.getService.mockResolvedValue(null);

      await expect(service.proxyRequest('nonexistent-service', 'test', 'GET', {})).rejects.toThrow('Service not found');
    });

    it('should handle service unhealthy', async () => {
      const serviceInfo = {
        id: '1',
        name: 'api-auth',
        url: 'http://localhost:3001',
        port: 3001,
        status: 'unhealthy',
      };
      mockServiceRegistryService.getService.mockResolvedValue(serviceInfo);

      await expect(service.proxyRequest('api-auth', 'test', 'GET', {})).rejects.toThrow('Service is unhealthy');
    });

    it('should handle fetch errors', async () => {
      const serviceInfo = {
        id: '1',
        name: 'api-auth',
        url: 'http://localhost:3001',
        port: 3001,
        status: 'healthy',
      };
      mockServiceRegistryService.getService.mockResolvedValue(serviceInfo);

      global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));

      await expect(service.proxyRequest('api-auth', 'test', 'GET', {})).rejects.toThrow('Network error');
    });

    it('should handle non-200 responses', async () => {
      const serviceInfo = {
        id: '1',
        name: 'api-auth',
        url: 'http://localhost:3001',
        port: 3001,
        status: 'healthy',
      };
      mockServiceRegistryService.getService.mockResolvedValue(serviceInfo);

      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: () => Promise.resolve({ error: 'Internal error' }),
      });

      await expect(service.proxyRequest('api-auth', 'test', 'GET', {})).rejects.toThrow('Service returned 500: Internal Server Error');
    });
  });

  describe('getAllServicesStatus', () => {
    it('should return all services status', async () => {
      const services = [
        { id: '1', name: 'api-gateway', url: 'http://localhost:3000', port: 3000, status: 'healthy' },
        { id: '2', name: 'api-auth', url: 'http://localhost:3001', port: 3001, status: 'healthy' },
        { id: '3', name: 'api-camera', url: 'http://localhost:3002', port: 3002, status: 'unhealthy' },
      ];
      mockServiceRegistryService.getAllServices.mockResolvedValue(services);

      const result = await service.getAllServicesStatus();
      expect(result).toEqual(services);
      expect(mockServiceRegistryService.getAllServices).toHaveBeenCalled();
    });

    it('should handle empty services list', async () => {
      mockServiceRegistryService.getAllServices.mockResolvedValue([]);

      const result = await service.getAllServicesStatus();
      expect(result).toEqual([]);
    });

    it('should handle service registry errors', async () => {
      mockServiceRegistryService.getAllServices.mockRejectedValue(new Error('Registry error'));

      await expect(service.getAllServicesStatus()).rejects.toThrow('Registry error');
    });
  });

  describe('Error Handling', () => {
    it('should handle timeout errors', async () => {
      const serviceInfo = {
        id: '1',
        name: 'api-auth',
        url: 'http://localhost:3001',
        port: 3001,
        status: 'healthy',
      };
      mockServiceRegistryService.getService.mockResolvedValue(serviceInfo);

      global.fetch = jest.fn().mockImplementation(() => 
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), 100)
        )
      );

      await expect(service.proxyRequest('api-auth', 'test', {}, {})).rejects.toThrow('Timeout');
    });

    it('should handle JSON parsing errors', async () => {
      const serviceInfo = {
        id: '1',
        name: 'api-auth',
        url: 'http://localhost:3001',
        port: 3001,
        status: 'healthy',
      };
      mockServiceRegistryService.getService.mockResolvedValue(serviceInfo);

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.reject(new Error('Invalid JSON')),
        status: 200,
        statusText: 'OK',
      });

      await expect(service.proxyRequest('api-auth', 'test', {}, {})).rejects.toThrow('Invalid JSON');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent requests', async () => {
      const serviceInfo = {
        id: '1',
        name: 'api-auth',
        url: 'http://localhost:3001',
        port: 3001,
        status: 'healthy',
      };
      mockServiceRegistryService.getService.mockResolvedValue(serviceInfo);

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true }),
        status: 200,
        statusText: 'OK',
      });

      const requests = Array.from({ length: 10 }, (_, i) => 
        service.proxyRequest('api-auth', `test${i}`, {}, {})
      );

      const results = await Promise.all(requests);
      expect(results).toHaveLength(10);
      results.forEach(result => {
        expect(result).toEqual({ success: true });
      });
    });

    it('should handle large payloads efficiently', async () => {
      const serviceInfo = {
        id: '1',
        name: 'api-auth',
        url: 'http://localhost:3001',
        port: 3001,
        status: 'healthy',
      };
      mockServiceRegistryService.getService.mockResolvedValue(serviceInfo);

      const largePayload = { data: 'x'.repeat(10000) };
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true }),
        status: 200,
        statusText: 'OK',
      });

      const start = Date.now();
      await service.proxyRequest('api-auth', 'test', largePayload, {});
      const duration = Date.now() - start;

      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});