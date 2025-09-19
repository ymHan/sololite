import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SagaOrchestrator } from './saga-orchestrator';
import { SagaStateService } from './saga-state';
import { ReadWriteSplitService } from './read-write-split';

@Module({
  imports: [ConfigModule],
  providers: [
    SagaOrchestrator,
    SagaStateService,
    ReadWriteSplitService,
  ],
  exports: [
    SagaOrchestrator,
    SagaStateService,
    ReadWriteSplitService,
  ],
})
export class SagaModule {}
