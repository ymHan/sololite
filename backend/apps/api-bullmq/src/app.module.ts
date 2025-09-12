import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { DatabaseModule } from '@libs/common/database';
import { LoggerModule } from '@libs/common/logger';

// Entities
import { Channel, RecordingReservation, ReservationLog } from '@libs/entities/bullmq-service';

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
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),

    // Database
    DatabaseModule,
    TypeOrmModule.forFeature([
      Channel,
      RecordingReservation,
      ReservationLog,
    ]),

    // BullMQ
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD,
      },
    }),

    // Queue Module
    QueueModule,

    // Logger
    LoggerModule,
  ],
  controllers: [
    QueueController,      // HTTP API (API Gateway용)
    QueueGrpcController,  // gRPC API (내부 서비스용)
  ],
  providers: [
    QueueService,
    ReservationService,
    ChannelService,
  ],
})
export class AppModule {}
