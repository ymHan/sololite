import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { databaseConfig } from '../config';
import { SnakeNamingStrategy } from './snake-naming.strategy';
import {
  User,
  Role,
  Permission,
  ApiKey,
  LoginAttempt,
  UserSession,
  AuditLog,
  IpAccessControl,
  SecurityPolicy,
  Camera,
  CameraCredential,
  RevokedToken,
} from '@libs/entities/auth-service';
import {
  Partner,
  PartnerSetting,
  PartnerPermission,
  PartnerUsage,
  PartnerAuditLog,
} from '@libs/entities/partner-service';

/**
 * 인증 서비스 데이터베이스 모듈
 * 
 * 인증 서비스에서 사용하는 데이터베이스 연결을 설정하는 모듈입니다.
 * 읽기/쓰기 분리를 통해 성능을 최적화하고, 인증 관련 엔티티들을 관리합니다.
 * 
 * 주요 기능:
 * - 사용자 인증 및 권한 관리
 * - API 키 관리
 * - 세션 관리
 * - 감사 로그
 * - 파트너 조직 관리
 * 
 * @Module
 * 
 * @example
 * ```typescript
 * @Module({
 *   imports: [AuthDatabaseModule],
 *   // ...
 * })
 * export class AuthModule {}
 * ```
 */
@Module({
  imports: [
    ConfigModule.forFeature(databaseConfig),
    // Write Connection (Master) - auth_service 데이터베이스
    TypeOrmModule.forRootAsync({
      name: 'write',
      imports: [ConfigModule.forFeature(databaseConfig)],
      useFactory: (configService: ConfigService) => {
        const config = configService.get('database.write');
        return {
          type: 'postgres',
          ...config,
          database: process.env['AUTH_DB_NAME'] || 'auth_service', // auth_service 데이터베이스
          entities: [
            // Auth Service 엔티티들
            User,
            Role,
            Permission,
            ApiKey,
            LoginAttempt,
            UserSession,
            AuditLog,
            IpAccessControl,
            SecurityPolicy,
            Camera,
            CameraCredential,
            RevokedToken,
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
          migrations: ['dist/migrations/auth-service/*.js'],
          migrationsRun: process.env['NODE_ENV'] === 'production',
          // synchronize 비활성화 (마이그레이션 사용)
          synchronize: config.synchronize,
          logging: config.logging,
        };
      },
      inject: [ConfigService],
    }),
    // Read Connection (Slave) - auth_service 데이터베이스
    TypeOrmModule.forRootAsync({
      name: 'read',
      imports: [ConfigModule.forFeature(databaseConfig)],
      useFactory: (configService: ConfigService) => {
        const config = configService.get('database.read');
        return {
          type: 'postgres',
          ...config,
          database: process.env['AUTH_DB_NAME'] || 'auth_service', // auth_service 데이터베이스
          entities: [
            // Auth Service 엔티티들
            User,
            Role,
            Permission,
            ApiKey,
            LoginAttempt,
            UserSession,
            AuditLog,
            IpAccessControl,
            SecurityPolicy,
            Camera,
            CameraCredential,
            RevokedToken,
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
          migrations: ['dist/migrations/auth-service/*.js'],
          migrationsRun: false, // Read connection은 마이그레이션 실행하지 않음
          synchronize: false,
          logging: config.logging,
        };
      },
      inject: [ConfigService],
    }),
  ],
  exports: [TypeOrmModule],
})
export class AuthDatabaseModule {}
