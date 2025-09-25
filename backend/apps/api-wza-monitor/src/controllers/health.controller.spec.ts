import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from '../controllers/health.controller';
import { WzaMonitorService } from '../services/wza-monitor.service';

describe('HealthController', () => {
  let controller: HealthController;
  let wzaMonitorService: WzaMonitorService;

  const mockWzaMonitorService = {
    getSystemStatus: jest.fn(),
    getServiceStatus: jest.fn(),
    getAuditLogs: jest.fn(),
    testService: jest.fn(),
    getSystemMetrics: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: WzaMonitorService,
          useValue: mockWzaMonitorService,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    wzaMonitorService = module.get<WzaMonitorService>(WzaMonitorService);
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
          monitorManager: 'healthy',
          auditLogger: 'healthy',
          alertManager: 'healthy',
        },
      };

      mockWzaMonitorService.getSystemStatus.mockResolvedValue(mockHealthStatus);

      const result = await controller.getHealth();

      expect(result).toEqual(mockHealthStatus);
      expect(mockWzaMonitorService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle health check failure', async () => {
      mockWzaMonitorService.getSystemStatus.mockRejectedValue(new Error('Health check failed'));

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
            name: 'monitor-manager',
            status: 'healthy',
            uptime: 3600,
            lastChecked: new Date(),
            endpoints: ['/health', '/monitors', '/alerts'],
          },
          {
            name: 'audit-logger',
            status: 'healthy',
            uptime: 3600,
            lastChecked: new Date(),
            endpoints: ['/health', '/logs'],
          },
        ],
        total: 2,
        healthy: 2,
        unhealthy: 0,
      };

      mockWzaMonitorService.getSystemStatus.mockResolvedValue(mockServicesHealth);

      const result = await controller.getServicesHealth();

      expect(result).toEqual(mockServicesHealth);
      expect(mockWzaMonitorService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle services health check failure', async () => {
      mockWzaMonitorService.getSystemStatus.mockRejectedValue(new Error('Services health check failed'));

      const result = await controller.getServicesHealth();

      expect(result).toHaveProperty('services');
      expect(result).toHaveProperty('error');
      expect(result.services).toEqual([]);
      expect(result.error).toBe('Services health check failed');
    });
  });

  describe('getServiceHealth', () => {
    it('should return service health status', async () => {
      const serviceName = 'api-gateway';
      const mockServiceHealth = {
        name: serviceName,
        status: 'healthy',
        uptime: 3600,
        lastChecked: new Date(),
        health: 'healthy',
        metrics: {
          responseTime: 150,
          errorRate: 0.01,
          throughput: 100,
          cpuUsage: 45,
          memoryUsage: 60,
        },
      };

      mockWzaMonitorService.getServiceStatus.mockResolvedValue(mockServiceHealth);

      const result = await controller.getServiceHealth(serviceName);

      expect(result).toEqual(mockServiceHealth);
      expect(mockWzaMonitorService.getServiceStatus).toHaveBeenCalledWith(serviceName);
    });

    it('should handle service health check failure', async () => {
      const serviceName = 'api-gateway';

      mockWzaMonitorService.getServiceStatus.mockRejectedValue(new Error('Service health check failed'));

      const result = await controller.getServiceHealth(serviceName);

      expect(result).toHaveProperty('name');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.name).toBe(serviceName);
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Service health check failed');
    });
  });

  describe('testService', () => {
    it('should test service connection', async () => {
      const serviceName = 'api-gateway';
      const mockTestResult = {
        success: true,
        message: 'Service test successful',
        responseTime: 150,
        timestamp: new Date(),
        metrics: {
          connectivity: true,
          responseTime: 150,
          status: 'healthy',
        },
      };

      mockWzaMonitorService.testService.mockResolvedValue(mockTestResult);

      const result = await controller.testService(serviceName);

      expect(result).toEqual(mockTestResult);
      expect(mockWzaMonitorService.testService).toHaveBeenCalledWith(serviceName);
    });

    it('should handle service test failure', async () => {
      const serviceName = 'api-gateway';

      mockWzaMonitorService.testService.mockRejectedValue(new Error('Service test failed'));

      const result = await controller.testService(serviceName);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Service test failed');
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
        services: { total: 10, healthy: 8, unhealthy: 2 },
        alerts: { total: 5, active: 2, resolved: 3 },
        logs: { total: 10000, today: 1000, thisMonth: 30000 },
      };

      mockWzaMonitorService.getSystemMetrics.mockResolvedValue(mockSystemMetrics);

      const result = await controller.getSystemMetrics();

      expect(result).toEqual(mockSystemMetrics);
      expect(mockWzaMonitorService.getSystemMetrics).toHaveBeenCalled();
    });

    it('should handle metrics retrieval failure', async () => {
      mockWzaMonitorService.getSystemMetrics.mockRejectedValue(new Error('Metrics retrieval failed'));

      const result = await controller.getSystemMetrics();

      expect(result).toHaveProperty('error');
      expect(result.error).toBe('Metrics retrieval failed');
    });
  });

  describe('getAuditLogs', () => {
    it('should return audit logs', async () => {
      const mockAuditLogs = [
        { id: 'log1', message: 'User logged in', timestamp: new Date() },
        { id: 'log2', message: 'Service started', timestamp: new Date() },
        { id: 'log3', message: 'Error occurred', timestamp: new Date() },
      ];

      mockWzaMonitorService.getAuditLogs.mockResolvedValue(mockAuditLogs);

      const result = await controller.getAuditLogs({});

      expect(result).toEqual(mockAuditLogs);
      expect(mockWzaMonitorService.getAuditLogs).toHaveBeenCalledWith({});
    });

    it('should handle audit logs retrieval failure', async () => {
      mockWzaMonitorService.getAuditLogs.mockRejectedValue(new Error('Audit logs retrieval failed'));

      const result = await controller.getAuditLogs({});

      expect(result).toHaveProperty('error');
      expect(result.error).toBe('Audit logs retrieval failed');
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

      mockWzaMonitorService.getSystemStatus.mockResolvedValue(mockHealthHistory);

      const result = await controller.getHealthHistory(timeRange);

      expect(result).toEqual(mockHealthHistory);
      expect(mockWzaMonitorService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle health history retrieval failure', async () => {
      const timeRange = {
        startTime: new Date(Date.now() - 86400000),
        endTime: new Date(),
      };

      mockWzaMonitorService.getSystemStatus.mockRejectedValue(new Error('Health history retrieval failed'));

      const result = await controller.getHealthHistory(timeRange);

      expect(result).toHaveProperty('error');
      expect(result.error).toBe('Health history retrieval failed');
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      mockWzaMonitorService.getSystemStatus.mockRejectedValue(new Error('Service error'));

      const result = await controller.getHealth();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Service error');
    });

    it('should handle validation errors gracefully', async () => {
      const serviceName = '';

      await expect(controller.getServiceHealth(serviceName)).rejects.toThrow();
    });

    it('should handle timeout errors gracefully', async () => {
      mockWzaMonitorService.getSystemStatus.mockRejectedValue(new Error('Request timeout'));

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

      mockWzaMonitorService.getSystemStatus.mockResolvedValue(mockHealthStatus);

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

      mockWzaMonitorService.getSystemStatus.mockResolvedValue(mockHealthStatus);

      const start = Date.now();
      
      for (let i = 0; i < 100; i++) {
        await controller.getHealth();
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
