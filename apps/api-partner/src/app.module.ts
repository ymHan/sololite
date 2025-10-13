import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

// libs 공통 라이브러리 import
import { redisConfig, jwtConfig, envValidation } from '@libs/config';
import { LoggerModule, ApiKeyModule } from '@libs/shared';
import { GrpcModule, GrpcServerModule } from '@libs/grpc';
import { PartnerDatabaseModule } from '@libs/database';

// 로컬 모듈들
import { PartnerModule } from './modules/partner.module';

@Module({
  imports: [
    // 환경 변수 설정
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.production', '.env.local'],
      load: [redisConfig, jwtConfig],
      validationSchema: envValidation,
    }),

    // 공통 라이브러리 모듈들 (libs 활용)
    LoggerModule, // Winston 로거
    GrpcModule, // gRPC 클라이언트 설정
    GrpcServerModule, // gRPC 서버 설정
    PartnerDatabaseModule, // partner_service 데이터베이스 연결
    ApiKeyModule, // API 키 인증 모듈

    // 비즈니스 모듈들
    PartnerModule, // Partner 비즈니스 로직
  ],
})
export class AppModule {}
