import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ApiKeyModule } from '../../../libs/shared';
import { GrpcModule } from '../../../libs/grpc';

// 로컬 모듈들
import { AuthProxyController } from './controllers/auth-proxy.controller';
import { PartnerProxyController } from './controllers/partner-proxy.controller';
import { AdminProxyController } from './controllers/admin-proxy.controller';
import { BullMQProxyController } from './controllers/bullmq-proxy.controller';
import { CameraProxyController } from './controllers/camera-proxy.controller';
import { WzaMonitorProxyController } from './controllers/wza-monitor-proxy.controller';
import { MediaRouterProxyController } from './controllers/media-router-proxy.controller';
import { HealthController } from './controllers/health.controller';
import { ServiceRegistryService } from './services/service-registry.service';
import { GatewayService } from './services/gateway.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ApiKeyModule, // API 키 인증 모듈
    GrpcModule, // gRPC 클라이언트 모듈
  ],
  controllers: [
    AuthProxyController, 
    PartnerProxyController, 
    AdminProxyController, 
    BullMQProxyController, 
    CameraProxyController, 
    WzaMonitorProxyController,
    MediaRouterProxyController,
    HealthController
  ],
  providers: [
    ServiceRegistryService,
    GatewayService,
  ],
  exports: [ServiceRegistryService, GatewayService],
})
export class AppModule {}