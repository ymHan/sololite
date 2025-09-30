import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envValidation } from '@libs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CameraService } from '../services/camera.service';
import { CameraController } from '../controllers/camera.controller';
import {
  Model,
  Device,
  NetworkInterface,
  StreamProfile,
  PublishTarget,
  ModelCapabilities,
  Firmware,
  HealthCheck,
  AuditLog,
  DeviceStatusHistory,
} from '@libs/entities/camera-service';
import { CameraDatabaseModule } from '@libs/database';
import { GrpcModule, GrpcServerModule } from '@libs/grpc';
import { ApiKeyModule } from '@libs/shared';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env.production'],
      validationSchema: envValidation,
    }),
    CameraDatabaseModule,
    GrpcModule,
    GrpcServerModule,
    ApiKeyModule,
    TypeOrmModule.forFeature(
      [
        Model,
        Device,
        NetworkInterface,
        StreamProfile,
        PublishTarget,
        ModelCapabilities,
        Firmware,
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
        HealthCheck,
        AuditLog,
        DeviceStatusHistory,
      ],
      'read',
    ),
  ],
  providers: [CameraService],
  controllers: [CameraController],
  exports: [CameraService],
})
export class CameraModule {}
