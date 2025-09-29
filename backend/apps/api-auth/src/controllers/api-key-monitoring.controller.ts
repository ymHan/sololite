import { Controller, Get, Query, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiKeyService } from '@libs/shared';
import { ApiKeyGuard } from '@libs/shared';
import { RequireApiKey, RequireSystemApiKey } from '@libs/shared';
import { OwnerType } from '@libs/entities/auth-service';
import { ApiKeyMonitoringService } from '../services/api-key-monitoring.service';

/**
 * API 키 모니터링 컨트롤러
 * 
 * API 키 사용량 통계 및 모니터링 기능을 제공하는 컨트롤러입니다.
 * 시스템 관리자용 대시보드 및 분석 도구에 필요한 데이터를 제공합니다.
 * 
 * 주요 기능:
 * - API 키 사용 통계 조회
 * - 사용량 트렌드 분석
 * - 성능 메트릭 모니터링
 * - 보안 알림 관리
 * - 실시간 대시보드 데이터 제공
 * 
 * 보안을 위해 시스템 레벨 API 키만 접근을 허용합니다.
 */

export interface ApiKeyStatsQuery {
  ownerType?: OwnerType;
  ownerId?: string;
  startDate?: string; // ISO date string
  endDate?: string; // ISO date string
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
  constructor(
    private readonly apiKeyService: ApiKeyService,
    private readonly apiKeyMonitoringService: ApiKeyMonitoringService,
  ) {}

  /**
   * API 키 통계 조회
   */
  @Get('stats')
  @RequireSystemApiKey(['api_key:monitor'])
  async getApiKeyStats(@Query() query: ApiKeyStatsQuery) {
    try {
      // 실제 데이터베이스 함수 호출로 통계 조회
      const stats = await this.apiKeyMonitoringService.getApiKeyStats(
        query.ownerType,
        query.ownerId,
        query.startDate ? new Date(query.startDate) : undefined,
        query.endDate ? new Date(query.endDate) : undefined,
        query.includeInactive || false,
      );

      return {
        success: true,
        data: {
          stats,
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
      // 실제 사용량 데이터 조회 구현
      const { usage, total } = await this.apiKeyMonitoringService.getApiKeyUsage(
        query.keyId,
        query.ownerType,
        query.ownerId,
        query.limit || 50,
        query.offset || 0,
      );

      return {
        success: true,
        data: {
          usage,
          pagination: {
            total,
            limit: query.limit || 50,
            offset: query.offset || 0,
            hasMore: (query.offset || 0) + (query.limit || 50) < total,
          },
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

      // 실제 트렌드 데이터 조회 구현
      const { trends, summary } = await this.apiKeyMonitoringService.getApiKeyUsageTrends(
        days,
        query.keyId,
      );

      return {
        success: true,
        data: {
          trends,
          summary,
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
      // 실제 알림 시스템 구현
      const { alerts, summary } = await this.apiKeyMonitoringService.getApiKeyAlerts(
        query.severity,
      );

      return {
        success: true,
        data: {
          alerts,
          summary,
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

      // 실제 성능 메트릭 조회 구현
      const { performance, topSlowestKeys, errorBreakdown, hourlyBreakdown } =
        await this.apiKeyMonitoringService.getApiKeyPerformance(timeWindow);

      return {
        success: true,
        data: {
          performance,
          topSlowestKeys,
          errorBreakdown,
          hourlyBreakdown,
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
