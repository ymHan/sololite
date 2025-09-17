import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CameraController } from '../controllers/camera.controller';
import {
  ModelService,
  DeviceService,
  NetworkInterfaceService,
  StreamProfileService,
  PublishTargetService,
  FirmwareService,
  HealthCheckService,
  AuditLogService,
} from '../services';
import {
  Model,
  Device,
  NetworkInterface,
  StreamProfile,
  PublishTarget,
  Firmware,
  HealthCheck,
  AuditLog,
} from '@libs/entities/camera-service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Model,
      Device,
      NetworkInterface,
      StreamProfile,
      PublishTarget,
      Firmware,
      HealthCheck,
      AuditLog,
    ]),
  ],
  controllers: [CameraController],
  providers: [
    ModelService,
    DeviceService,
    NetworkInterfaceService,
    StreamProfileService,
    PublishTargetService,
    FirmwareService,
    HealthCheckService,
    AuditLogService,
  ],
  exports: [
    ModelService,
    DeviceService,
    NetworkInterfaceService,
    StreamProfileService,
    PublishTargetService,
    FirmwareService,
    HealthCheckService,
    AuditLogService,
  ],
})
export class CameraModule {}
