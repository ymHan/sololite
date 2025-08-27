import { Module } from '@nestjs/common';
import { CameraController } from './camera.controller';
import { CameraService } from './camera.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Device } from '../entities/device.entity';
import { Model } from '../entities/model.entity';
import { StreamProfile } from '../entities/stream-profile.entity';
import { NetworkInterface } from '../entities/network-interface.entity';
import { PublishTarget } from '../entities/publish-target.entity';
import { Firmware } from '../entities/firmware.entity';
import { HealthCheck } from '../entities/health-check.entity';
import { ModelCapability } from '../entities/model-capability.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Device,
      Model,
      StreamProfile,
      NetworkInterface,
      PublishTarget,
      Firmware,
      HealthCheck,
      ModelCapability,
    ]),
  ],
  controllers: [CameraController],
  providers: [CameraService],
  exports: [CameraService],
})
export class CameraModule {}
