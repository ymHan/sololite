import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SnakeNamingStrategy } from './snake-naming.strategy';
import {
  ApiEndpoint,
  ModelApiSupport,
  ApiCallLog,
  DeviceEvent,
} from '@libs/entities/camera-service';

/**
 * 📹 카메라 제어 데이터베이스 모듈
 * camera_service 데이터베이스의 제어 관련 테이블들을 사용
 * 읽기/쓰기 분리 아키텍처 지원
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      name: 'write',
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_WRITE_HOST') || 'localhost',
        port: configService.get('DB_WRITE_PORT', 5432),
        username: configService.get('DB_USERNAME') || 'postgres',
        password: configService.get('DB_PASSWORD') || '',
        database: configService.get('CAMERA_DB_NAME', 'camera_service'),
        entities: [
          ApiEndpoint,
          ModelApiSupport,
          ApiCallLog,
          DeviceEvent,
        ],
        // Snake Case Naming Strategy 적용
        namingStrategy: new SnakeNamingStrategy(),
        // 마이그레이션 설정
        migrations: ['dist/migrations/camera-service/*.js'],
        migrationsRun: process.env['NODE_ENV'] === 'production',
        synchronize: configService.get('DB_SYNCHRONIZE') === 'true',
        logging: configService.get('LOG_LEVEL') === 'debug',
        ssl: configService.get('NODE_ENV') === 'production' ? { rejectUnauthorized: false } : false,
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forRootAsync({
      name: 'read',
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_READ_HOST') || configService.get('DB_WRITE_HOST') || 'localhost',
        port: configService.get('DB_READ_PORT', configService.get('DB_WRITE_PORT', 5432)),
        username: configService.get('DB_USERNAME') || 'postgres',
        password: configService.get('DB_PASSWORD') || '',
        database: configService.get('CAMERA_DB_NAME', 'camera_service'),
        entities: [
          ApiEndpoint,
          ModelApiSupport,
          ApiCallLog,
          DeviceEvent,
        ],
        // Snake Case Naming Strategy 적용
        namingStrategy: new SnakeNamingStrategy(),
        // 마이그레이션 설정
        migrations: ['dist/migrations/camera-service/*.js'],
        migrationsRun: false, // Read connection은 마이그레이션 실행하지 않음
        synchronize: false,
        logging: false, // 읽기 전용 연결에서는 로깅 비활성화
        ssl: configService.get('NODE_ENV') === 'production' ? { rejectUnauthorized: false } : false,
      }),
      inject: [ConfigService],
    }),
  ],
  exports: [TypeOrmModule],
})
export class CameraControlDatabaseModule {}
