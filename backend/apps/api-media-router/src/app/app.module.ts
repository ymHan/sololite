import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ApiKeyModule } from '@libs/shared';
import { SagaModule, SagaOrchestrator } from '@libs/saga';
import { GrpcServerModule } from '@libs/grpc';
import { MediaRouterDatabaseModule } from '@libs/database/media-router-database.module';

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
    }),
    ApiKeyModule, // API 키 인증 모듈
    SagaModule, // Saga 패턴 모듈
    GrpcServerModule, // gRPC 서버 모듈
    MediaRouterDatabaseModule, // 데이터베이스 모듈
  ],
  controllers: [
    MediaRouterController,
    StreamController,
    HealthController,
    MediaRouterGrpcController,
  ],
  providers: [MediaRouterService, StreamService, MediaRouterSagaService, SagaOrchestrator],
  exports: [MediaRouterService, StreamService, MediaRouterSagaService],
})
export class AppModule {}
