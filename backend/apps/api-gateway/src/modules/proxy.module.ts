import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ProxyController } from '../controllers/proxy.controller';
import { ProxyService } from '../services/proxy.service';

/**
 * Proxy Module
 * 
 * @description
 * - 백엔드 서비스로의 요청 프록시
 * - 라우팅 규칙에 따른 요청 분배
 * - 응답 캐싱 및 로드밸런싱
 */
@Module({
  imports: [
    HttpModule.register({
      timeout: 30000,
      maxRedirects: 5,
    }),
  ],
  controllers: [ProxyController],
  providers: [ProxyService],
  exports: [ProxyService],
})
export class ProxyModule {}
