import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_WRITE_HOST') || 'localhost',
        port: configService.get('DB_WRITE_PORT') || 5432,
        username: configService.get('DB_USER') || 'default_user',
        password: configService.get('DB_PASS') || '12345',
        database: configService.get('DB_NAME') || 'default_db',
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
    }),
  ],
})
export class DatabaseModule {}
