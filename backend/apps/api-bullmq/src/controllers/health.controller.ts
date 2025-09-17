import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ResponseUtil, RateLimit, RateLimitOptions } from '../libs/mock-common';

/**
 * Health Controller
 *
 * @description
 * - BullMQ 서비스 헬스체크 엔드포인트
 * - 서비스 상태 모니터링
 * - 메트릭 정보 제공
 */
@ApiTags('Health')
@Controller('health')
export class HealthController {
  /**
   * 기본 헬스체크
   */
  @Get()
  @ApiOperation({ summary: '기본 헬스체크' })
  @ApiResponse({ status: 200, description: '서비스 정상 상태' })
  @RateLimit(RateLimitOptions.LENIENT)
  async check() {
    const healthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'api-bullmq',
      version: '1.0.0',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      environment: (process as any).env.NODE_ENV || 'development',
    };

    return ResponseUtil.success(healthStatus, '헬스체크 성공');
  }

  /**
   * 상세 헬스체크
   */
  @Get('detailed')
  @ApiOperation({ summary: '상세 헬스체크' })
  @ApiResponse({ status: 200, description: '상세 헬스 정보' })
  @RateLimit(RateLimitOptions.DEFAULT)
  async detailed() {
    const detailedHealth = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'api-bullmq',
      version: '1.0.0',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      environment: (process as any).env.NODE_ENV || 'development',
      checks: {
        redis: 'healthy', // 실제 구현에서는 Redis 연결 확인
        database: 'healthy', // 실제 구현에서는 DB 연결 확인
        queue: 'healthy', // 실제 구현에서는 큐 상태 확인
      },
    };

    return ResponseUtil.success(detailedHealth, '상세 헬스체크 성공');
  }

  /**
   * 메트릭 정보
   */
  @Get('metrics')
  @ApiOperation({ summary: '메트릭 정보' })
  @ApiResponse({ status: 200, description: '메트릭 정보' })
  @RateLimit(RateLimitOptions.DEFAULT)
  async metrics() {
    const metrics = {
      system: {
        memory: process.memoryUsage(),
        cpu: process.cpuUsage(),
        uptime: process.uptime(),
        pid: process.pid,
        platform: process.platform,
        nodeVersion: process.version,
      },
      queue: {
        // 실제 구현에서는 큐 메트릭 정보 추가
        activeJobs: 0,
        completedJobs: 0,
        failedJobs: 0,
        waitingJobs: 0,
      },
      timestamp: new Date().toISOString(),
    };

    return ResponseUtil.success(metrics, '메트릭 조회 성공');
  }
}
