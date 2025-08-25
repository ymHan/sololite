import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR, APP_FILTER, APP_GUARD } from '@nestjs/core';
import { PartnerController } from './partner/partner.controller';
import { AdminController } from './admin/admin.controller';
import { CameraController } from './camera/camera.controller';
import { MediaController } from './media/media.controller';
import { QueueController } from './queue/queue.controller';
import { GrpcClientFactoryModule } from '@libs/grpc/client-factory.module';
import { 
  CommonLoggerModule, 
  LoggingInterceptor, 
  AllExceptionsFilter 
} from '@logger/index';
import { CommonConfigModule, makeServerJoi } from '@common/config';
import { PartnerAuthGuard } from './guards/partner-auth.guard';

@Module({
  imports: [
    CommonConfigModule.register({
      envFilePath: [
        'apps/api-gateway/.env',              // 1순위: 서비스별 고유 설정
        '.env.development',                   // 2순위: 개발 환경 공통 설정
        '.env.production',                    // 3순위: 프로덕션 환경 공통 설정
        '.env.common'                         // 4순위: 모든 환경 공통 설정
      ],
      validationSchema: makeServerJoi(),
      load: [],
      isGlobal: true,
    }),
    CommonLoggerModule, 
    GrpcClientFactoryModule
  ],
  controllers: [
    PartnerController,
    AdminController,
    CameraController,
    MediaController,
    QueueController,
  ],
  providers: [
    // 전역 인증 가드 (우선순위 높음)
    {
      provide: APP_GUARD,
      useClass: PartnerAuthGuard,
    },
    // 전역 로깅 인터셉터
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    // 전역 예외 필터
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}
