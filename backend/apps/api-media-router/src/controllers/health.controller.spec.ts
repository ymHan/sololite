import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from '../controllers/health.controller';
import { MediaRouterService } from '../services/media-router.service';

describe('HealthController', () => {
  let controller: HealthController;
  let mediaRouterService: MediaRouterService;

  const mockMediaRouterService = {
    getSystemStatus: jest.fn(),
    getRouteStatus: jest.fn(),
    getStreamStatus: jest.fn(),
    testRoute: jest.fn(),
    testStream: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: MediaRouterService,
          useValue: mockMediaRouterService,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    mediaRouterService = module.get<MediaRouterService>(MediaRouterService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getHealth', () => {
    it('should return health status', async () => {
      const mockHealthStatus = {
        status: 'healthy',
        uptime: 3600,
        version: '1.0.0',
        timestamp: new Date(),
        services: {
          mediaRouter: 'healthy',
          streamProcessor: 'healthy',
          routeManager: 'healthy',
        },
      };

      mockMediaRouterService.getSystemStatus.mockResolvedValue(mockHealthStatus);

      const result = await controller.getHealth();

      expect(result).toEqual(mockHealthStatus);
      expect(mockMediaRouterService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle health check failure', async () => {
      mockMediaRouterService.getSystemStatus.mockRejectedValue(new Error('Health check failed'));

      const result = await controller.getHealth();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Health check failed');
    });
  });

  describe('getServicesHealth', () => {
    it('should return services health status', async () => {
      const mockServicesHealth = {
        services: [
          {
            name: 'media-router',
            status: 'healthy',
            uptime: 3600,
            lastChecked: new Date(),
            endpoints: ['/health', '/routes', '/streams'],
          },
          {
            name: 'stream-processor',
            status: 'healthy',
            uptime: 3600,
            lastChecked: new Date(),
            endpoints: ['/health', '/process'],
          },
        ],
        total: 2,
        healthy: 2,
        unhealthy: 0,
      };

      mockMediaRouterService.getSystemStatus.mockResolvedValue(mockServicesHealth);

      const result = await controller.getServicesHealth();

      expect(result).toEqual(mockServicesHealth);
      expect(mockMediaRouterService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle services health check failure', async () => {
      mockMediaRouterService.getSystemStatus.mockRejectedValue(new Error('Services health check failed'));

      const result = await controller.getServicesHealth();

      expect(result).toHaveProperty('services');
      expect(result).toHaveProperty('error');
      expect(result.services).toEqual([]);
      expect(result.error).toBe('Services health check failed');
    });
  });

  describe('getRouteHealth', () => {
    it('should return route health status', async () => {
      const routeId = 'route123';
      const mockRouteHealth = {
        id: routeId,
        status: 'healthy',
        uptime: 3600,
        lastChecked: new Date(),
        health: 'healthy',
        metrics: {
          responseTime: 150,
          errorRate: 0.01,
          throughput: 100,
        },
      };

      mockMediaRouterService.getRouteStatus.mockResolvedValue(mockRouteHealth);

      const result = await controller.getRouteHealth(routeId);

      expect(result).toEqual(mockRouteHealth);
      expect(mockMediaRouterService.getRouteStatus).toHaveBeenCalledWith(routeId);
    });

    it('should handle route health check failure', async () => {
      const routeId = 'route123';

      mockMediaRouterService.getRouteStatus.mockRejectedValue(new Error('Route health check failed'));

      const result = await controller.getRouteHealth(routeId);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.id).toBe(routeId);
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Route health check failed');
    });
  });

  describe('getStreamHealth', () => {
    it('should return stream health status', async () => {
      const streamId = 'stream123';
      const mockStreamHealth = {
        id: streamId,
        status: 'healthy',
        uptime: 3600,
        lastChecked: new Date(),
        health: 'healthy',
        metrics: {
          responseTime: 100,
          errorRate: 0.005,
          throughput: 200,
        },
      };

      mockMediaRouterService.getStreamStatus.mockResolvedValue(mockStreamHealth);

      const result = await controller.getStreamHealth(streamId);

      expect(result).toEqual(mockStreamHealth);
      expect(mockMediaRouterService.getStreamStatus).toHaveBeenCalledWith(streamId);
    });

    it('should handle stream health check failure', async () => {
      const streamId = 'stream123';

      mockMediaRouterService.getStreamStatus.mockRejectedValue(new Error('Stream health check failed'));

      const result = await controller.getStreamHealth(streamId);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.id).toBe(streamId);
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Stream health check failed');
    });
  });

  describe('testRoute', () => {
    it('should test route connection', async () => {
      const routeId = 'route123';
      const mockTestResult = {
        success: true,
        message: 'Route test successful',
        responseTime: 150,
        timestamp: new Date(),
      };

      mockMediaRouterService.testRoute.mockResolvedValue(mockTestResult);

      const result = await controller.testRoute(routeId);

      expect(result).toEqual(mockTestResult);
      expect(mockMediaRouterService.testRoute).toHaveBeenCalledWith(routeId);
    });

    it('should handle route test failure', async () => {
      const routeId = 'route123';

      mockMediaRouterService.testRoute.mockRejectedValue(new Error('Route test failed'));

      const result = await controller.testRoute(routeId);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Route test failed');
    });
  });

  describe('testStream', () => {
    it('should test stream connection', async () => {
      const streamId = 'stream123';
      const mockTestResult = {
        success: true,
        message: 'Stream test successful',
        responseTime: 100,
        timestamp: new Date(),
      };

      mockMediaRouterService.testStream.mockResolvedValue(mockTestResult);

      const result = await controller.testStream(streamId);

      expect(result).toEqual(mockTestResult);
      expect(mockMediaRouterService.testStream).toHaveBeenCalledWith(streamId);
    });

    it('should handle stream test failure', async () => {
      const streamId = 'stream123';

      mockMediaRouterService.testStream.mockRejectedValue(new Error('Stream test failed'));

      const result = await controller.testStream(streamId);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Stream test failed');
    });
  });

  describe('getSystemMetrics', () => {
    it('should return system metrics', async () => {
      const mockSystemMetrics = {
        cpu: { usage: 45, cores: 4, load: [1.2, 1.5, 1.8] },
        memory: { usage: 60, total: 8192, free: 3276 },
        disk: { usage: 30, total: 1000, free: 700 },
        network: { rx: 1024, tx: 2048 },
        uptime: 3600,
        requests: { total: 1000, successful: 950, failed: 50 },
        routes: { total: 10, active: 8, inactive: 2 },
        streams: { total: 20, active: 15, inactive: 5 },
      };

      mockMediaRouterService.getSystemStatus.mockResolvedValue(mockSystemMetrics);

      const result = await controller.getSystemMetrics();

      expect(result).toEqual(mockSystemMetrics);
      expect(mockMediaRouterService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle metrics retrieval failure', async () => {
      mockMediaRouterService.getSystemStatus.mockRejectedValue(new Error('Metrics retrieval failed'));

      const result = await controller.getSystemMetrics();

      expect(result).toHaveProperty('error');
      expect(result.error).toBe('Metrics retrieval failed');
    });
  });

  describe('getHealthHistory', () => {
    it('should return health history', async () => {
      const timeRange = {
        startTime: new Date(Date.now() - 86400000), // 1 day ago
        endTime: new Date(),
      };

      const mockHealthHistory = [
        { timestamp: new Date(), status: 'healthy', responseTime: 150 },
        { timestamp: new Date(), status: 'healthy', responseTime: 160 },
        { timestamp: new Date(), status: 'unhealthy', responseTime: 0 },
      ];

      mockMediaRouterService.getSystemStatus.mockResolvedValue(mockHealthHistory);

      const result = await controller.getHealthHistory(timeRange);

      expect(result).toEqual(mockHealthHistory);
      expect(mockMediaRouterService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle health history retrieval failure', async () => {
      const timeRange = {
        startTime: new Date(Date.now() - 86400000),
        endTime: new Date(),
      };

      mockMediaRouterService.getSystemStatus.mockRejectedValue(new Error('Health history retrieval failed'));

      const result = await controller.getHealthHistory(timeRange);

      expect(result).toHaveProperty('error');
      expect(result.error).toBe('Health history retrieval failed');
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      mockMediaRouterService.getSystemStatus.mockRejectedValue(new Error('Service error'));

      const result = await controller.getHealth();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Service error');
    });

    it('should handle validation errors gracefully', async () => {
      const routeId = '';

      await expect(controller.getRouteHealth(routeId)).rejects.toThrow();
    });

    it('should handle timeout errors gracefully', async () => {
      mockMediaRouterService.getSystemStatus.mockRejectedValue(new Error('Request timeout'));

      const result = await controller.getHealth();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Request timeout');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent health checks', async () => {
      const mockHealthStatus = {
        status: 'healthy',
        uptime: 3600,
        version: '1.0.0',
        timestamp: new Date(),
      };

      mockMediaRouterService.getSystemStatus.mockResolvedValue(mockHealthStatus);

      const operations = [
        controller.getHealth(),
        controller.getServicesHealth(),
        controller.getSystemMetrics(),
      ];

      const results = await Promise.all(operations);

      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toBeDefined();
      });
    });

    it('should handle high volume health checks', async () => {
      const mockHealthStatus = {
        status: 'healthy',
        uptime: 3600,
        version: '1.0.0',
        timestamp: new Date(),
      };

      mockMediaRouterService.getSystemStatus.mockResolvedValue(mockHealthStatus);

      const start = Date.now();
      
      for (let i = 0; i < 100; i++) {
        await controller.getHealth();
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
