import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR, APP_FILTER, APP_GUARD } from '@nestjs/core';
import { PartnerController } from './partner/partner.controller';
import { AdminController } from './admin/admin.controller';
import { AuthController } from './auth/auth.controller';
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

@Module({
  imports: [
    CommonConfigModule.register({
      envFilePath: ['.env.development', '.env.production'],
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
    AuthController,
    CameraController,
    MediaController,
    QueueController,
  ],
  providers: [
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
