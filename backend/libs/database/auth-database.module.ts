import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { databaseConfig } from '../config';
import {
  Partner,
  PartnerSetting,
  PartnerPermission,
  PartnerUsage,
  PartnerAuditLog,
} from '@libs/entities/partner-service';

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
            __dirname + '/../../entities/auth-service/**/*.entity{.ts,.js}',
            // Partner 관련 엔티티들 (ApiKeyModule에서 사용)
            Partner,
            PartnerSetting,
            PartnerPermission,
            PartnerUsage,
            PartnerAuditLog,
          ],
          migrations: [__dirname + '/migrations/auth-service/*{.ts,.js}'],
          migrationsRun: false,
          synchronize: false, // 데이터베이스 동기화 비활성화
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
            __dirname + '/../../entities/auth-service/**/*.entity{.ts,.js}',
            // Partner 관련 엔티티들 (ApiKeyModule에서 사용)
            Partner,
            PartnerSetting,
            PartnerPermission,
            PartnerUsage,
            PartnerAuditLog,
          ],
          migrations: [__dirname + '/migrations/auth-service/*{.ts,.js}'],
          migrationsRun: false,
          synchronize: false, // Read connection은 동기화하지 않음
          logging: config.logging,
        };
      },
      inject: [ConfigService],
    }),
  ],
  exports: [TypeOrmModule],
})
export class AuthDatabaseModule {}
