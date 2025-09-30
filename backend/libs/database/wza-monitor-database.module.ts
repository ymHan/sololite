import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { databaseConfig } from '../config';
import {
  WowzaServer,
  Stream,
  Metric,
  Alert,
  ServerHealth,
  StreamHealth,
  MonitoringConfig,
} from '@libs/entities/wza-monitor-service';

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
          database: process.env['WZA_DB_NAME'] || 'wza_service',
          entities: [
            WowzaServer,
            Stream,
            Metric,
            Alert,
            ServerHealth,
            StreamHealth,
            MonitoringConfig,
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
          database: process.env['WZA_DB_NAME'] || 'wza_service',
          entities: [
            WowzaServer,
            Stream,
            Metric,
            Alert,
            ServerHealth,
            StreamHealth,
            MonitoringConfig,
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
export class WzaMonitorDatabaseModule {}
