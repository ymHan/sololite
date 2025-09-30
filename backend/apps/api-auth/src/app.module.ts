import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

/**
 * API Authentication Service 메인 모듈
 * 
 * 인증 서비스의 모든 기능을 통합하는 루트 모듈입니다.
 * libs 공통 라이브러리를 활용하여 중복 코드를 최소화하고 일관성을 보장합니다.
 * 
 * 주요 기능:
 * - 사용자 인증 및 세션 관리
 * - API 키 관리 및 모니터링
 * - JWT 토큰 처리
 * - Saga 패턴을 통한 분산 트랜잭션 관리
 * - gRPC 및 HTTP API 제공
 */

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
      envFilePath: ['.env.local', '.env.production'],
      load: [redisConfig, jwtConfig],
      validationSchema: envValidation,
    }),

    // 공통 라이브러리 모듈들 (libs 활용)
    LoggerModule, // Winston 로거
    GrpcModule, // gRPC 클라이언트 설정
    GrpcServerModule, // gRPC 서버 설정
    AuthDatabaseModule, // auth_service 데이터베이스 연결
    LibAuthModule, // JWT 인증 모듈
    SagaModule, // Saga 패턴 (로그인 프로세스)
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
