import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WzaMonitorDatabaseModule } from '@libs/database/wza-monitor-database.module';
import { GrpcModule } from '@libs/grpc';
import { GrpcServerModule } from '@libs/grpc/server';
import { ConfigModule } from '@nestjs/config';
import { envValidation } from '@libs/config';
import { SecurityModule } from '@libs/common/security';
import { WzaMonitorController } from '../controllers/wza-monitor.controller';
import { WzaMonitorService } from '../services/wza-monitor.service';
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
    ConfigModule.forRoot({ 
      isGlobal: true,
      envFilePath: ['.env.production', '.env.local'],
      validationSchema: envValidation,
    }),
    WzaMonitorDatabaseModule,
    TypeOrmModule.forFeature(
      [WowzaServer, Stream, Metric, Alert, ServerHealth, StreamHealth, MonitoringConfig],
      'write',
    ),
    TypeOrmModule.forFeature(
      [WowzaServer, Stream, Metric, Alert, ServerHealth, StreamHealth, MonitoringConfig],
      'read',
    ),
    GrpcModule,
    GrpcServerModule,
    SecurityModule, // Rate Limiting 및 보안 기능
  ],
  controllers: [WzaMonitorController],
  providers: [WzaMonitorService],
  exports: [WzaMonitorService],
})
export class WzaMonitorModule {}
