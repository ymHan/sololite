import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QueueService } from '../services/queue.service';
import { RecordingProcessor } from './recording.processor';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'recording',
    }),
  ],
  providers: [QueueService, RecordingProcessor],
  exports: [QueueService],
})
export class QueueModule {}
