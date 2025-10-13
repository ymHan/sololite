import { DataSource } from 'typeorm';
import { join } from 'path';
import {
  ApiCallLog,
  ApiEndpoint,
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
  CameraSession,
  DeviceEvent,
  ModelApiSupport,
} from '../../entities/camera-service/index';

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_WRITE_HOST || 'localhost',
  port: parseInt(process.env.DB_WRITE_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.CAMERA_DB_NAME || 'camera_service',
  
  // 엔티티
  entities: [
    ApiCallLog,
    ApiEndpoint,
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
    CameraSession,
    DeviceEvent,
    ModelApiSupport,
  ],
  
  // 마이그레이션 설정
  migrations: [join(__dirname, '../../../migrations/camera-service/*.ts')],
  migrationsTableName: 'typeorm_migrations',
  
  // 로깅
  logging: true,
  logger: 'advanced-console',
  
  // 동기화 비활성화 (마이그레이션 사용)
  synchronize: false,
});

