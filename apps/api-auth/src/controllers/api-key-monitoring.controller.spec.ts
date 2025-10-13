import { Test, TestingModule } from '@nestjs/testing';
import { ApiKeyMonitoringController } from './api-key-monitoring.controller';
import { ApiKeyMonitoringService } from '../services/api-key-monitoring.service';
import { ApiKeyService } from '@libs/shared';
import { OwnerType } from '@libs/entities/auth-service';

describe('ApiKeyMonitoringController', () => {
  let controller: ApiKeyMonitoringController;
  let apiKeyMonitoringService: ApiKeyMonitoringService;
  let apiKeyService: ApiKeyService;

  const mockApiKeyMonitoringService = {
    getApiKeyStats: jest.fn(),
    getApiKeyUsage: jest.fn(),
    getApiKeyUsageTrends: jest.fn(),
    getApiKeyAlerts: jest.fn(),
    getApiKeyPerformance: jest.fn(),
  };

  const mockApiKeyService = {
    validateApiKey: jest.fn(),
    getApiKeyInfo: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ApiKeyMonitoringController],
      providers: [
        {
          provide: ApiKeyMonitoringService,
          useValue: mockApiKeyMonitoringService,
        },
        {
          provide: ApiKeyService,
          useValue: mockApiKeyService,
        },
      ],
    }).compile();

    controller = module.get<ApiKeyMonitoringController>(ApiKeyMonitoringController);
    apiKeyMonitoringService = module.get<ApiKeyMonitoringService>(ApiKeyMonitoringService);
    apiKeyService = module.get<ApiKeyService>(ApiKeyService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getApiKeyStats', () => {
    it('API 키 통계를 반환해야 함', async () => {
      const query = {
        ownerType: OwnerType.PARTNER,
        ownerId: 'partner123',
        startDate: '2025-01-01',
        endDate: '2025-01-31',
        includeInactive: false,
      };

      const mockStats = {
        totalKeys: 10,
        activeKeys: 8,
        inactiveKeys: 2,
        totalRequests: 10000,
        successfulRequests: 9500,
        failedRequests: 500,
      };

      mockApiKeyMonitoringService.getApiKeyStats.mockResolvedValue(mockStats);

      const result = await controller.getApiKeyStats(query);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.stats).toEqual(mockStats);
      expect(result.data!.filters).toEqual(query);
      expect(mockApiKeyMonitoringService.getApiKeyStats).toHaveBeenCalledWith(
        query.ownerType,
        query.ownerId,
        new Date(query.startDate),
        new Date(query.endDate),
        query.includeInactive,
      );
    });

    it('통계 조회 실패 시 에러 응답을 반환해야 함', async () => {
      const query = {
        ownerType: OwnerType.USER,
      };

      mockApiKeyMonitoringService.getApiKeyStats.mockRejectedValue(new Error('Database error'));

      const result = await controller.getApiKeyStats(query);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to retrieve API key statistics');
    });
  });

  describe('getApiKeyUsage', () => {
    it('API 키 사용량을 반환해야 함', async () => {
      const query = {
        keyId: 'key123',
        ownerType: OwnerType.PARTNER,
        ownerId: 'partner123',
        limit: 50,
        offset: 0,
      };

      const mockUsage = [
        {
          id: '1',
          keyId: 'key123',
          timestamp: new Date(),
          requestCount: 100,
          successCount: 95,
          errorCount: 5,
        },
      ];

      mockApiKeyMonitoringService.getApiKeyUsage.mockResolvedValue({
        usage: mockUsage,
        total: 1,
      });

      const result = await controller.getApiKeyUsage(query);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.usage).toEqual(mockUsage);
      expect(result.data!.pagination.total).toBe(1);
      expect(mockApiKeyMonitoringService.getApiKeyUsage).toHaveBeenCalledWith(
        query.keyId,
        query.ownerType,
        query.ownerId,
        query.limit,
        query.offset,
      );
    });

    it('페이지네이션 정보를 포함해야 함', async () => {
      const query = {
        limit: 10,
        offset: 20,
      };

      mockApiKeyMonitoringService.getApiKeyUsage.mockResolvedValue({
        usage: [],
        total: 100,
      });

      const result = await controller.getApiKeyUsage(query);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.pagination.limit).toBe(10);
      expect(result.data!.pagination.offset).toBe(20);
      expect(result.data!.pagination.total).toBe(100);
      expect(result.data!.pagination.hasMore).toBe(true);
    });
  });

  describe('getApiKeyUsageTrends', () => {
    it('사용량 트렌드를 반환해야 함', async () => {
      const query = {
        days: 7,
        keyId: 'key123',
      };

      const mockTrends = [
        { date: '2025-01-01', requests: 100, errors: 5 },
        { date: '2025-01-02', requests: 150, errors: 3 },
      ];

      const mockSummary = {
        totalRequests: 250,
        totalErrors: 8,
        averageRequestsPerDay: 125,
      };

      mockApiKeyMonitoringService.getApiKeyUsageTrends.mockResolvedValue({
        trends: mockTrends,
        summary: mockSummary,
      });

      const result = await controller.getApiKeyUsageTrends(query);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.trends).toEqual(mockTrends);
      expect(result.data!.summary).toEqual(mockSummary);
      expect(mockApiKeyMonitoringService.getApiKeyUsageTrends).toHaveBeenCalledWith(
        query.days,
        query.keyId,
      );
    });

    it('기본값으로 7일 트렌드를 조회해야 함', async () => {
      const query = {};

      mockApiKeyMonitoringService.getApiKeyUsageTrends.mockResolvedValue({
        trends: [],
        summary: {},
      });

      await controller.getApiKeyUsageTrends(query);

      expect(mockApiKeyMonitoringService.getApiKeyUsageTrends).toHaveBeenCalledWith(
        7,
        undefined,
      );
    });
  });

  describe('getApiKeyAlerts', () => {
    it('API 키 알림을 반환해야 함', async () => {
      const query = {
        severity: 'high' as const,
      };

      const mockAlerts = [
        {
          id: '1',
          keyId: 'key123',
          severity: 'high',
          message: 'High error rate detected',
          timestamp: new Date(),
        },
      ];

      const mockSummary = {
        total: 1,
        critical: 0,
        high: 1,
        medium: 0,
        low: 0,
      };

      mockApiKeyMonitoringService.getApiKeyAlerts.mockResolvedValue({
        alerts: mockAlerts,
        summary: mockSummary,
      });

      const result = await controller.getApiKeyAlerts(query);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.alerts).toEqual(mockAlerts);
      expect(result.data!.summary).toEqual(mockSummary);
      expect(mockApiKeyMonitoringService.getApiKeyAlerts).toHaveBeenCalledWith(query.severity);
    });

    it('모든 심각도의 알림을 조회할 수 있어야 함', async () => {
      const query = {};

      mockApiKeyMonitoringService.getApiKeyAlerts.mockResolvedValue({
        alerts: [],
        summary: { total: 0 },
      });

      await controller.getApiKeyAlerts(query);

      expect(mockApiKeyMonitoringService.getApiKeyAlerts).toHaveBeenCalledWith(undefined);
    });

    it('알림 조회 실패 시 에러 응답을 반환해야 함', async () => {
      const query = { severity: 'critical' as const };

      mockApiKeyMonitoringService.getApiKeyAlerts.mockRejectedValue(new Error('Service error'));

      const result = await controller.getApiKeyAlerts(query);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to retrieve API key alerts');
    });
  });

  describe('getApiKeyPerformance', () => {
    it('성능 메트릭을 반환해야 함', async () => {
      const query = {
        timeWindow: '24h' as const,
      };

      const mockPerformance = {
        averageResponseTime: 150,
        p95ResponseTime: 300,
        p99ResponseTime: 500,
        totalRequests: 10000,
      };

      const mockTopSlowestKeys = [
        { keyId: 'key1', avgResponseTime: 500 },
        { keyId: 'key2', avgResponseTime: 400 },
      ];

      const mockErrorBreakdown = {
        '4xx': 100,
        '5xx': 50,
      };

      const mockHourlyBreakdown = [
        { hour: 0, requests: 100, avgResponseTime: 150 },
        { hour: 1, requests: 120, avgResponseTime: 160 },
      ];

      mockApiKeyMonitoringService.getApiKeyPerformance.mockResolvedValue({
        performance: mockPerformance,
        topSlowestKeys: mockTopSlowestKeys,
        errorBreakdown: mockErrorBreakdown,
        hourlyBreakdown: mockHourlyBreakdown,
      });

      const result = await controller.getApiKeyPerformance(query);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.performance).toEqual(mockPerformance);
      expect(result.data!.topSlowestKeys).toEqual(mockTopSlowestKeys);
      expect(result.data!.errorBreakdown).toEqual(mockErrorBreakdown);
      expect(mockApiKeyMonitoringService.getApiKeyPerformance).toHaveBeenCalledWith(
        query.timeWindow,
      );
    });

    it('기본값으로 24시간 성능 데이터를 조회해야 함', async () => {
      const query = {};

      mockApiKeyMonitoringService.getApiKeyPerformance.mockResolvedValue({
        performance: {},
        topSlowestKeys: [],
        errorBreakdown: {},
        hourlyBreakdown: [],
      });

      await controller.getApiKeyPerformance(query);

      expect(mockApiKeyMonitoringService.getApiKeyPerformance).toHaveBeenCalledWith('24h');
    });

    it('다양한 시간 창을 지원해야 함', async () => {
      const timeWindows = ['1h', '24h', '7d', '30d'] as const;

      for (const timeWindow of timeWindows) {
        mockApiKeyMonitoringService.getApiKeyPerformance.mockClear();
        mockApiKeyMonitoringService.getApiKeyPerformance.mockResolvedValue({
          performance: {},
          topSlowestKeys: [],
          errorBreakdown: {},
          hourlyBreakdown: [],
        });

        await controller.getApiKeyPerformance({ timeWindow });

        expect(mockApiKeyMonitoringService.getApiKeyPerformance).toHaveBeenCalledWith(timeWindow);
      }
    });
  });

  describe('Error Handling', () => {
    it('서비스 에러를 적절히 처리해야 함', async () => {
      mockApiKeyMonitoringService.getApiKeyStats.mockRejectedValue(
        new Error('Database connection failed'),
      );

      const result = await controller.getApiKeyStats({});

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('빈 쿼리 파라미터를 처리해야 함', async () => {
      mockApiKeyMonitoringService.getApiKeyStats.mockResolvedValue({
        totalKeys: 0,
      });

      const result = await controller.getApiKeyStats({});

      expect(result.success).toBe(true);
    });
  });
});
