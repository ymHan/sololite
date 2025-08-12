// apps/api-queue-service/queue.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { QueueGrpcController } from './grpc/queue.grpc';
import { ScheduleModule } from '@nestjs/schedule';

import {
  PartnerEntity,
  ChannelEntity,
  RecordingReservationEntity,
  ReservationLogEntity,
} from '@entities/queue-service/index';

import { QueueService } from './queue/queue.service';
import { QueueController } from './queue/queue.controller';
import { RecordingProcessor } from './queue/recording.processor';
import { ReservationRecoveryService } from './queue/reservation-recovery.service';

@Module({
  imports: [
    ScheduleModule.forRoot(), // 스케줄 모듈 초기화
    TypeOrmModule.forFeature([
      PartnerEntity,
      ChannelEntity,
      RecordingReservationEntity,
      ReservationLogEntity,
    ]),
    BullModule.registerQueue({ name: 'recording' }),
  ],
  controllers: [QueueController, QueueGrpcController],
  providers: [QueueService, RecordingProcessor, ReservationRecoveryService],
})
export class QueueModule {}
