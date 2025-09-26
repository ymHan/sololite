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
    TypeOrmModule.forRootAsync({
      name: 'write',
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_WRITE_HOST', 'localhost'),
        port: parseInt(configService.get('DB_WRITE_PORT', '5432'), 10),
        username: configService.get('DB_USERNAME', 'postgres'),
        password: configService.get('DB_PASSWORD', ''),
        database: configService.get('CAMERA_DB_NAME', 'sololite'),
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
        synchronize: true, // 임시로 테이블 자동 생성 활성화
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
        host: configService.get('DB_READ_HOST') || configService.get('DB_WRITE_HOST', 'localhost'),
        port: parseInt(configService.get('DB_READ_PORT', '6432'), 10) || parseInt(configService.get('DB_WRITE_PORT', '5432'), 10),
        username: configService.get('DB_READ_USERNAME') || configService.get('DB_USERNAME', 'postgres'),
        password: configService.get('DB_READ_PASSWORD') || configService.get('DB_PASSWORD', ''),
        database: configService.get('CAMERA_DB_NAME', 'sololite'),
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
        synchronize: true, // 임시로 테이블 자동 생성 활성화 // 읽기 전용이므로 동기화 비활성화
        logging: false,
        ssl: configService.get('DB_SSL') === 'true' ? { rejectUnauthorized: false } : false,
      }),
      inject: [ConfigService],
    }),
  ],
})
export class CameraDatabaseModule {}
