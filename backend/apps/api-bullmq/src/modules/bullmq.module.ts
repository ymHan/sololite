import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullMQService } from '../services/bullmq.service';
import { QueueManagerService } from '../services/queue-manager.service';
import { BullMQController } from '../controllers/bullmq.controller';
import { 
  Channel, 
  RecordingReservation, 
  ReservationLog, 
  QueueSettings, 
  QueueStatistics, 
  JobMetadata 
} from '@libs/entities/bullmq-service';
import { BullMQDatabaseModule } from '@libs/database';
import { GrpcModule, GrpcServerModule } from '@libs/grpc';
import { SagaModule } from '@libs/saga';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    BullMQDatabaseModule,
    SagaModule,
    GrpcModule,
    GrpcServerModule,
    TypeOrmModule.forFeature([
      Channel,
      RecordingReservation,
      ReservationLog,
      QueueSettings,
      QueueStatistics,
      JobMetadata
    ], 'write'),
    TypeOrmModule.forFeature([
      Channel,
      RecordingReservation,
      ReservationLog,
      QueueSettings,
      QueueStatistics,
      JobMetadata
    ], 'read'),
  ],
  providers: [
    BullMQService,
    QueueManagerService,
  ],
  controllers: [BullMQController],
  exports: [BullMQService],
})
export class BullMQModule {}
