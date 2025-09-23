import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  MediaRoute,
  MediaStream,
  RouteMetric,
  StreamMetric,
  RouteLog,
  StreamLog,
} from '@libs/entities/media-router-service';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_HOST', 'localhost'),
        port: configService.get('DB_PORT', 5432),
        username: configService.get('DB_WRITE_USERNAME', 'postgres'),
        password: configService.get('DB_WRITE_PASSWORD'),
        database: configService.get('MEDIA_ROUTER_DB_NAME', 'media_router_service'),
        entities: [
          MediaRoute,
          MediaStream,
          RouteMetric,
          StreamMetric,
          RouteLog,
          StreamLog,
        ],
        synchronize: configService.get('NODE_ENV') === 'development',
        logging: configService.get('NODE_ENV') === 'development',
        ssl: configService.get('NODE_ENV') === 'production' ? { rejectUnauthorized: false } : false,
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forFeature([
      MediaRoute,
      MediaStream,
      RouteMetric,
      StreamMetric,
      RouteLog,
      StreamLog,
    ]),
  ],
  exports: [TypeOrmModule],
})
export class MediaRouterDatabaseModule {}
