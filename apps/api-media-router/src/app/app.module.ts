import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envValidation } from '@libs/config';
import { ApiKeyModule } from '@libs/shared';
import { SagaModule, SagaOrchestrator } from '@libs/saga';
import { GrpcServerModule } from '@libs/grpc';
import { SecurityModule } from '@libs/common/security';

// 로컬 모듈들
import { MediaRouterController } from '../controllers/media-router.controller';
import { StreamController } from '../controllers/stream.controller';
import { HealthController } from '../controllers/health.controller';
import { MediaRouterGrpcController } from '../controllers/media-router-grpc.controller';
import { MediaRouterService } from '../services/media-router.service';
import { StreamService } from '../services/stream.service';
import { MediaRouterSagaService } from '../services/media-router-saga.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.production', '.env.local'],
      validationSchema: envValidation,
    }),
    ApiKeyModule, // API 키 인증 모듈
    SagaModule, // Saga 패턴 모듈
    GrpcServerModule, // gRPC 서버 모듈
    SecurityModule, // Rate Limiting 및 보안 기능
  ],
  controllers: [
    MediaRouterController,
    StreamController,
    HealthController,
  ],
  providers: [
    MediaRouterService,
    StreamService,
    MediaRouterSagaService,
    SagaOrchestrator,
    MediaRouterGrpcController,
  ],
  exports: [MediaRouterService, StreamService, MediaRouterSagaService],
})
export class AppModule {}
