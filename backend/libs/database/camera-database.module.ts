import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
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
import {
  Partner,
  PartnerSetting,
  PartnerPermission,
  PartnerUsage,
  PartnerAuditLog,
} from '@libs/entities/partner-service';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      name: 'write',
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_WRITE_HOST'),
        port: parseInt(configService.get('DB_WRITE_PORT', '5432'), 10),
        username: configService.get('DB_USERNAME'),
        password: configService.get('DB_PASSWORD'),
        database: configService.get('CAMERA_DB_NAME'),
        entities: [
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
          // Partner 관련 엔티티들 (ApiKeyModule에서 사용)
          Partner,
          PartnerSetting,
          PartnerPermission,
          PartnerUsage,
          PartnerAuditLog,
        ],
        synchronize: false,
        logging: configService.get('NODE_ENV') === 'development',
        ssl: configService.get('DB_SSL') === 'true' ? { rejectUnauthorized: false } : false,
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forRootAsync({
      name: 'read',
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_READ_HOST') || configService.get('DB_WRITE_HOST'),
        port: parseInt(configService.get('DB_READ_PORT', '6432'), 10) || parseInt(configService.get('DB_WRITE_PORT', '5432'), 10),
        username: configService.get('DB_READ_USERNAME') || configService.get('DB_USERNAME'),
        password: configService.get('DB_READ_PASSWORD') || configService.get('DB_PASSWORD'),
        database: configService.get('CAMERA_DB_NAME'),
        entities: [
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
          // Partner 관련 엔티티들 (ApiKeyModule에서 사용)
          Partner,
          PartnerSetting,
          PartnerPermission,
          PartnerUsage,
          PartnerAuditLog,
        ],
        synchronize: false, // 읽기 전용이므로 동기화 비활성화
        logging: false,
        ssl: configService.get('DB_SSL') === 'true' ? { rejectUnauthorized: false } : false,
      }),
      inject: [ConfigService],
    }),
  ],
})
export class CameraDatabaseModule {}
