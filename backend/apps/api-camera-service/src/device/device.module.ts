import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Device } from '../entities/device.entity';
import { StreamProfile } from '../entities/stream-profile.entity';
import { NetworkInterface } from '../entities/network-interface.entity';
import { Firmware } from '../entities/firmware.entity';
import { HealthCheck } from '../entities/health-check.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Device,
      StreamProfile,
      NetworkInterface,
      Firmware,
      HealthCheck,
    ]),
  ],
  exports: [TypeOrmModule],
})
export class DeviceModule {}
