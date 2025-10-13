import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { databaseConfig } from '../config';
import { SnakeNamingStrategy } from './snake-naming.strategy';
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
    ConfigModule.forFeature(databaseConfig),
    TypeOrmModule.forRootAsync({
      name: 'write',
      imports: [ConfigModule.forFeature(databaseConfig)],
      useFactory: (configService: ConfigService) => {
        const config = configService.get('database.write');
        return {
          type: 'postgres',
          ...config,
          database: process.env['FILE_UPLOAD_DB_NAME'] || 'sololite', // sololite 데이터베이스의 스키마 사용
          entities: [
            FileMetadata,
            FileAccessLog,
          ],
          // Snake Case Naming Strategy 적용
          namingStrategy: new SnakeNamingStrategy(),
          // 마이그레이션 설정
          migrations: ["dist/migrations/file-upload-service/*.js"],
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
          database: process.env['FILE_UPLOAD_DB_NAME'] || 'sololite', // sololite 데이터베이스의 스키마 사용
          entities: [
            FileMetadata,
            FileAccessLog,
          ],
          // Snake Case Naming Strategy 적용
          namingStrategy: new SnakeNamingStrategy(),
          migrations: ["dist/migrations/file-upload-service/*.js"],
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
export class FileUploadDatabaseModule {}
