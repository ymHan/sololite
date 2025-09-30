import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { CameraControlDatabaseModule } from '@libs/database/camera-control-database.module';
import {
  ControlCommand,
  CameraPreset,
  CameraSession,
  CameraControlEvent,
} from '@libs/entities/camera-service';
import { CameraControlService } from '../services/camera-control.service';
import { CameraControlController } from '../controllers/camera-control.controller';

/**
 * 📹 카메라 제어 모듈
 * 카메라 제어 관련 기능들을 통합하는 메인 모듈
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CameraControlDatabaseModule,
    TypeOrmModule.forFeature(
      [ControlCommand, CameraPreset, CameraSession, CameraControlEvent],
      'write',
    ),
    TypeOrmModule.forFeature(
      [ControlCommand, CameraPreset, CameraSession, CameraControlEvent],
      'read',
    ),
  ],
  controllers: [CameraControlController],
  providers: [CameraControlService],
  exports: [CameraControlService],
})
export class CameraControlModule {}
