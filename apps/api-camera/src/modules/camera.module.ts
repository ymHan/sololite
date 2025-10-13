import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envValidation } from '@libs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CameraService } from '../services/camera.service';
import { FirmwareService } from '../services/firmware.service';
import { CameraHttpService } from '../services/camera-http.service';
import { CameraController } from '../controllers/camera.controller';
import { FirmwareController } from '../controllers/firmware.controller';
import {
  Model,
  Device,
  NetworkInterface,
  StreamProfile,
  PublishTarget,
  ModelCapabilities,
  Firmware,
  FirmwareUpdate,
  HealthCheck,
  AuditLog,
  DeviceStatusHistory,
} from '@libs/entities/camera-service';
import { CameraDatabaseModule } from '@libs/database';
import { GrpcModule, GrpcServerModule } from '@libs/grpc';
import { ApiKeyModule } from '@libs/shared';
import { SecurityModule } from '@libs/common/security';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.production', '.env.local'],
      validationSchema: envValidation,
    }),
    CameraDatabaseModule,
    GrpcModule,
    GrpcServerModule,
    ApiKeyModule,
    SecurityModule, // Rate Limiting 및 보안 기능
    TypeOrmModule.forFeature(
      [
        Model,
        Device,
        NetworkInterface,
        StreamProfile,
        PublishTarget,
        ModelCapabilities,
        Firmware,
        FirmwareUpdate,
        HealthCheck,
        AuditLog,
        DeviceStatusHistory,
      ],
      'write',
    ),
    TypeOrmModule.forFeature(
      [
        Model,
        Device,
        NetworkInterface,
        StreamProfile,
        PublishTarget,
        ModelCapabilities,
        Firmware,
        FirmwareUpdate,
        HealthCheck,
        AuditLog,
        DeviceStatusHistory,
      ],
      'read',
    ),
  ],
  providers: [CameraService, FirmwareService, CameraHttpService],
  controllers: [CameraController, FirmwareController],
  exports: [CameraService, FirmwareService, CameraHttpService],
})
export class CameraModule {}
