import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  FileMetadata,
  FileAccessLog,
} from '@libs/entities/file-upload-service';

/**
 * 파일 업로드 서비스 데이터베이스 모듈
 * 
 * 파일 업로드 서비스에서 사용하는 데이터베이스 연결을 설정하는 모듈입니다.
 * 읽기/쓰기 분리를 통해 성능을 최적화하고, 파일 관련 엔티티들을 관리합니다.
 * 
 * 주요 기능:
 * - 파일 메타데이터 관리
 * - 파일 접근 로그 관리
 * - 파일 업로드/다운로드 추적
 * - 파일 권한 및 보안 관리
 * 
 * @Module
 * 
 * @example
 * ```typescript
 * @Module({
 *   imports: [FileUploadDatabaseModule],
 *   // ...
 * })
 * export class FileUploadModule {}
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
        database: configService.get('FILE_UPLOAD_DB_NAME', 'file_upload_service'),
        entities: [
          FileMetadata,
          FileAccessLog,
        ],
        synchronize: configService.get('NODE_ENV') !== 'production',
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
        database: configService.get('FILE_UPLOAD_DB_NAME', 'file_upload_service'),
        entities: [
          FileMetadata,
          FileAccessLog,
        ],
        synchronize: false,
        logging: configService.get('NODE_ENV') === 'development',
        ssl: configService.get('DB_SSL') === 'true' ? { rejectUnauthorized: false } : false,
      }),
      inject: [ConfigService],
    }),
  ],
})
export class FileUploadDatabaseModule {}
