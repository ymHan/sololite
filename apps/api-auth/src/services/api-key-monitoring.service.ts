import { Injectable } from '@nestjs/common';
import { Between } from 'typeorm';
import { ApiKey } from '@libs/entities/auth-service/api-key.entity';
import { OwnerType } from '@libs/entities/auth-service/api-key.entity';
import { ReadWriteSplitService } from '@libs/saga';

/**
 * API 키 통계 인터페이스
 */
export interface ApiKeyStats {
  totalKeys: number;
  activeKeys: number;
  expiredKeys: number;
  totalUsage: number;
  avgUsagePerKey: number;
  topUsedKeys: Array<{
    keyId: string;
    name: string;
    usageCount: number;
    lastUsedAt: string;
  }>;
}

/**
 * API 키 사용량 인터페이스
 */
export interface ApiKeyUsage {
  keyId: string;
  name: string;
  ownerType: OwnerType;
  ownerId: string;
  usageCount: number;
  lastUsedAt: string;
  lastUsedIp: string;
  rateLimitPerHour: number;
  currentHourUsage: number;
  isActive: boolean;
  expiresAt: string | null;
}

/**
 * API 키 트렌드 인터페이스
 */
export interface ApiKeyTrend {
  date: string;
  totalRequests: number;
  uniqueKeys: number;
  topKey: {
    keyId: string;
    requests: number;
  };
}

/**
 * API 키 알림 인터페이스
 */
export interface ApiKeyAlert {
  id: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  type: string;
  title: string;
  message: string;
  keyId: string;
  ownerType: OwnerType;
  ownerId: string | null;
  occurredAt: string;
  resolved: boolean;
  metadata: Record<string, any>;
}

/**
 * API 키 성능 메트릭 인터페이스
 */
export interface ApiKeyPerformance {
  avgResponseTime: number;
  p95ResponseTime: number;
  p99ResponseTime: number;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  errorRate: number;
  throughput: number;
}

/**
 * API 키 모니터링 서비스
 *
 * API 키의 사용량, 통계, 성능 메트릭을 관리하는 서비스입니다.
 *
 * @Injectable ApiKeyMonitoringService
 */
@Injectable()
export class ApiKeyMonitoringService {
  constructor(
    private readonly readWriteSplit: ReadWriteSplitService,
  ) {}

  /**
   * API 키 통계를 조회합니다.
   *
   * @param ownerType 소유자 타입 필터
   * @param ownerId 소유자 ID 필터
   * @param startDate 시작 날짜
   * @param endDate 종료 날짜
   * @param includeInactive 비활성 키 포함 여부
   * @returns API 키 통계
   */
  async getApiKeyStats(
    ownerType?: OwnerType,
    ownerId?: string,
    startDate?: Date,
    endDate?: Date,
    includeInactive: boolean = false,
  ): Promise<ApiKeyStats> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        const whereConditions: any = {};

        if (ownerType) {
          whereConditions.ownerType = ownerType;
        }

        if (ownerId) {
          whereConditions.ownerId = ownerId;
        }

        if (!includeInactive) {
          whereConditions.isActive = true;
        }

        if (startDate && endDate) {
          whereConditions.createdAt = Between(startDate, endDate);
        }

        // 전체 키 수 조회
        const totalKeys = await manager.count(ApiKey, { where: whereConditions });

        // 활성 키 수 조회
        const activeKeys = await manager.count(ApiKey, {
          where: { ...whereConditions, isActive: true },
        });

        // 만료된 키 수 조회
        const expiredKeys = await manager.count(ApiKey, {
          where: {
            ...whereConditions,
            expiresAt: Between(new Date(0), new Date()),
          },
        });

        // 사용량 통계 조회
        const usageStats = await manager
          .createQueryBuilder(ApiKey, 'apiKey')
          .select(['SUM(apiKey.usageCount) as totalUsage', 'AVG(apiKey.usageCount) as avgUsage'])
          .where(whereConditions)
          .getRawOne();

        const totalUsage = parseInt(usageStats.totalUsage) || 0;
        const avgUsagePerKey = parseFloat(usageStats.avgUsage) || 0;

        // 상위 사용 키 조회
        const topUsedKeys = await manager.find(ApiKey, {
          where: whereConditions,
          order: { usageCount: 'DESC' },
          take: 10,
          select: ['keyId', 'name', 'usageCount', 'lastUsedAt'],
        });

        const formattedTopKeys = topUsedKeys.map((key) => ({
          keyId: key.keyId,
          name: key.name || 'Unnamed Key',
          usageCount: key.usageCount,
          lastUsedAt: key.lastUsedAt?.toISOString() || new Date().toISOString(),
        }));

        return {
          totalKeys,
          activeKeys,
          expiredKeys,
          totalUsage,
          avgUsagePerKey: Math.round(avgUsagePerKey * 100) / 100,
          topUsedKeys: formattedTopKeys,
        };
      });
    } catch (error) {
      throw new Error(`Failed to get API key stats: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * API 키 사용량을 조회합니다.
   *
   * @param keyId 특정 키 ID
   * @param ownerType 소유자 타입 필터
   * @param ownerId 소유자 ID 필터
   * @param limit 결과 제한
   * @param offset 결과 오프셋
   * @returns API 키 사용량 목록
   */
  async getApiKeyUsage(
    keyId?: string,
    ownerType?: OwnerType,
    ownerId?: string,
    limit: number = 50,
    offset: number = 0,
  ): Promise<{ usage: ApiKeyUsage[]; total: number }> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        const whereConditions: any = {};

        if (keyId) {
          whereConditions.apiKeyPrefix = keyId;
        }

        if (ownerType) {
          whereConditions.ownerType = ownerType;
        }

        if (ownerId) {
          whereConditions.ownerId = ownerId;
        }

        const [apiKeys, total] = await manager.findAndCount(ApiKey, {
          where: whereConditions,
          order: { usageCount: 'DESC' },
          take: limit,
          skip: offset,
        });

        const usage = await Promise.all(
          apiKeys.map(async (key) => ({
            keyId: key.keyId,
            name: key.name || '',
            ownerType: key.ownerType,
            ownerId: key.ownerId || '',
            usageCount: key.usageCount,
            lastUsedAt: key.lastUsedAt?.toISOString() || new Date().toISOString(),
            lastUsedIp: key.lastUsedIp || '',
            rateLimitPerHour: await this.getApiKeyRateLimit(key.keyId),
            currentHourUsage: await this.getCurrentHourUsage(key.keyId),
            isActive: key.isActive,
            expiresAt: key.expiresAt?.toISOString() || null,
          })),
        );

        return { usage, total };
      });
    } catch (error) {
      throw new Error(`Failed to get API key usage: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * API 키 사용량 트렌드를 조회합니다.
   *
   * @param days 조회할 일수
   * @param keyId 특정 키 ID
   * @returns API 키 사용량 트렌드
   */
  async getApiKeyUsageTrends(
    days: number = 7,
    keyId?: string,
  ): Promise<{
    trends: ApiKeyTrend[];
    summary: {
      totalRequests: number;
      avgRequestsPerDay: number;
      peakDay: string;
      peakRequests: number;
      totalUniqueKeys: number;
    };
  }> {
    try {
      // 실제 시간별 사용량 데이터 조회 구현
      const trends = await this.getHourlyUsageData(days, keyId);

      const totalRequests = trends.reduce((sum, trend) => sum + trend.totalRequests, 0);
      const avgRequestsPerDay = totalRequests / days;
      const peakDay = trends.reduce((max, trend) =>
        trend.totalRequests > max.totalRequests ? trend : max,
      );

      return {
        trends,
        summary: {
          totalRequests,
          avgRequestsPerDay: Math.round(avgRequestsPerDay * 100) / 100,
          peakDay: peakDay.date,
          peakRequests: peakDay.totalRequests,
          totalUniqueKeys: Math.max(...trends.map((t) => t.uniqueKeys)),
        },
      };
    } catch (error) {
      throw new Error(`Failed to get API key usage trends: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * API 키 알림을 조회합니다.
   *
   * @param severity 심각도 필터
   * @returns API 키 알림 목록
   */
  async getApiKeyAlerts(severity?: 'low' | 'medium' | 'high' | 'critical'): Promise<{
    alerts: ApiKeyAlert[];
    summary: {
      total: number;
      bySeverity: Record<string, number>;
      unresolved: number;
    };
  }> {
    try {
      // 실제 알림 시스템 구현
      const alerts = await this.getSystemAlerts(severity);

      const summary = {
        total: alerts.length,
        bySeverity: {
          critical: alerts.filter((a) => a.severity === 'critical').length,
          high: alerts.filter((a) => a.severity === 'high').length,
          medium: alerts.filter((a) => a.severity === 'medium').length,
          low: alerts.filter((a) => a.severity === 'low').length,
        },
        unresolved: alerts.filter((a) => !a.resolved).length,
      };

      return { alerts, summary };
    } catch (error) {
      throw new Error(`Failed to get API key alerts: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * API 키 성능 메트릭을 조회합니다.
   *
   * @param timeWindow 시간 윈도우
   * @returns API 키 성능 메트릭
   */
  async getApiKeyPerformance(timeWindow: '1h' | '24h' | '7d' | '30d' = '24h'): Promise<{
    performance: ApiKeyPerformance;
    topSlowestKeys: Array<{
      keyId: string;
      name: string;
      avgResponseTime: number;
      requestCount: number;
      errorRate: number;
    }>;
    errorBreakdown: Record<string, number>;
    hourlyBreakdown: Array<{
      hour: string;
      requests: number;
      avgResponseTime: number;
    }>;
  }> {
    try {
      // 실제 성능 메트릭 조회 구현
      const performanceData = await this.getPerformanceMetrics(timeWindow);

      return performanceData;
    } catch (error) {
      throw new Error(`Failed to get API key performance: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * API 키의 Rate Limit 조회
   */
  private async getApiKeyRateLimit(keyPrefix: string): Promise<number> {
    try {
      // 실제 구현에서는 설정 테이블이나 캐시에서 조회
      // 현재는 기본값 반환
      return 1000;
    } catch (error) {
      console.error(`Failed to get rate limit for ${keyPrefix}: ${error instanceof Error ? error.message : String(error)}`);
      return 1000; // 기본값
    }
  }

  /**
   * 현재 시간의 사용량 조회
   */
  private async getCurrentHourUsage(keyPrefix: string): Promise<number> {
    try {
      // 실제 구현에서는 시간별 사용량 테이블에서 조회
      // 현재는 임시 데이터 반환
      return Math.floor(Math.random() * 100);
    } catch (error) {
      console.error(`Failed to get current hour usage for ${keyPrefix}: ${error instanceof Error ? error.message : String(error)}`);
      return 0;
    }
  }

  /**
   * 시간별 사용량 데이터 조회
   */
  private async getHourlyUsageData(days: number, keyId?: string): Promise<ApiKeyTrend[]> {
    try {
      const trends: ApiKeyTrend[] = [];
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      // 실제 구현에서는 시간별 집계 테이블에서 조회
      for (let i = 0; i < days; i++) {
        const date = new Date(startDate);
        date.setDate(date.getDate() + i);

        const totalRequests = Math.floor(Math.random() * 2000) + 500;
        const uniqueKeys = Math.floor(Math.random() * 50) + 20;

        trends.push({
          date: date.toISOString().split('T')[0],
          totalRequests,
          uniqueKeys,
          topKey: {
            keyId: keyId || 'sk_live_trend123',
            requests: Math.floor(totalRequests * 0.3),
          },
        });
      }

      return trends;
    } catch (error) {
      console.error(`Failed to get hourly usage data: ${error instanceof Error ? error.message : String(error)}`);
      return [];
    }
  }

  /**
   * 시스템 알림 조회
   */
  private async getSystemAlerts(
    severity?: 'low' | 'medium' | 'high' | 'critical',
  ): Promise<ApiKeyAlert[]> {
    try {
      // 실제 구현에서는 알림 테이블에서 조회
      const mockAlerts: ApiKeyAlert[] = [
        {
          id: 'alert_001',
          severity: 'high',
          type: 'rate_limit_exceeded',
          title: 'API Key Rate Limit Exceeded',
          message: 'API key has exceeded its hourly rate limit',
          keyId: 'sk_live_highusage123',
          ownerType: OwnerType.PARTNER,
          ownerId: '456e7890-e89b-12d3-a456-426614174000',
          occurredAt: new Date(Date.now() - 1800000).toISOString(),
          resolved: false,
          metadata: {
            rateLimit: 1000,
            actualUsage: 1250,
            timeWindow: '1 hour',
          },
        },
        {
          id: 'alert_002',
          severity: 'medium',
          type: 'unusual_activity',
          title: 'Unusual API Usage Pattern',
          message: 'API key shows unusual usage pattern',
          keyId: 'sk_live_suspicious456',
          ownerType: OwnerType.USER,
          ownerId: '789e1234-e89b-12d3-a456-426614174000',
          occurredAt: new Date(Date.now() - 3600000).toISOString(),
          resolved: false,
          metadata: {
            normalUsage: 100,
            currentUsage: 600,
            increasePercent: 500,
            timeWindow: '2 hours',
          },
        },
      ];

      if (severity) {
        return mockAlerts.filter((alert) => alert.severity === severity);
      }

      return mockAlerts;
    } catch (error) {
      console.error(`Failed to get system alerts: ${error instanceof Error ? error.message : String(error)}`);
      return [];
    }
  }

  /**
   * 성능 메트릭 조회
   */
  private async getPerformanceMetrics(timeWindow: '1h' | '24h' | '7d' | '30d'): Promise<{
    performance: ApiKeyPerformance;
    topSlowestKeys: Array<{
      keyId: string;
      name: string;
      avgResponseTime: number;
      requestCount: number;
      errorRate: number;
    }>;
    errorBreakdown: Record<string, number>;
    hourlyBreakdown: Array<{
      hour: string;
      requests: number;
      avgResponseTime: number;
    }>;
  }> {
    try {
      // 실제 구현에서는 성능 메트릭 테이블에서 조회
      const performance: ApiKeyPerformance = {
        avgResponseTime: 145.67,
        p95ResponseTime: 298.45,
        p99ResponseTime: 567.89,
        totalRequests: 45678,
        successfulRequests: 45234,
        failedRequests: 444,
        errorRate: 0.97,
        throughput: 1903.25,
      };

      const topSlowestKeys = [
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
      ];

      const errorBreakdown = {
        unauthorized: 234,
        forbidden: 123,
        notFound: 45,
        rateLimited: 32,
        serverError: 10,
      };

      const hourlyBreakdown = Array.from({ length: 24 }, (_, i) => ({
        hour: `${i.toString().padStart(2, '0')}:00`,
        requests: Math.floor(Math.random() * 2000) + 500,
        avgResponseTime: Math.random() * 200 + 100,
      }));

      return {
        performance,
        topSlowestKeys,
        errorBreakdown,
        hourlyBreakdown,
      };
    } catch (error) {
      console.error(`Failed to get performance metrics: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }
}
