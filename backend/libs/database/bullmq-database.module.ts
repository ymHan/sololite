import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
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
    TypeOrmModule.forRootAsync({
      name: 'write',
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_WRITE_HOST'),
        port: configService.get('DB_WRITE_PORT'),
        username: configService.get('DB_USERNAME'),
        password: configService.get('DB_PASSWORD'),
        database: configService.get('BULLMQ_DB_NAME'),
        schema: 'bullmq_service',
        entities: [
          Channel,
          RecordingReservation,
          ReservationLog,
          QueueSettings,
          QueueStatistics,
          JobMetadata
        ],
        synchronize: configService.get('NODE_ENV') === 'development',
        logging: configService.get('NODE_ENV') === 'development',
        ssl: configService.get('DB_SSL') === 'true' ? { rejectUnauthorized: false } : false,
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forRootAsync({
      name: 'read',
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_READ_HOST') || configService.get('DB_WRITE_HOST'),
        port: configService.get('DB_READ_PORT') || configService.get('DB_WRITE_PORT'),
        username: configService.get('DB_READ_USERNAME') || configService.get('DB_USERNAME'),
        password: configService.get('DB_READ_PASSWORD') || configService.get('DB_PASSWORD'),
        database: configService.get('BULLMQ_DB_NAME'),
        schema: 'bullmq_service',
        entities: [
          Channel,
          RecordingReservation,
          ReservationLog,
          QueueSettings,
          QueueStatistics,
          JobMetadata
        ],
        synchronize: false, // 읽기 전용이므로 동기화 비활성화
        logging: false,
        ssl: configService.get('DB_SSL') === 'true' ? { rejectUnauthorized: false } : false,
      }),
      inject: [ConfigService],
    }),
  ],
})
export class BullMQDatabaseModule {}
