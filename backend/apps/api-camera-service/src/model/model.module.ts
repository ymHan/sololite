import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Model } from '../entities/model.entity';
import { ModelCapability } from '../entities/model-capability.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Model,
      ModelCapability,
    ]),
  ],
  exports: [TypeOrmModule],
})
export class ModelModule {}
