import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';

// Common Libraries
// import { DatabaseModule } from '../../../../libs/common/database/database.module';  // 경로 문제로 임시 비활성화
import { BullmqExceptionFilter } from './filters/bullmq-exception.filter';
import bullmqConfig, { bullmqValidationSchema } from './config/bullmq.config';

// Entities (경로 문제로 임시 비활성화)
// import { Channel, RecordingReservation, ReservationLog } from '../../../../libs/entities/bullmq-service';

// Controllers
import { QueueController } from './controllers/queue.controller';
import { QueueGrpcController } from './controllers/queue-grpc.controller';

// Services
import { QueueService } from './services/queue.service';
import { ReservationService } from './services/reservation.service';
import { ChannelService } from './services/channel.service';

// Modules
import { QueueModule } from './modules/queue.module';

@Module({
  imports: [
    // Configuration with validation
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      validationSchema: bullmqValidationSchema,
      load: [bullmqConfig],
    }),

    // Database (경로 문제로 임시 비활성화)
    // DatabaseModule,
    // TypeOrmModule.forFeature([
    //   Channel,
    //   RecordingReservation,
    //   ReservationLog,
    // ]),

    // BullMQ
    BullModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        connection: configService.get('bullmq.redis'),
        defaultJobOptions: configService.get('bullmq.queue.defaultJobOptions'),
      }),
      inject: [ConfigService],
    }),

    // Queue Module
    QueueModule,

    // Common Modules
    // AuthModule,                    // JWT 인증 (경로 문제로 임시 비활성화)
    // CommonLoggerModule,            // 로깅 (경로 문제로 임시 비활성화)
  ],
  controllers: [
    QueueController,      // HTTP API (API Gateway용)
    QueueGrpcController,  // gRPC API (내부 서비스용)
  ],
  providers: [
    // Service Providers
    QueueService,
    ReservationService,
    ChannelService,
    
    // Common Providers
    {
      provide: APP_FILTER,
      useClass: BullmqExceptionFilter,
    },
    // {
    //   provide: APP_INTERCEPTOR,
    //   useClass: LoggingInterceptor,
    // },
  ],
})
export class AppModule {}
