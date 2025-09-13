import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { 
  ResponseUtil,
  RateLimit,
  RateLimitOptions 
} from '@libs/common';
import { HealthService } from '../services/health.service';

/**
 * Health Controller
 * 
 * @description
 * - 시스템 헬스체크 엔드포인트
 * - 서비스 상태 확인
 * - 메트릭 정보 제공
 */
@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  /**
   * 기본 헬스체크
   */
  @Get()
  @ApiOperation({ summary: '기본 헬스체크' })
  @ApiResponse({ status: 200, description: '서비스 정상 상태' })
  @RateLimit(RateLimitOptions.LENIENT)
  async check() {
    const healthStatus = await this.healthService.getHealthStatus();
    return ResponseUtil.success(healthStatus, '헬스체크 성공');
  }

  /**
   * 상세 헬스체크 (모든 서비스 포함)
   */
  @Get('detailed')
  @ApiOperation({ summary: '상세 헬스체크' })
  @ApiResponse({ status: 200, description: '상세 헬스 정보' })
  @RateLimit(RateLimitOptions.DEFAULT)
  async detailed() {
    const detailedHealth = await this.healthService.getDetailedHealthStatus();
    return ResponseUtil.success(detailedHealth, '상세 헬스체크 성공');
  }

  /**
   * 서비스별 헬스체크
   */
  @Get('services')
  @ApiOperation({ summary: '서비스별 헬스체크' })
  @ApiResponse({ status: 200, description: '서비스별 헬스 정보' })
  @RateLimit(RateLimitOptions.DEFAULT)
  async services() {
    const servicesHealth = await this.healthService.getServicesHealthStatus();
    return ResponseUtil.success(servicesHealth, '서비스별 헬스체크 성공');
  }

  /**
   * 시스템 메트릭
   */
  @Get('metrics')
  @ApiOperation({ summary: '시스템 메트릭' })
  @ApiResponse({ status: 200, description: '시스템 메트릭 정보' })
  @RateLimit(RateLimitOptions.DEFAULT)
  async metrics() {
    const systemMetrics = await this.healthService.getSystemMetrics();
    return ResponseUtil.success(systemMetrics, '시스템 메트릭 조회 성공');
  }
}
