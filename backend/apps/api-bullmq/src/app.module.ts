import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';

// Common Libraries
import {
  DatabaseModule,
  CommonLoggerModule,
  AuthModule as CommonAuthModule,
  AppConfigModule,
} from './libs/mock-common';
import { BullmqExceptionFilter } from './filters/bullmq-exception.filter';
import { LoggingInterceptor } from './interceptors/logging.interceptor';
import bullmqConfig, { bullmqValidationSchema } from './config/bullmq.config';

// Entities
import {
  Channel,
  RecordingReservation,
  ReservationLog,
  QueueSettings,
  JobMetadata,
  QueueStatistics,
} from '@libs/entities/bullmq-service';

// Controllers
import { QueueController } from './controllers/queue.controller';
import { QueueGrpcController } from './controllers/queue-grpc.controller';
import { QueueManagementController } from './controllers/queue-management.controller';
import { HealthController } from './controllers/health.controller';

// Services
import { QueueService } from './services/queue.service';
import { ReservationService } from './services/reservation.service';
import { ChannelService } from './services/channel.service';
import { QueueSettingsService } from './services/queue-settings.service';
import { JobMetadataService } from './services/job-metadata.service';
import { QueueStatisticsService } from './services/queue-statistics.service';

// Modules
import { QueueModule } from './modules/queue.module';

@Module({
  imports: [
    // Configuration with validation
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env.development', '.env.common', '.env'],
      validationSchema: bullmqValidationSchema,
      load: [bullmqConfig],
    }),

    // 공통 설정 모듈
    AppConfigModule,

    // 공통 로거 모듈
    CommonLoggerModule,

    // 공통 인증 모듈
    CommonAuthModule,

    // 공통 데이터베이스 모듈
    DatabaseModule,
    TypeOrmModule.forFeature([
      Channel,
      RecordingReservation,
      ReservationLog,
      QueueSettings,
      JobMetadata,
      QueueStatistics,
    ]),

    // BullMQ
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        connection: configService.get('bullmq.redis'),
        defaultJobOptions: configService.get('bullmq.queue.defaultJobOptions'),
      }),
      inject: [ConfigService],
    }),

    // Queue Module
    QueueModule,
  ],
  controllers: [
    QueueController, // HTTP API (API Gateway용)
    QueueGrpcController, // gRPC API (내부 서비스용)
    QueueManagementController, // 큐 관리 API
    HealthController, // 헬스체크 API
  ],
  providers: [
    // Service Providers
    QueueService,
    ReservationService,
    ChannelService,
    QueueSettingsService,
    JobMetadataService,
    QueueStatisticsService,

    // Common Providers
    {
      provide: APP_FILTER,
      useClass: BullmqExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
  ],
})
export class AppModule {}
