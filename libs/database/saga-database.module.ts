import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { databaseConfig } from '../config';
import { SnakeNamingStrategy } from './snake-naming.strategy';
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
          // Snake Case Naming Strategy 적용
          namingStrategy: new SnakeNamingStrategy(),
          // 마이그레이션 설정
          migrations: ["dist/migrations/saga-service/*.js"],
          migrationsRun: process.env['NODE_ENV'] === "production",
          // synchronize: config에서 가져옴 (DB_SYNCHRONIZE 환경변수로 제어 가능)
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
          // Snake Case Naming Strategy 적용
          namingStrategy: new SnakeNamingStrategy(),
          migrations: ["dist/migrations/saga-service/*.js"],
          migrationsRun: false, // Read connection은 마이그레이션 실행하지 않음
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
