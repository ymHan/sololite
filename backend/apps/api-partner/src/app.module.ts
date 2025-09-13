import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';

// Common Libraries
import { DatabaseModule } from '@libs/common/database/database.module';
import { CommonLoggerModule, AllExceptionsFilter, LoggingInterceptor } from '@libs/common/logger';
import { AuthModule } from '@libs/common/auth';

// Partner Service Configuration
import partnerConfig, { partnerValidationSchema } from './config/partner.config';

// Partner Service Entities
import { 
  Partner, 
  PartnerSetting, 
  PartnerPermission, 
  PartnerUsage, 
  PartnerAuditLog 
} from '@libs/entities/partner-service';

// Partner Service Modules
import { PartnerModule } from './modules/partner.module';
import { PartnerSettingModule } from './modules/partner-setting.module';
import { PartnerPermissionModule } from './modules/partner-permission.module';
import { PartnerUsageModule } from './modules/partner-usage.module';
import { PartnerAuditLogModule } from './modules/partner-audit-log.module';

// Partner Service Controllers
import { PartnerController } from './controllers/partner.controller';
import { PartnerGrpcController } from './controllers/partner-grpc.controller';

// Partner Service Filters
import { PartnerExceptionFilter } from './filters/partner-exception.filter';

/**
 * Partner Service App Module
 * 
 * @description
 * - 파트너 서비스의 메인 모듈
 * - 모든 하위 모듈과 설정을 통합
 * - 완전한 MSA 아키텍처를 위한 독립적인 서비스 구조
 */
@Module({
  imports: [
    // 환경 설정
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      validationSchema: partnerValidationSchema,
      load: [partnerConfig],
    }),

    // 데이터베이스 모듈
    DatabaseModule,

    // TypeORM 엔티티 등록
    TypeOrmModule.forFeature([
      Partner,
      PartnerSetting,
      PartnerPermission,
      PartnerUsage,
      PartnerAuditLog,
    ]),

    // 공통 모듈
    AuthModule,                    // JWT 인증
    CommonLoggerModule,            // 로깅

    // 파트너 서비스 모듈
    PartnerModule,
    PartnerSettingModule,
    PartnerPermissionModule,
    PartnerUsageModule,
    PartnerAuditLogModule,
  ],
  controllers: [
    PartnerController,           // HTTP API 컨트롤러
    PartnerGrpcController,      // gRPC 컨트롤러
  ],
  providers: [
    // 전역 예외 필터
    {
      provide: APP_FILTER,
      useClass: PartnerExceptionFilter,
    },
    // 전역 로깅 인터셉터
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
  ],
})
export class AppModule {}
