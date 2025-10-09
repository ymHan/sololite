import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { databaseConfig } from '../config';
import { SnakeNamingStrategy } from './snake-naming.strategy';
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
          // Snake Case Naming Strategy 적용
          namingStrategy: new SnakeNamingStrategy(),
          // 마이그레이션 설정
          migrations: ["dist/migrations/bullmq-service/*.js"],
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
          database: process.env['BULLMQ_DB_NAME'] || 'bullmq_service',
          entities: [
            Channel,
            RecordingReservation,
            ReservationLog,
            QueueSettings,
            QueueStatistics,
            JobMetadata
          ],
          // Snake Case Naming Strategy 적용
          namingStrategy: new SnakeNamingStrategy(),
          // 마이그레이션 설정
          migrations: ["dist/migrations/bullmq-service/*.js"],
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
export class BullMQDatabaseModule {}
