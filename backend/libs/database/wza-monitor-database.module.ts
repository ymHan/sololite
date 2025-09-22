import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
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
    TypeOrmModule.forRootAsync({
      name: 'write',
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_WRITE_HOST'),
        port: configService.get('DB_WRITE_PORT', 5432),
        username: configService.get('DB_USERNAME'),
        password: configService.get('DB_PASSWORD'),
        database: configService.get('WZA_DB_NAME', 'wza_service'),
        schema: 'wza_monitor_service',
        entities: [
          WowzaServer,
          Stream,
          Metric,
          Alert,
          ServerHealth,
          StreamHealth,
          MonitoringConfig,
        ],
        synchronize: false,
        logging: configService.get('LOG_LEVEL') === 'debug',
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forRootAsync({
      name: 'read',
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_READ_HOST') || configService.get('DB_WRITE_HOST'),
        port: parseInt(configService.get('DB_READ_PORT', '5432'), 10) || parseInt(configService.get('DB_WRITE_PORT', '5432'), 10),
        username: configService.get('DB_READ_USERNAME') || configService.get('DB_USERNAME'),
        password: configService.get('DB_READ_PASSWORD') || configService.get('DB_PASSWORD'),
        database: configService.get('WZA_DB_NAME', 'wza_service'),
        schema: 'wza_monitor_service',
        entities: [
          WowzaServer,
          Stream,
          Metric,
          Alert,
          ServerHealth,
          StreamHealth,
          MonitoringConfig,
        ],
        synchronize: false,
        logging: configService.get('LOG_LEVEL') === 'debug',
      }),
      inject: [ConfigService],
    }),
  ],
})
export class WzaMonitorDatabaseModule {}
