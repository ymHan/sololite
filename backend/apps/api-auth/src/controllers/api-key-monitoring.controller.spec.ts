import { Test, TestingModule } from '@nestjs/testing';
import { ApiKeyMonitoringController } from '../controllers/api-key-monitoring.controller';
import { ApiKeyMonitoringService } from '../services/api-key-monitoring.service';

describe('ApiKeyMonitoringController', () => {
  let controller: ApiKeyMonitoringController;
  let service: ApiKeyMonitoringService;

  const mockApiKeyMonitoringService = {
    getSystemUsageStats: jest.fn(),
    getApiKeyUsageStats: jest.fn(),
    getApiKeyAlerts: jest.fn(),
    getSystemAlerts: jest.fn(),
    acknowledgeAlert: jest.fn(),
    createAlert: jest.fn(),
    getUsageHistory: jest.fn(),
    cleanupOldData: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ApiKeyMonitoringController],
      providers: [
        {
          provide: ApiKeyMonitoringService,
          useValue: mockApiKeyMonitoringService,
        },
      ],
    }).compile();

    controller = module.get<ApiKeyMonitoringController>(ApiKeyMonitoringController);
    service = module.get<ApiKeyMonitoringService>(ApiKeyMonitoringService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getSystemStats', () => {
    it('should return system usage statistics', async () => {
      const timeRange = {
        startDate: new Date(Date.now() - 86400000),
        endDate: new Date(),
      };

      const mockStats = {
        totalRequests: 10000,
        totalApiKeys: 50,
        activeApiKeys: 45,
        averageResponseTime: 200,
        peakRequestsPerHour: 1000,
        topApiKeys: [
          { apiKeyId: 'key1', requestCount: 2000 },
          { apiKeyId: 'key2', requestCount: 1500 },
        ],
        topEndpoints: [
          { endpoint: '/camera/list', count: 3000 },
          { endpoint: '/partner/list', count: 2000 },
        ],
      };

      mockApiKeyMonitoringService.getSystemUsageStats.mockResolvedValue(mockStats);

      const result = await controller.getSystemStats(timeRange);

      expect(result).toEqual(mockStats);
      expect(mockApiKeyMonitoringService.getSystemUsageStats).toHaveBeenCalledWith(timeRange);
    });

    it('should handle empty time range', async () => {
      const timeRange = {};

      const mockStats = {
        totalRequests: 0,
        totalApiKeys: 0,
        activeApiKeys: 0,
      };

      mockApiKeyMonitoringService.getSystemUsageStats.mockResolvedValue(mockStats);

      const result = await controller.getSystemStats(timeRange);

      expect(result).toEqual(mockStats);
    });
  });

  describe('getApiKeyUsageStats', () => {
    it('should return API key usage statistics', async () => {
      const apiKeyId = 'key123';
      const timeRange = {
        startDate: new Date(Date.now() - 86400000),
        endDate: new Date(),
      };

      const mockStats = {
        apiKeyId,
        totalRequests: 1000,
        successfulRequests: 950,
        failedRequests: 50,
        averageResponseTime: 150,
        peakRequestsPerHour: 100,
        uniqueIPs: 25,
        topEndpoints: [
          { endpoint: '/camera/list', count: 300 },
          { endpoint: '/camera/get', count: 250 },
        ],
      };

      mockApiKeyMonitoringService.getApiKeyUsageStats.mockResolvedValue(mockStats);

      const result = await controller.getApiKeyUsageStats(apiKeyId, timeRange);

      expect(result).toEqual(mockStats);
      expect(mockApiKeyMonitoringService.getApiKeyUsageStats).toHaveBeenCalledWith(apiKeyId, timeRange);
    });

    it('should return null for non-existent API key', async () => {
      const apiKeyId = 'non-existent';
      const timeRange = {
        startDate: new Date(Date.now() - 86400000),
        endDate: new Date(),
      };

      mockApiKeyMonitoringService.getApiKeyUsageStats.mockResolvedValue(null);

      const result = await controller.getApiKeyUsageStats(apiKeyId, timeRange);

      expect(result).toBeNull();
    });
  });

  describe('getApiKeyAlerts', () => {
    it('should return API key alerts', async () => {
      const apiKeyId = 'key123';
      const mockAlerts = [
        {
          id: 'alert1',
          apiKeyId,
          type: 'HIGH_USAGE',
          message: 'API key usage exceeded threshold',
          severity: 'warning',
          timestamp: new Date(),
        },
        {
          id: 'alert2',
          apiKeyId,
          type: 'FAILED_REQUESTS',
          message: 'High failure rate detected',
          severity: 'error',
          timestamp: new Date(),
        },
      ];

      mockApiKeyMonitoringService.getApiKeyAlerts.mockResolvedValue(mockAlerts);

      const result = await controller.getApiKeyAlerts(apiKeyId);

      expect(result).toEqual(mockAlerts);
      expect(mockApiKeyMonitoringService.getApiKeyAlerts).toHaveBeenCalledWith(apiKeyId);
    });

    it('should return empty array for API key with no alerts', async () => {
      const apiKeyId = 'key123';

      mockApiKeyMonitoringService.getApiKeyAlerts.mockResolvedValue([]);

      const result = await controller.getApiKeyAlerts(apiKeyId);

      expect(result).toEqual([]);
    });
  });

  describe('getSystemAlerts', () => {
    it('should return system-wide alerts', async () => {
      const mockAlerts = [
        {
          id: 'alert1',
          type: 'SYSTEM_OVERLOAD',
          message: 'System overload detected',
          severity: 'critical',
          timestamp: new Date(),
        },
        {
          id: 'alert2',
          type: 'HIGH_ERROR_RATE',
          message: 'High error rate across all API keys',
          severity: 'warning',
          timestamp: new Date(),
        },
      ];

      mockApiKeyMonitoringService.getSystemAlerts.mockResolvedValue(mockAlerts);

      const result = await controller.getSystemAlerts();

      expect(result).toEqual(mockAlerts);
      expect(mockApiKeyMonitoringService.getSystemAlerts).toHaveBeenCalled();
    });
  });

  describe('acknowledgeAlert', () => {
    it('should acknowledge alert', async () => {
      const alertId = 'alert123';
      const acknowledgedBy = 'admin123';

      const mockResult = {
        message: 'Alert acknowledged successfully',
        acknowledgedBy,
        acknowledgedAt: new Date(),
      };

      mockApiKeyMonitoringService.acknowledgeAlert.mockResolvedValue(mockResult);

      const result = await controller.acknowledgeAlert(alertId, acknowledgedBy);

      expect(result).toEqual(mockResult);
      expect(mockApiKeyMonitoringService.acknowledgeAlert).toHaveBeenCalledWith(alertId, acknowledgedBy);
    });

    it('should throw error for non-existent alert', async () => {
      const alertId = 'non-existent';
      const acknowledgedBy = 'admin123';

      mockApiKeyMonitoringService.acknowledgeAlert.mockRejectedValue(new Error('Alert not found'));

      await expect(controller.acknowledgeAlert(alertId, acknowledgedBy)).rejects.toThrow('Alert not found');
    });
  });

  describe('createAlert', () => {
    it('should create a new alert', async () => {
      const alertData = {
        apiKeyId: 'key123',
        type: 'HIGH_USAGE',
        message: 'API key usage exceeded threshold',
        severity: 'warning',
        threshold: 1000,
        currentValue: 1200,
      };

      const mockAlert = {
        id: 'alert123',
        ...alertData,
        status: 'active',
        createdAt: new Date(),
      };

      mockApiKeyMonitoringService.createAlert.mockResolvedValue(mockAlert);

      const result = await controller.createAlert(alertData);

      expect(result).toEqual(mockAlert);
      expect(mockApiKeyMonitoringService.createAlert).toHaveBeenCalledWith(alertData);
    });

    it('should handle invalid alert data', async () => {
      const alertData = {
        apiKeyId: '',
        type: 'HIGH_USAGE',
        message: 'API key usage exceeded threshold',
        severity: 'warning',
        threshold: 1000,
        currentValue: 1200,
      };

      mockApiKeyMonitoringService.createAlert.mockRejectedValue(new Error('Invalid alert data'));

      await expect(controller.createAlert(alertData)).rejects.toThrow('Invalid alert data');
    });
  });

  describe('getUsageHistory', () => {
    it('should return usage history for API key', async () => {
      const apiKeyId = 'key123';
      const timeRange = {
        startDate: new Date(Date.now() - 86400000),
        endDate: new Date(),
      };
      const granularity = 'hourly';

      const mockHistory = [
        { timestamp: new Date(), requestCount: 100, averageResponseTime: 150 },
        { timestamp: new Date(), requestCount: 120, averageResponseTime: 160 },
        { timestamp: new Date(), requestCount: 90, averageResponseTime: 140 },
      ];

      mockApiKeyMonitoringService.getUsageHistory.mockResolvedValue(mockHistory);

      const result = await controller.getUsageHistory(apiKeyId, timeRange, granularity);

      expect(result).toEqual(mockHistory);
      expect(mockApiKeyMonitoringService.getUsageHistory).toHaveBeenCalledWith(apiKeyId, timeRange, granularity);
    });

    it('should handle different granularities', async () => {
      const apiKeyId = 'key123';
      const timeRange = {
        startDate: new Date(Date.now() - 86400000),
        endDate: new Date(),
      };

      const granularities = ['hourly', 'daily', 'weekly', 'monthly'];

      for (const granularity of granularities) {
        const mockHistory = [{ timestamp: new Date(), requestCount: 100 }];
        mockApiKeyMonitoringService.getUsageHistory.mockResolvedValue(mockHistory);

        const result = await controller.getUsageHistory(apiKeyId, timeRange, granularity);

        expect(result).toEqual(mockHistory);
      }
    });
  });

  describe('cleanupOldData', () => {
    it('should clean up old usage data', async () => {
      const retentionDays = 30;
      const mockCleanupResult = {
        deletedUsageRecords: 1000,
        deletedAlerts: 50,
        message: 'Old data cleaned up successfully',
      };

      mockApiKeyMonitoringService.cleanupOldData.mockResolvedValue(mockCleanupResult);

      const result = await controller.cleanupOldData(retentionDays);

      expect(result).toEqual(mockCleanupResult);
      expect(mockApiKeyMonitoringService.cleanupOldData).toHaveBeenCalledWith(retentionDays);
    });

    it('should handle cleanup errors', async () => {
      const retentionDays = 30;

      mockApiKeyMonitoringService.cleanupOldData.mockRejectedValue(new Error('Cleanup failed'));

      await expect(controller.cleanupOldData(retentionDays)).rejects.toThrow('Cleanup failed');
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      const timeRange = {
        startDate: new Date(Date.now() - 86400000),
        endDate: new Date(),
      };

      mockApiKeyMonitoringService.getSystemUsageStats.mockRejectedValue(new Error('Service error'));

      await expect(controller.getSystemStats(timeRange)).rejects.toThrow('Service error');
    });

    it('should handle monitoring service errors gracefully', async () => {
      const apiKeyId = 'key123';
      const timeRange = {
        startDate: new Date(Date.now() - 86400000),
        endDate: new Date(),
      };

      mockApiKeyMonitoringService.getApiKeyUsageStats.mockRejectedValue(new Error('Monitoring service error'));

      await expect(controller.getApiKeyUsageStats(apiKeyId, timeRange)).rejects.toThrow('Monitoring service error');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent monitoring requests', async () => {
      const apiKeyId = 'key123';
      const timeRange = {
        startDate: new Date(Date.now() - 86400000),
        endDate: new Date(),
      };

      const mockStats = { totalRequests: 1000 };
      const mockAlerts = [{ id: 'alert1', message: 'Test alert' }];

      mockApiKeyMonitoringService.getApiKeyUsageStats.mockResolvedValue(mockStats);
      mockApiKeyMonitoringService.getApiKeyAlerts.mockResolvedValue(mockAlerts);

      const operations = [
        controller.getApiKeyUsageStats(apiKeyId, timeRange),
        controller.getApiKeyAlerts(apiKeyId),
        controller.getSystemAlerts(),
      ];

      const results = await Promise.all(operations);

      expect(results).toHaveLength(3);
      expect(results[0]).toEqual(mockStats);
      expect(results[1]).toEqual(mockAlerts);
    });

    it('should handle high volume monitoring requests', async () => {
      const apiKeyId = 'key123';
      const timeRange = {
        startDate: new Date(Date.now() - 86400000),
        endDate: new Date(),
      };

      const mockStats = { totalRequests: 1000 };
      mockApiKeyMonitoringService.getApiKeyUsageStats.mockResolvedValue(mockStats);

      const start = Date.now();
      
      for (let i = 0; i < 100; i++) {
        await controller.getApiKeyUsageStats(apiKeyId, timeRange);
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
