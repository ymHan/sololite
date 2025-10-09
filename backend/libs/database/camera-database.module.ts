import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { databaseConfig } from '../config';
import { SnakeNamingStrategy } from './snake-naming.strategy';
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

/**
 * 카메라 서비스 데이터베이스 모듈
 * 
 * 카메라 서비스에서 사용하는 데이터베이스 연결을 설정하는 모듈입니다.
 * 읽기/쓰기 분리를 통해 성능을 최적화하고, 카메라 관련 엔티티들을 관리합니다.
 * 
 * 주요 기능:
 * - 카메라 디바이스 관리
 * - 모델 및 펌웨어 관리
 * - 네트워크 인터페이스 관리
 * - 스트림 프로필 관리
 * - 퍼블리시 타겟 관리
 * - 헬스 체크 및 상태 모니터링
 * - 감사 로그
 * - 파트너 조직 관리 (API 키 인증용)
 * 
 * @Module
 * 
 * @example
 * ```typescript
 * @Module({
 *   imports: [CameraDatabaseModule],
 *   // ...
 * })
 * export class CameraModule {}
 * ```
 */
@Module({
  imports: [
    ConfigModule.forFeature(databaseConfig),
    TypeOrmModule.forRootAsync({
      name: 'write',
      imports: [ConfigModule.forFeature(databaseConfig)],
      useFactory: (configService: ConfigService) => {
        const config = configService.get('database.write');
        return {
          type: 'postgres',
          ...config,
          database: process.env['CAMERA_DB_NAME'] || 'camera_service',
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
          // Snake Case Naming Strategy 적용
          namingStrategy: new SnakeNamingStrategy(),
          // 마이그레이션 설정
          migrations: ["dist/migrations/camera-service/*.js"],
          migrationsRun: process.env['NODE_ENV'] === "production",
          // synchronize 비활성화 (마이그레이션 사용)
          synchronize: config.synchronize,
          logging: config.logging,
        };
      },
      inject: [ConfigService],
    }),
    TypeOrmModule.forRootAsync({
      name: 'read',
      imports: [ConfigModule.forFeature(databaseConfig)],
      useFactory: (configService: ConfigService) => {
        const config = configService.get('database.read');
        return {
          type: 'postgres',
          ...config,
          database: process.env['CAMERA_DB_NAME'] || 'camera_service',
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
          // Snake Case Naming Strategy 적용
          namingStrategy: new SnakeNamingStrategy(),
          migrations: ["dist/migrations/camera-service/*.js"],
          migrationsRun: false, // Read connection은 마이그레이션 실행하지 않음
          synchronize: config.synchronize,
          logging: config.logging,
        };
      },
      inject: [ConfigService],
    }),
  ],
  exports: [TypeOrmModule],
})
export class CameraDatabaseModule {}
