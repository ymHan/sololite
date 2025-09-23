import {
  Controller,
  Get,
  Query,
  UseGuards,
  HttpStatus,
} from '@nestjs/common';
import { ApiKeyService } from '../../../libs/shared/services/api-key.service';
import { ApiKeyGuard } from '../../../libs/shared/guards/api-key.guard';
import { RequireApiKey, RequireSystemApiKey } from '../../../libs/shared/decorators/api-key.decorator';
import { OwnerType } from '../../../libs/entities/auth-service/api-key.entity';

export interface ApiKeyStatsQuery {
  ownerType?: OwnerType;
  ownerId?: string;
  startDate?: string; // ISO date string
  endDate?: string;   // ISO date string
  includeInactive?: boolean;
}

export interface ApiKeyUsageQuery {
  keyId?: string;
  ownerType?: OwnerType;
  ownerId?: string;
  days?: number; // Last N days
  limit?: number;
  offset?: number;
}

@Controller('api-key-monitoring')
@UseGuards(ApiKeyGuard)
export class ApiKeyMonitoringController {
  constructor(private readonly apiKeyService: ApiKeyService) {}

  /**
   * API 키 통계 조회
   */
  @Get('stats')
  @RequireSystemApiKey(['api_key:monitor'])
  async getApiKeyStats(@Query() query: ApiKeyStatsQuery) {
    try {
      // TODO: 데이터베이스 함수 호출로 통계 조회
      // const stats = await this.apiKeyService.getApiKeyStats(
      //   query.ownerType,
      //   query.ownerId,
      //   query.startDate ? new Date(query.startDate) : null,
      //   query.endDate ? new Date(query.endDate) : null,
      // );

      // 임시 응답 (실제 구현 시 데이터베이스 함수 호출)
      const mockStats = {
        totalKeys: 150,
        activeKeys: 142,
        expiredKeys: 8,
        totalUsage: 45678,
        avgUsagePerKey: 304.52,
        topUsedKeys: [
          {
            keyId: 'sk_live_mostused123',
            name: 'High Traffic Partner',
            usageCount: 12345,
            lastUsedAt: new Date().toISOString(),
          },
          {
            keyId: 'sk_live_frequent456',
            name: 'Frequent User',
            usageCount: 8765,
            lastUsedAt: new Date().toISOString(),
          },
        ],
      };

      return {
        success: true,
        data: {
          stats: mockStats,
          filters: query,
          generatedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error('Failed to get API key stats:', error);
      return {
        success: false,
        error: 'Failed to retrieve API key statistics',
      };
    }
  }

  /**
   * API 키 사용량 상세 조회
   */
  @Get('usage')
  @RequireSystemApiKey(['api_key:monitor'])
  async getApiKeyUsage(@Query() query: ApiKeyUsageQuery) {
    try {
      // TODO: 실제 사용량 데이터 조회 구현
      const mockUsage = {
        usage: [
          {
            keyId: 'sk_live_test123456',
            name: 'Test API Key',
            ownerType: 'partner',
            ownerId: '456e7890-e89b-12d3-a456-426614174000',
            usageCount: 1250,
            lastUsedAt: new Date().toISOString(),
            lastUsedIp: '192.168.1.100',
            rateLimitPerHour: 1000,
            currentHourUsage: 45,
            isActive: true,
            expiresAt: null,
          },
          {
            keyId: 'sk_live_another789',
            name: 'Another Key',
            ownerType: 'user',
            ownerId: '789e1234-e89b-12d3-a456-426614174000',
            usageCount: 890,
            lastUsedAt: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
            lastUsedIp: '203.0.113.195',
            rateLimitPerHour: 500,
            currentHourUsage: 23,
            isActive: true,
            expiresAt: new Date(Date.now() + 86400000).toISOString(), // 1 day from now
          },
        ],
        pagination: {
          total: 2,
          limit: query.limit || 50,
          offset: query.offset || 0,
          hasMore: false,
        },
      };

      return {
        success: true,
        data: {
          usage: mockUsage.usage,
          pagination: mockUsage.pagination,
          filters: query,
          generatedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error('Failed to get API key usage:', error);
      return {
        success: false,
        error: 'Failed to retrieve API key usage data',
      };
    }
  }

  /**
   * API 키 사용량 트렌드 조회
   */
  @Get('usage-trends')
  @RequireSystemApiKey(['api_key:monitor'])
  async getApiKeyUsageTrends(@Query() query: { days?: number; keyId?: string }) {
    try {
      const days = query.days || 7;
      
      // TODO: 실제 트렌드 데이터 조회 구현
      const mockTrends = {
        period: `${days} days`,
        trends: [
          {
            date: new Date(Date.now() - 6 * 86400000).toISOString().split('T')[0], // 6 days ago
            totalRequests: 1234,
            uniqueKeys: 45,
            topKey: {
              keyId: 'sk_live_trend123',
              requests: 567,
            },
          },
          {
            date: new Date(Date.now() - 5 * 86400000).toISOString().split('T')[0], // 5 days ago
            totalRequests: 1456,
            uniqueKeys: 52,
            topKey: {
              keyId: 'sk_live_trend123',
              requests: 623,
            },
          },
          {
            date: new Date(Date.now() - 4 * 86400000).toISOString().split('T')[0], // 4 days ago
            totalRequests: 1678,
            uniqueKeys: 48,
            topKey: {
              keyId: 'sk_live_trend456',
              requests: 445,
            },
          },
          {
            date: new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0], // 3 days ago
            totalRequests: 1890,
            uniqueKeys: 55,
            topKey: {
              keyId: 'sk_live_trend123',
              requests: 678,
            },
          },
          {
            date: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0], // 2 days ago
            totalRequests: 2102,
            uniqueKeys: 58,
            topKey: {
              keyId: 'sk_live_trend789',
              requests: 512,
            },
          },
          {
            date: new Date(Date.now() - 1 * 86400000).toISOString().split('T')[0], // 1 day ago
            totalRequests: 2324,
            uniqueKeys: 61,
            topKey: {
              keyId: 'sk_live_trend123',
              requests: 734,
            },
          },
          {
            date: new Date().toISOString().split('T')[0], // today
            totalRequests: 856,
            uniqueKeys: 38,
            topKey: {
              keyId: 'sk_live_trend456',
              requests: 234,
            },
          },
        ],
        summary: {
          totalRequests: 11540,
          avgRequestsPerDay: 1648.57,
          peakDay: new Date(Date.now() - 1 * 86400000).toISOString().split('T')[0],
          peakRequests: 2324,
          totalUniqueKeys: 61,
        },
      };

      return {
        success: true,
        data: {
          trends: mockTrends.trends,
          summary: mockTrends.summary,
          filters: query,
          generatedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error('Failed to get API key usage trends:', error);
      return {
        success: false,
        error: 'Failed to retrieve API key usage trends',
      };
    }
  }

  /**
   * API 키 상태 알림 조회
   */
  @Get('alerts')
  @RequireSystemApiKey(['api_key:monitor'])
  async getApiKeyAlerts(@Query() query: { severity?: 'low' | 'medium' | 'high' | 'critical' }) {
    try {
      // TODO: 실제 알림 시스템 구현
      const mockAlerts = [
        {
          id: 'alert_001',
          severity: 'high' as const,
          type: 'rate_limit_exceeded',
          title: 'API Key Rate Limit Exceeded',
          message: 'API key sk_live_highusage123 has exceeded its hourly rate limit of 1000 requests',
          keyId: 'sk_live_highusage123',
          ownerType: 'partner',
          ownerId: '456e7890-e89b-12d3-a456-426614174000',
          occurredAt: new Date(Date.now() - 1800000).toISOString(), // 30 minutes ago
          resolved: false,
          metadata: {
            rateLimit: 1000,
            actualUsage: 1250,
            timeWindow: '1 hour',
          },
        },
        {
          id: 'alert_002',
          severity: 'medium' as const,
          type: 'unusual_activity',
          title: 'Unusual API Usage Pattern',
          message: 'API key sk_live_suspicious456 shows unusual usage pattern with 500% increase in requests',
          keyId: 'sk_live_suspicious456',
          ownerType: 'user',
          ownerId: '789e1234-e89b-12d3-a456-426614174000',
          occurredAt: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
          resolved: false,
          metadata: {
            normalUsage: 100,
            currentUsage: 600,
            increasePercent: 500,
            timeWindow: '2 hours',
          },
        },
        {
          id: 'alert_003',
          severity: 'critical' as const,
          type: 'api_key_compromise',
          title: 'Potential API Key Compromise',
          message: 'API key sk_live_compromised789 is being used from multiple suspicious IP addresses',
          keyId: 'sk_live_compromised789',
          ownerType: 'partner',
          ownerId: '123e4567-e89b-12d3-a456-426614174000',
          occurredAt: new Date(Date.now() - 7200000).toISOString(), // 2 hours ago
          resolved: false,
          metadata: {
            suspiciousIps: ['203.0.113.1', '198.51.100.1', '192.0.2.1'],
            normalIp: '192.168.1.100',
            requestCount: 45,
          },
        },
        {
          id: 'alert_004',
          severity: 'low' as const,
          type: 'expiring_soon',
          title: 'API Key Expiring Soon',
          message: 'API key sk_live_expiring123 will expire in 3 days',
          keyId: 'sk_live_expiring123',
          ownerType: 'system',
          ownerId: null,
          occurredAt: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
          resolved: false,
          metadata: {
            expiresAt: new Date(Date.now() + 3 * 86400000).toISOString(), // 3 days from now
            daysRemaining: 3,
          },
        },
      ];

      // 필터링
      let filteredAlerts = mockAlerts;
      if (query.severity) {
        filteredAlerts = mockAlerts.filter(alert => alert.severity === query.severity);
      }

      return {
        success: true,
        data: {
          alerts: filteredAlerts,
          summary: {
            total: filteredAlerts.length,
            bySeverity: {
              critical: filteredAlerts.filter(a => a.severity === 'critical').length,
              high: filteredAlerts.filter(a => a.severity === 'high').length,
              medium: filteredAlerts.filter(a => a.severity === 'medium').length,
              low: filteredAlerts.filter(a => a.severity === 'low').length,
            },
            unresolved: filteredAlerts.filter(a => !a.resolved).length,
          },
          filters: query,
          generatedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error('Failed to get API key alerts:', error);
      return {
        success: false,
        error: 'Failed to retrieve API key alerts',
      };
    }
  }

  /**
   * API 키 성능 메트릭 조회
   */
  @Get('performance')
  @RequireSystemApiKey(['api_key:monitor'])
  async getApiKeyPerformance(@Query() query: { timeWindow?: '1h' | '24h' | '7d' | '30d' }) {
    try {
      const timeWindow = query.timeWindow || '24h';
      
      // TODO: 실제 성능 메트릭 조회 구현
      const mockPerformance = {
        timeWindow,
        metrics: {
          avgResponseTime: 145.67, // milliseconds
          p95ResponseTime: 298.45,
          p99ResponseTime: 567.89,
          totalRequests: 45678,
          successfulRequests: 45234,
          failedRequests: 444,
          errorRate: 0.97, // percentage
          throughput: 1903.25, // requests per hour
        },
        topSlowestKeys: [
          {
            keyId: 'sk_live_slow123',
            name: 'Slow Processing Key',
            avgResponseTime: 567.89,
            requestCount: 1234,
            errorRate: 2.1,
          },
          {
            keyId: 'sk_live_slow456',
            name: 'Heavy Load Key',
            avgResponseTime: 445.67,
            requestCount: 2345,
            errorRate: 1.8,
          },
        ],
        errorBreakdown: {
          unauthorized: 234,
          forbidden: 123,
          notFound: 45,
          rateLimited: 32,
          serverError: 10,
        },
        hourlyBreakdown: [
          { hour: '00:00', requests: 1234, avgResponseTime: 145.67 },
          { hour: '01:00', requests: 987, avgResponseTime: 142.34 },
          { hour: '02:00', requests: 756, avgResponseTime: 138.91 },
          // ... more hourly data
        ],
      };

      return {
        success: true,
        data: {
          performance: mockPerformance.metrics,
          topSlowestKeys: mockPerformance.topSlowestKeys,
          errorBreakdown: mockPerformance.errorBreakdown,
          hourlyBreakdown: mockPerformance.hourlyBreakdown,
          filters: query,
          generatedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error('Failed to get API key performance:', error);
      return {
        success: false,
        error: 'Failed to retrieve API key performance metrics',
      };
    }
  }
}
