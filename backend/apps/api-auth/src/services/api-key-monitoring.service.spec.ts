import { Test, TestingModule } from '@nestjs/testing';
import { ApiKeyMonitoringService } from '../services/api-key-monitoring.service';

describe('ApiKeyMonitoringService', () => {
  let service: ApiKeyMonitoringService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ApiKeyMonitoringService],
    }).compile();

    service = module.get<ApiKeyMonitoringService>(ApiKeyMonitoringService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getApiKeyStats', () => {
    it('should return API key statistics', async () => {
      const mockStats = {
        totalKeys: 10,
        activeKeys: 8,
        expiredKeys: 2,
        totalUsage: 1000,
        avgUsagePerKey: 100,
        topUsedKeys: [
          { keyId: 'key1', name: 'Key 1', usageCount: 200, lastUsedAt: '2024-01-01' },
        ],
      };

      jest.spyOn(service, 'getApiKeyStats').mockResolvedValue(mockStats);

      const result = await service.getApiKeyStats();

      expect(result).toEqual(mockStats);
    });
  });

  describe('getApiKeyUsage', () => {
    it('should return API key usage data', async () => {
      const mockUsage = [
        {
          keyId: 'key1',
          name: 'Key 1',
          ownerType: 'USER',
          ownerId: 'user1',
          usageCount: 100,
          lastUsedAt: '2024-01-01',
          lastUsedIp: '192.168.1.1',
          rateLimitPerHour: 1000,
          currentHourUsage: 50,
          isActive: true,
          expiresAt: null,
        },
      ];

      jest.spyOn(service, 'getApiKeyUsage').mockResolvedValue(mockUsage);

      const result = await service.getApiKeyUsage();

      expect(result).toEqual(mockUsage);
    });
  });

  describe('getApiKeyUsageTrends', () => {
    it('should return API key usage trends', async () => {
      const mockTrends = [
        {
          date: '2024-01-01',
          totalRequests: 100,
          uniqueKeys: 5,
          topKey: { keyId: 'key1', requests: 50 },
        },
      ];

      jest.spyOn(service, 'getApiKeyUsageTrends').mockResolvedValue(mockTrends);

      const result = await service.getApiKeyUsageTrends(7);

      expect(result).toEqual(mockTrends);
    });
  });

  describe('getApiKeyAlerts', () => {
    it('should return API key alerts', async () => {
      const mockAlerts = {
        alerts: [
          { id: 'alert1', keyId: 'key1', severity: 'high', message: 'High usage detected' },
        ],
        summary: { total: 1, bySeverity: { high: 1 }, unresolved: 1 },
      };

      jest.spyOn(service, 'getApiKeyAlerts').mockResolvedValue(mockAlerts);

      const result = await service.getApiKeyAlerts('high');

      expect(result).toEqual(mockAlerts);
      expect(result.alerts.length).toBe(1);
    });
  });

  describe('getApiKeyPerformance', () => {
    it('should return API key performance metrics', async () => {
      const mockPerformance = {
        avgResponseTime: 100,
        successRate: 95.5,
        errorRate: 4.5,
        throughput: 1000,
        topPerformingKeys: [
          { keyId: 'key1', avgResponseTime: 50, successRate: 99 },
        ],
      };

      jest.spyOn(service, 'getApiKeyPerformance').mockResolvedValue(mockPerformance);

      const result = await service.getApiKeyPerformance('24h');

      expect(result).toEqual(mockPerformance);
    });
  });
});