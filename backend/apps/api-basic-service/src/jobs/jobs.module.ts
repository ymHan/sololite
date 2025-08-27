import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobsController } from './jobs.controller';
import { JobsService } from './jobs.service';
import { Job, JobLog, JobOutput } from '../entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([Job, JobLog, JobOutput]),
  ],
  controllers: [JobsController],
  providers: [JobsService],
  exports: [JobsService],
})
export class JobsModule {}
