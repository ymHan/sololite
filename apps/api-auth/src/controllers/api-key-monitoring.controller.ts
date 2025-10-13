import { Controller, Get, Query, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiSecurity } from '@nestjs/swagger';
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

@ApiTags('API 키 모니터링 (Monitoring)')
@ApiSecurity('api-key')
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
  @ApiOperation({ 
    summary: 'API 키 통계 조회',
    description: `API 키 사용 통계를 조회합니다 (시스템 관리자 전용).
    
**통계 정보:**
- 전체 API 키 수 (활성/비활성)
- 소유자 타입별 분포
- 만료 예정 키 목록
- 사용량 상위 키

**필터링:**
- 소유자 타입/ID별 필터
- 날짜 범위 지정
- 비활성 키 포함 여부`
  })
  @ApiQuery({ name: 'ownerType', required: false, enum: ['SYSTEM', 'ADMIN', 'USER', 'PARTNER'] })
  @ApiQuery({ name: 'ownerId', required: false, type: String })
  @ApiQuery({ name: 'startDate', required: false, type: String, example: '2025-01-01', description: 'ISO 날짜 형식' })
  @ApiQuery({ name: 'endDate', required: false, type: String, example: '2025-12-31', description: 'ISO 날짜 형식' })
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean })
  @ApiResponse({ status: 200, description: '통계 조회 성공' })
  @ApiResponse({ status: 403, description: '권한 없음 (SYSTEM 권한 필요)' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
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
  @ApiOperation({ 
    summary: 'API 키 사용량 상세 조회',
    description: `API 키별 사용량 상세 내역을 조회합니다.
    
**조회 정보:**
- 시간별 사용 횟수
- 엔드포인트별 사용 통계
- 성공/실패율
- 평균 응답 시간`
  })
  @ApiQuery({ name: 'keyId', required: false, type: String })
  @ApiQuery({ name: 'ownerType', required: false, enum: ['SYSTEM', 'ADMIN', 'USER', 'PARTNER'] })
  @ApiQuery({ name: 'ownerId', required: false, type: String })
  @ApiQuery({ name: 'days', required: false, type: Number, example: 7, description: '최근 N일' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 50 })
  @ApiQuery({ name: 'offset', required: false, type: Number, example: 0 })
  @ApiResponse({ status: 200, description: '사용량 조회 성공' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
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
  @ApiOperation({ 
    summary: 'API 키 사용량 트렌드 분석',
    description: `시간대별 API 키 사용량 트렌드를 분석합니다.
    
**트렌드 데이터:**
- 일별/시간별 사용량 그래프 데이터
- 증가/감소 추세
- 피크 시간대 분석
- 비정상 패턴 감지`
  })
  @ApiQuery({ name: 'days', required: false, type: Number, example: 7, description: '분석 기간 (기본: 7일)' })
  @ApiQuery({ name: 'keyId', required: false, type: String, description: '특정 키만 분석 (선택)' })
  @ApiResponse({ status: 200, description: '트렌드 조회 성공' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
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
  @ApiOperation({ 
    summary: 'API 키 보안 알림 조회',
    description: `API 키 관련 보안 알림 및 경고를 조회합니다.
    
**알림 유형:**
- 만료 임박 (30일 이내)
- 비정상 사용 패턴 감지
- Rate Limit 초과
- 권한 없는 스코프 접근 시도

**심각도 레벨:**
- LOW: 정보성 알림
- MEDIUM: 주의 필요
- HIGH: 즉시 확인 필요
- CRITICAL: 긴급 조치 필요`
  })
  @ApiQuery({ name: 'severity', required: false, enum: ['low', 'medium', 'high', 'critical'], description: '심각도 필터' })
  @ApiResponse({ status: 200, description: '알림 조회 성공' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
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
  @ApiOperation({ 
    summary: 'API 키 성능 메트릭',
    description: `API 키별 성능 메트릭을 조회합니다.
    
**성능 지표:**
- 평균 응답 시간
- 성공률 / 실패율
- 가장 느린 엔드포인트 TOP 10
- 시간대별 에러 분포

**시간 윈도우:**
- 1h: 최근 1시간
- 24h: 최근 24시간
- 7d: 최근 7일
- 30d: 최근 30일`
  })
  @ApiQuery({ name: 'timeWindow', required: false, enum: ['1h', '24h', '7d', '30d'], description: '분석 시간 범위 (기본: 24h)' })
  @ApiResponse({ status: 200, description: '성능 메트릭 조회 성공' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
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
