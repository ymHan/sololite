import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { databaseConfig } from '../config';
import { SagaStateEntity } from '@libs/entities/saga-service';

@Module({
  imports: [
    ConfigModule.forFeature(databaseConfig),
    // Write Connection (Master) - saga_service 데이터베이스
    TypeOrmModule.forRootAsync({
      name: 'write',
      imports: [ConfigModule.forFeature(databaseConfig)],
      useFactory: (configService: ConfigService) => {
        const config = configService.get('database.write');
        return {
          type: 'postgres',
          ...config,
          database: process.env['SAGA_DB_NAME'] || 'saga_service',
          entities: [SagaStateEntity],
          migrations: [],
          migrationsRun: false,
          synchronize: config.synchronize,
          logging: config.logging,
        };
      },
      inject: [ConfigService],
    }),
    // Read Connection (Slave) - saga_service 데이터베이스
    TypeOrmModule.forRootAsync({
      name: 'read',
      imports: [ConfigModule.forFeature(databaseConfig)],
      useFactory: (configService: ConfigService) => {
        const config = configService.get('database.read');
        return {
          type: 'postgres',
          ...config,
          database: process.env['SAGA_DB_NAME'] || 'saga_service',
          entities: [SagaStateEntity],
          migrations: [],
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
export class SagaDatabaseModule {}
