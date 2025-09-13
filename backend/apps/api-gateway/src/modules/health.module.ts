import { Module } from '@nestjs/common';
import { HealthController } from '../controllers/health.controller';
import { HealthService } from '../services/health.service';
import { GatewayService } from '../services/gateway.service';

/**
 * Health Module
 * 
 * @description
 * - 헬스체크 관련 컨트롤러와 서비스
 * - 서비스 상태 모니터링
 * - 시스템 메트릭 제공
 */
@Module({
  controllers: [HealthController],
  providers: [HealthService, GatewayService],
  exports: [HealthService],
})
export class HealthModule {}
