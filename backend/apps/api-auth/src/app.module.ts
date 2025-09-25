import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

// libs 공통 라이브러리 import
import { redisConfig, jwtConfig, envValidation } from '@libs/config';
import { AuthModule as LibAuthModule, JwtStrategy } from '@libs/auth';
import { AuthDatabaseModule } from '@libs/database';
import {
  SagaModule,
  SagaOrchestrator,
  ReadWriteSplitService as SagaReadWriteSplit,
} from '@libs/saga';
import { LoggerModule, ApiKeyModule } from '@libs/shared';
import { GrpcModule, GrpcServerModule } from '@libs/grpc';

// 로컬 모듈들
import { AuthController } from './controllers/auth.controller';
import { ApiKeyController } from './controllers/api-key.controller';
import { ApiKeyMonitoringController } from './controllers/api-key-monitoring.controller';
import { HealthController } from './controllers/health.controller';
import { AuthService } from './services/auth.service';
import { UserService } from './services/user.service';
import { SessionService } from './services/session.service';
import { ApiKeyService } from './services/api-key.service';
import { ApiKeyMonitoringService } from './services/api-key-monitoring.service';

@Module({
  imports: [
    // 환경 변수 설정
    ConfigModule.forRoot({
      isGlobal: true,
      load: [redisConfig, jwtConfig],
      validationSchema: envValidation,
    }),

    // 공통 라이브러리 모듈들 (libs 활용)
    LoggerModule, // Winston 로거
    GrpcModule, // gRPC 클라이언트 설정
    GrpcServerModule, // gRPC 서버 설정
    AuthDatabaseModule, // auth_service 데이터베이스 연결
    LibAuthModule, // JWT 인증 모듈
    SagaModule, // Saga 패턴 (읽기/쓰기 분리)
    ApiKeyModule, // API 키 인증 모듈
  ],
  controllers: [AuthController, ApiKeyController, ApiKeyMonitoringController, HealthController],
  providers: [
    AuthService,
    UserService,
    SessionService,
    ApiKeyService,
    ApiKeyMonitoringService,
    // libs에서 제공하는 서비스들
    SagaOrchestrator,
    SagaReadWriteSplit,
    JwtStrategy,
  ],
  exports: [AuthService, UserService, SessionService],
})
export class AppModule {}
