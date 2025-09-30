import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { databaseConfig } from '../config';
import { 
  Channel, 
  RecordingReservation, 
  ReservationLog, 
  QueueSettings, 
  QueueStatistics, 
  JobMetadata 
} from '@libs/entities/bullmq-service';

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
          database: process.env['BULLMQ_DB_NAME'] || 'bullmq_service',
          entities: [
            Channel,
            RecordingReservation,
            ReservationLog,
            QueueSettings,
            QueueStatistics,
            JobMetadata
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
          database: process.env['BULLMQ_DB_NAME'] || 'bullmq_service',
          entities: [
            Channel,
            RecordingReservation,
            ReservationLog,
            QueueSettings,
            QueueStatistics,
            JobMetadata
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
export class BullMQDatabaseModule {}
