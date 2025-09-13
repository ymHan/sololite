import { Module } from '@nestjs/common';
import { GatewayController } from '../controllers/gateway.controller';
import { GatewayService } from '../services/gateway.service';

/**
 * Gateway Module
 * 
 * @description
 * - 게이트웨이의 메인 컨트롤러와 서비스
 * - API 라우팅 및 서비스 디스커버리
 * - 로드밸런싱 및 헬스체크
 */
@Module({
  controllers: [GatewayController],
  providers: [GatewayService],
  exports: [GatewayService],
})
export class GatewayModule {}
