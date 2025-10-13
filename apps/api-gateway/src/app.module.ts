import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envValidation } from '@libs/config';
import { GrpcModule } from '../../../libs/grpc';

// 로컬 모듈들
import { AuthProxyController } from './controllers/auth-proxy.controller';
import { PartnerProxyController } from './controllers/partner-proxy.controller';
import { AdminProxyController } from './controllers/admin-proxy.controller';
import { BullMQProxyController } from './controllers/bullmq-proxy.controller';
import { CameraProxyController } from './controllers/camera-proxy.controller';
import { WzaMonitorProxyController } from './controllers/wza-monitor-proxy.controller';
import { MediaRouterProxyController } from './controllers/media-router-proxy.controller';
import { FileUploadProxyController } from './controllers/file-upload-proxy.controller';
import { HealthController } from './controllers/health.controller';
import { VersionController } from './controllers/version.controller';
import { AuthGuideController } from './controllers/auth-guide.controller';
import { PostmanController } from './controllers/postman.controller';
import { SdkController } from './controllers/sdk.controller';
import { CircuitBreakerController } from './controllers/circuit-breaker.controller';
import { ServiceRegistryService } from './services/service-registry.service';
import { GatewayService } from './services/gateway.service';
import { PostmanCollectionService } from './services/postman-collection.service';
import { SdkGenerationService } from './services/sdk-generation.service';
import { CircuitBreakerService } from '@libs/common/circuit-breaker/circuit-breaker.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.production', '.env.local'],
      validationSchema: envValidation,
    }),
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
    FileUploadProxyController,
    HealthController,
    VersionController,
    AuthGuideController,
    PostmanController,
    SdkController,
    CircuitBreakerController,
  ],
  providers: [
    ServiceRegistryService,
    GatewayService,
    PostmanCollectionService,
    SdkGenerationService,
    CircuitBreakerService,
  ],
  exports: [ServiceRegistryService, GatewayService, CircuitBreakerService],
})
export class AppModule {}
