import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SagaOrchestrator } from './saga-orchestrator';
import { SagaStateService } from './saga-state';
import { ReadWriteSplitService } from './read-write-split';
import { SagaStateEntity } from '@libs/entities/saga-service';
import { SagaDatabaseModule } from '@libs/database/saga-database.module';

@Module({
  imports: [
    ConfigModule,
    SagaDatabaseModule,
    TypeOrmModule.forFeature([SagaStateEntity], 'write'),
    TypeOrmModule.forFeature([SagaStateEntity], 'read'),
  ],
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
