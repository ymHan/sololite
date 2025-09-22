import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { databaseConfig } from '../config';
import { 
  PartnerEntity, 
  PartnerSettingEntity, 
  PartnerPermissionEntity, 
  PartnerUsageEntity, 
  PartnerAuditLogEntity 
} from '@libs/entities/partner-service';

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
          database: process.env['PARTNER_DB_NAME'] || 'partner_service',
          entities: [
            PartnerEntity,
            PartnerSettingEntity,
            PartnerPermissionEntity,
            PartnerUsageEntity,
            PartnerAuditLogEntity,
          ],
          migrations: [],
          migrationsRun: false,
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
          database: process.env['PARTNER_DB_NAME'] || 'partner_service',
          entities: [
            PartnerEntity,
            PartnerSettingEntity,
            PartnerPermissionEntity,
            PartnerUsageEntity,
            PartnerAuditLogEntity,
          ],
          migrations: [],
          migrationsRun: false,
          synchronize: false,
          logging: config.logging,
        };
      },
      inject: [ConfigService],
    }),
  ],
  exports: [TypeOrmModule],
})
export class PartnerDatabaseModule {}
