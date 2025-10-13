import { Test, TestingModule } from '@nestjs/testing';
import { GrpcServerService } from '../server/grpc-server.service';

describe('GrpcServerService', () => {
  let service: GrpcServerService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GrpcServerService],
    }).compile();

    service = module.get<GrpcServerService>(GrpcServerService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('start', () => {
    it('should start gRPC server', async () => {
      const config = {
        port: 50051,
        host: 'localhost',
        services: ['auth', 'camera', 'partner'],
      };

      jest.spyOn(service as any, 'createServer').mockResolvedValue({});
      jest.spyOn(service as any, 'bindServices').mockResolvedValue({});
      jest.spyOn(service as any, 'startServer').mockResolvedValue({});

      const result = await service.start(config);

      expect(result).toHaveProperty('port');
      expect(result).toHaveProperty('host');
      expect(result).toHaveProperty('status');
      expect(result.status).toBe('running');
    });

    it('should handle server start failure', async () => {
      const config = {
        port: 50051,
        host: 'localhost',
        services: ['auth', 'camera', 'partner'],
      };

      jest.spyOn(service as any, 'createServer').mockRejectedValue(new Error('Port already in use'));

      await expect(service.start(config)).rejects.toThrow('Port already in use');
    });
  });

  describe('stop', () => {
    it('should stop gRPC server', async () => {
      jest.spyOn(service as any, 'stopServer').mockResolvedValue({});

      const result = await service.stop();

      expect(result).toHaveProperty('status');
      expect(result.status).toBe('stopped');
    });

    it('should handle server stop failure', async () => {
      jest.spyOn(service as any, 'stopServer').mockRejectedValue(new Error('Server not running'));

      await expect(service.stop()).rejects.toThrow('Server not running');
    });
  });

  describe('getStatus', () => {
    it('should return server status', async () => {
      const mockStatus = {
        status: 'running',
        port: 50051,
        host: 'localhost',
        uptime: 3600,
        activeConnections: 5,
        totalRequests: 1000,
      };

      jest.spyOn(service as any, 'getServerStatus').mockResolvedValue(mockStatus);

      const result = await service.getStatus();

      expect(result).toEqual(mockStatus);
    });
  });

  describe('addService', () => {
    it('should add service to server', async () => {
      const serviceConfig = {
        name: 'test-service',
        protoPath: './proto/test.proto',
        packageName: 'test',
        serviceName: 'TestService',
        handlers: {},
      };

      jest.spyOn(service as any, 'registerService').mockResolvedValue({});

      const result = await service.addService(serviceConfig);

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('Service added successfully');
    });

    it('should handle invalid service configuration', async () => {
      const serviceConfig = {
        name: '',
        protoPath: './proto/test.proto',
        packageName: 'test',
        serviceName: 'TestService',
        handlers: {},
      };

      await expect(service.addService(serviceConfig)).rejects.toThrow();
    });
  });

  describe('removeService', () => {
    it('should remove service from server', async () => {
      const serviceName = 'test-service';

      jest.spyOn(service as any, 'unregisterService').mockResolvedValue({});

      const result = await service.removeService(serviceName);

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('Service removed successfully');
    });

    it('should handle non-existent service', async () => {
      const serviceName = 'non-existent-service';

      jest.spyOn(service as any, 'unregisterService').mockRejectedValue(new Error('Service not found'));

      await expect(service.removeService(serviceName)).rejects.toThrow('Service not found');
    });
  });

  describe('getServices', () => {
    it('should return list of registered services', async () => {
      const mockServices = [
        { name: 'auth-service', status: 'active', requests: 100 },
        { name: 'camera-service', status: 'active', requests: 200 },
        { name: 'partner-service', status: 'active', requests: 150 },
      ];

      jest.spyOn(service as any, 'getRegisteredServices').mockResolvedValue(mockServices);

      const result = await service.getServices();

      expect(result).toEqual(mockServices);
      expect(result.length).toBe(3);
    });
  });

  describe('getServiceMetrics', () => {
    it('should return service metrics', async () => {
      const serviceName = 'auth-service';
      const mockMetrics = {
        serviceName,
        totalRequests: 1000,
        successfulRequests: 950,
        failedRequests: 50,
        averageResponseTime: 150,
        peakRequestsPerSecond: 100,
        activeConnections: 5,
      };

      jest.spyOn(service as any, 'getServiceMetricsData').mockResolvedValue(mockMetrics);

      const result = await service.getServiceMetrics(serviceName);

      expect(result).toEqual(mockMetrics);
    });

    it('should return null for non-existent service', async () => {
      const serviceName = 'non-existent-service';

      jest.spyOn(service as any, 'getServiceMetricsData').mockResolvedValue(null);

      const result = await service.getServiceMetrics(serviceName);

      expect(result).toBeNull();
    });
  });

  describe('updateServiceConfig', () => {
    it('should update service configuration', async () => {
      const serviceName = 'auth-service';
      const config = {
        maxConnections: 100,
        timeout: 30000,
        retryAttempts: 3,
      };

      jest.spyOn(service as any, 'updateServiceConfigData').mockResolvedValue({
        serviceName,
        ...config,
        updatedAt: new Date(),
      });

      const result = await service.updateServiceConfig(serviceName, config);

      expect(result).toHaveProperty('serviceName');
      expect(result).toHaveProperty('maxConnections');
      expect(result).toHaveProperty('timeout');
      expect(result).toHaveProperty('retryAttempts');
    });

    it('should throw error for non-existent service', async () => {
      const serviceName = 'non-existent-service';
      const config = { maxConnections: 100 };

      jest.spyOn(service as any, 'updateServiceConfigData').mockRejectedValue(new Error('Service not found'));

      await expect(service.updateServiceConfig(serviceName, config)).rejects.toThrow('Service not found');
    });
  });

  describe('Error Handling', () => {
    it('should handle server startup errors gracefully', async () => {
      const config = {
        port: 50051,
        host: 'localhost',
        services: ['auth', 'camera', 'partner'],
      };

      jest.spyOn(service as any, 'createServer').mockRejectedValue(new Error('Port already in use'));

      await expect(service.start(config)).rejects.toThrow('Port already in use');
    });

    it('should handle service registration errors gracefully', async () => {
      const serviceConfig = {
        name: 'test-service',
        protoPath: './proto/test.proto',
        packageName: 'test',
        serviceName: 'TestService',
        handlers: {},
      };

      jest.spyOn(service as any, 'registerService').mockRejectedValue(new Error('Invalid proto file'));

      await expect(service.addService(serviceConfig)).rejects.toThrow('Invalid proto file');
    });

    it('should handle connection errors gracefully', async () => {
      jest.spyOn(service as any, 'getServerStatus').mockRejectedValue(new Error('Connection failed'));

      await expect(service.getStatus()).rejects.toThrow('Connection failed');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent service operations', async () => {
      const serviceConfig = {
        name: 'test-service',
        protoPath: './proto/test.proto',
        packageName: 'test',
        serviceName: 'TestService',
        handlers: {},
      };

      jest.spyOn(service as any, 'registerService').mockResolvedValue({});

      const operations = [
        service.addService({ ...serviceConfig, name: 'service1' }),
        service.addService({ ...serviceConfig, name: 'service2' }),
        service.addService({ ...serviceConfig, name: 'service3' }),
      ];

      const results = await Promise.all(operations);

      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toHaveProperty('message');
        expect(result.message).toBe('Service added successfully');
      });
    });

    it('should handle high request volume', async () => {
      const mockMetrics = {
        totalRequests: 10000,
        successfulRequests: 9500,
        failedRequests: 500,
        averageResponseTime: 100,
      };

      jest.spyOn(service as any, 'getServiceMetricsData').mockResolvedValue(mockMetrics);

      const start = Date.now();
      
      for (let i = 0; i < 100; i++) {
        await service.getServiceMetrics('test-service');
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});
