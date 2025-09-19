import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { databaseConfig } from '../config';

@Module({
  imports: [
    ConfigModule.forFeature(databaseConfig),
    // Write Connection (Master) - 쓰기 작업용
    TypeOrmModule.forRootAsync({
      name: 'write',
      imports: [ConfigModule.forFeature(databaseConfig)],
      useFactory: (configService: ConfigService) => {
        const config = configService.get('database.write');
        return {
          type: 'postgres',
          ...config,
          entities: [__dirname + '/../../libs/entities/**/*.entity{.ts,.js}'],
          migrations: [__dirname + '/migrations/*{.ts,.js}'],
          migrationsRun: false,
          synchronize: config.synchronize,
          logging: config.logging,
        };
      },
      inject: [ConfigService],
    }),
    // Read Connection (Slave) - 읽기 작업용
    TypeOrmModule.forRootAsync({
      name: 'read',
      imports: [ConfigModule.forFeature(databaseConfig)],
      useFactory: (configService: ConfigService) => {
        const config = configService.get('database.read');
        return {
          type: 'postgres',
          ...config,
          entities: [__dirname + '/../../libs/entities/**/*.entity{.ts,.js}'],
          migrations: [__dirname + '/migrations/*{.ts,.js}'],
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
export class DatabaseModule {}
