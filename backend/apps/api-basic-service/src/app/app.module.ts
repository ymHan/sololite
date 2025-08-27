import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobsModule } from '../jobs/jobs.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        '.env', // 1순위: api-basic-service/.env
        '../../.env.development', // 2순위: backend/.env.development
        '../../.env.production', // 3순위: backend/.env.production
        '../../.env.common', // 4순위: backend/.env.common
      ],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_WRITE_HOST') || 'localhost',
        port: configService.get('DB_WRITE_PORT') || 5432,
        username: configService.get('DB_USER') || 'basic_app',
        password: configService.get('DB_PASS') || '12345',
        database: configService.get('DB_NAME') || 'pochak_basic_service',
        autoLoadEntities: true,
        synchronize: false, // 기존 테이블과 충돌 방지
        logging: configService.get('DB_LOGGING') === 'true',
        pool: {
          min: configService.get('DB_POOL_MIN') || 2,
          max: configService.get('DB_POOL_MAX') || 10,
          acquire: configService.get('DB_POOL_ACQUIRE') || 30000,
          idle: configService.get('DB_POOL_IDLE') || 10000,
        },
      }),
      inject: [ConfigService],
    }),
    JobsModule,
  ],
})
export class AppModule {}
