import { Test, TestingModule } from '@nestjs/testing';
import { HealthCheckService } from '../client/health-check.service';

describe('HealthCheckService', () => {
  let service: HealthCheckService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [HealthCheckService],
    }).compile();

    service = module.get<HealthCheckService>(HealthCheckService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('checkServiceHealth', () => {
    it('should check service health successfully', async () => {
      const serviceName = 'auth-service';
      const serviceUrl = 'localhost:50051';

      const mockHealthResponse = {
        status: 'healthy',
        uptime: 3600,
        version: '1.0.0',
        timestamp: new Date(),
      };

      jest.spyOn(service as any, 'makeHealthCheckCall').mockResolvedValue(mockHealthResponse);

      const result = await service.checkServiceHealth(serviceName, serviceUrl);

      expect(result).toEqual(mockHealthResponse);
    });

    it('should handle service health check failure', async () => {
      const serviceName = 'auth-service';
      const serviceUrl = 'localhost:50051';

      jest.spyOn(service as any, 'makeHealthCheckCall').mockRejectedValue(new Error('Service unavailable'));

      const result = await service.checkServiceHealth(serviceName, serviceUrl);

      expect(result).toEqual({
        status: 'unhealthy',
        error: 'Service unavailable',
        timestamp: expect.any(Date),
      });
    });

    it('should handle timeout errors', async () => {
      const serviceName = 'auth-service';
      const serviceUrl = 'localhost:50051';

      jest.spyOn(service as any, 'makeHealthCheckCall').mockRejectedValue(new Error('Request timeout'));

      const result = await service.checkServiceHealth(serviceName, serviceUrl);

      expect(result).toEqual({
        status: 'unhealthy',
        error: 'Request timeout',
        timestamp: expect.any(Date),
      });
    });
  });

  describe('checkAllServicesHealth', () => {
    it('should check health of all services', async () => {
      const services = [
        { name: 'auth-service', url: 'localhost:50051' },
        { name: 'camera-service', url: 'localhost:50052' },
        { name: 'partner-service', url: 'localhost:50053' },
      ];

      const mockHealthResponses = [
        { status: 'healthy', uptime: 3600 },
        { status: 'healthy', uptime: 7200 },
        { status: 'unhealthy', error: 'Connection failed' },
      ];

      jest.spyOn(service as any, 'makeHealthCheckCall').mockImplementation((serviceName, serviceUrl) => {
        const index = services.findIndex(s => s.name === serviceName);
        return Promise.resolve(mockHealthResponses[index]);
      });

      const result = await service.checkAllServicesHealth(services);

      expect(result).toHaveLength(3);
      expect(result[0].status).toBe('healthy');
      expect(result[1].status).toBe('healthy');
      expect(result[2].status).toBe('unhealthy');
    });

    it('should handle empty services list', async () => {
      const services = [];

      const result = await service.checkAllServicesHealth(services);

      expect(result).toEqual([]);
    });
  });

  describe('getServiceMetrics', () => {
    it('should get service metrics', async () => {
      const serviceName = 'auth-service';
      const serviceUrl = 'localhost:50051';

      const mockMetrics = {
        cpu: { usage: 45, cores: 4 },
        memory: { usage: 60, total: 8192, free: 3276 },
        disk: { usage: 30, total: 1000, free: 700 },
        network: { rx: 1024, tx: 2048 },
        uptime: 3600,
        requests: { total: 1000, successful: 950, failed: 50 },
      };

      jest.spyOn(service as any, 'makeMetricsCall').mockResolvedValue(mockMetrics);

      const result = await service.getServiceMetrics(serviceName, serviceUrl);

      expect(result).toEqual(mockMetrics);
    });

    it('should handle metrics call failure', async () => {
      const serviceName = 'auth-service';
      const serviceUrl = 'localhost:50051';

      jest.spyOn(service as any, 'makeMetricsCall').mockRejectedValue(new Error('Metrics unavailable'));

      const result = await service.getServiceMetrics(serviceName, serviceUrl);

      expect(result).toEqual({
        error: 'Metrics unavailable',
        timestamp: expect.any(Date),
      });
    });
  });

  describe('getServiceLogs', () => {
    it('should get service logs', async () => {
      const serviceName = 'auth-service';
      const serviceUrl = 'localhost:50051';
      const logOptions = {
        level: 'error',
        limit: 100,
        startTime: new Date(Date.now() - 3600000),
        endTime: new Date(),
      };

      const mockLogs = [
        { level: 'error', message: 'Database connection failed', timestamp: new Date() },
        { level: 'warning', message: 'High memory usage', timestamp: new Date() },
        { level: 'info', message: 'Service started', timestamp: new Date() },
      ];

      jest.spyOn(service as any, 'makeLogsCall').mockResolvedValue(mockLogs);

      const result = await service.getServiceLogs(serviceName, serviceUrl, logOptions);

      expect(result).toEqual(mockLogs);
      expect(result.length).toBe(3);
    });

    it('should handle logs call failure', async () => {
      const serviceName = 'auth-service';
      const serviceUrl = 'localhost:50051';
      const logOptions = { level: 'error', limit: 100 };

      jest.spyOn(service as any, 'makeLogsCall').mockRejectedValue(new Error('Logs unavailable'));

      const result = await service.getServiceLogs(serviceName, serviceUrl, logOptions);

      expect(result).toEqual({
        error: 'Logs unavailable',
        timestamp: expect.any(Date),
      });
    });
  });

  describe('startHealthMonitoring', () => {
    it('should start health monitoring', async () => {
      const services = [
        { name: 'auth-service', url: 'localhost:50051' },
        { name: 'camera-service', url: 'localhost:50052' },
      ];
      const interval = 30000; // 30 seconds

      jest.spyOn(service as any, 'startMonitoringInterval').mockResolvedValue({});

      const result = await service.startHealthMonitoring(services, interval);

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('Health monitoring started');
    });

    it('should handle monitoring start failure', async () => {
      const services = [
        { name: 'auth-service', url: 'localhost:50051' },
      ];
      const interval = 30000;

      jest.spyOn(service as any, 'startMonitoringInterval').mockRejectedValue(new Error('Monitoring failed'));

      await expect(service.startHealthMonitoring(services, interval)).rejects.toThrow('Monitoring failed');
    });
  });

  describe('stopHealthMonitoring', () => {
    it('should stop health monitoring', async () => {
      jest.spyOn(service as any, 'stopMonitoringInterval').mockResolvedValue({});

      const result = await service.stopHealthMonitoring();

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('Health monitoring stopped');
    });

    it('should handle monitoring stop failure', async () => {
      jest.spyOn(service as any, 'stopMonitoringInterval').mockRejectedValue(new Error('Stop failed'));

      await expect(service.stopHealthMonitoring()).rejects.toThrow('Stop failed');
    });
  });

  describe('getHealthHistory', () => {
    it('should get health history for service', async () => {
      const serviceName = 'auth-service';
      const timeRange = {
        startTime: new Date(Date.now() - 86400000), // 1 day ago
        endTime: new Date(),
      };

      const mockHistory = [
        { timestamp: new Date(), status: 'healthy', responseTime: 150 },
        { timestamp: new Date(), status: 'healthy', responseTime: 160 },
        { timestamp: new Date(), status: 'unhealthy', responseTime: 0 },
      ];

      jest.spyOn(service as any, 'getHealthHistoryData').mockResolvedValue(mockHistory);

      const result = await service.getHealthHistory(serviceName, timeRange);

      expect(result).toEqual(mockHistory);
      expect(result.length).toBe(3);
    });

    it('should handle empty history', async () => {
      const serviceName = 'auth-service';
      const timeRange = {
        startTime: new Date(Date.now() - 86400000),
        endTime: new Date(),
      };

      jest.spyOn(service as any, 'getHealthHistoryData').mockResolvedValue([]);

      const result = await service.getHealthHistory(serviceName, timeRange);

      expect(result).toEqual([]);
    });
  });

  describe('getHealthSummary', () => {
    it('should get health summary', async () => {
      const mockSummary = {
        totalServices: 5,
        healthyServices: 4,
        unhealthyServices: 1,
        averageResponseTime: 150,
        uptime: 3600,
        lastChecked: new Date(),
      };

      jest.spyOn(service as any, 'calculateHealthSummary').mockResolvedValue(mockSummary);

      const result = await service.getHealthSummary();

      expect(result).toEqual(mockSummary);
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors gracefully', async () => {
      const serviceName = 'auth-service';
      const serviceUrl = 'localhost:50051';

      jest.spyOn(service as any, 'makeHealthCheckCall').mockRejectedValue(new Error('Network error'));

      const result = await service.checkServiceHealth(serviceName, serviceUrl);

      expect(result).toEqual({
        status: 'unhealthy',
        error: 'Network error',
        timestamp: expect.any(Date),
      });
    });

    it('should handle service not found errors gracefully', async () => {
      const serviceName = 'non-existent-service';
      const serviceUrl = 'localhost:50051';

      jest.spyOn(service as any, 'makeHealthCheckCall').mockRejectedValue(new Error('Service not found'));

      const result = await service.checkServiceHealth(serviceName, serviceUrl);

      expect(result).toEqual({
        status: 'unhealthy',
        error: 'Service not found',
        timestamp: expect.any(Date),
      });
    });
  });

  describe('Performance', () => {
    it('should handle concurrent health checks', async () => {
      const services = [
        { name: 'auth-service', url: 'localhost:50051' },
        { name: 'camera-service', url: 'localhost:50052' },
        { name: 'partner-service', url: 'localhost:50053' },
      ];

      const mockHealthResponse = { status: 'healthy', uptime: 3600 };
      jest.spyOn(service as any, 'makeHealthCheckCall').mockResolvedValue(mockHealthResponse);

      const operations = services.map(service => 
        service.checkServiceHealth(service.name, service.url)
      );

      const results = await Promise.all(operations);

      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toEqual(mockHealthResponse);
      });
    });

    it('should handle high frequency health checks', async () => {
      const serviceName = 'auth-service';
      const serviceUrl = 'localhost:50051';

      const mockHealthResponse = { status: 'healthy', uptime: 3600 };
      jest.spyOn(service as any, 'makeHealthCheckCall').mockResolvedValue(mockHealthResponse);

      const start = Date.now();
      
      for (let i = 0; i < 100; i++) {
        await service.checkServiceHealth(serviceName, serviceUrl);
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
