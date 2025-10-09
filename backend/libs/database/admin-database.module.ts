import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { databaseConfig } from '../config';
import { SnakeNamingStrategy } from './snake-naming.strategy';
import {
  AdminUserEntity,
  AdminEntity,
  AdminSessionEntity,
  RoleEntity,
  PermissionEntity,
  AdminLoginAttemptEntity,
  AdminApiKeyEntity,
  IpAccessControlEntity,
  SecurityPolicyEntity,
  SystemConfigEntity,
  AdminAuditLogEntity
} from '@libs/entities/admin-service';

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
          database: process.env['ADMIN_DB_NAME'] || 'admin_service',
          entities: [
            AdminUserEntity,
            AdminEntity,
            AdminSessionEntity,
            RoleEntity,
            PermissionEntity,
            AdminLoginAttemptEntity,
            AdminApiKeyEntity,
            IpAccessControlEntity,
            SecurityPolicyEntity,
            SystemConfigEntity,
            AdminAuditLogEntity
          ],
          // Snake Case Naming Strategy 적용
          namingStrategy: new SnakeNamingStrategy(),
          // 마이그레이션 설정
          migrations: ['dist/migrations/admin-service/*.js'],
          migrationsRun: process.env['NODE_ENV'] === 'production',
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
          database: process.env['ADMIN_DB_NAME'] || 'admin_service',
          entities: [
            AdminUserEntity,
            AdminEntity,
            AdminSessionEntity,
            RoleEntity,
            PermissionEntity,
            AdminLoginAttemptEntity,
            AdminApiKeyEntity,
            IpAccessControlEntity,
            SecurityPolicyEntity,
            SystemConfigEntity,
            AdminAuditLogEntity
          ],
          // 마이그레이션 설정
          // Snake Case Naming Strategy 적용
          namingStrategy: new SnakeNamingStrategy(),
          migrations: ['dist/migrations/admin-service/*.js'],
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
export class AdminDatabaseModule {}
