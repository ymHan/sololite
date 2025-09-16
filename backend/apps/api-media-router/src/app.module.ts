import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { ThrottlerModule } from '@nestjs/throttler';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-store';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { MediaRouterController } from './controllers/media-router.controller';
import { MediaRouterService } from './services/media-router.service';
import { NodeSelectionService } from './services/node-selection.service';
import { UrlGenerationService } from './services/url-generation.service';
import { CacheService } from './services/cache.service';
import { RateLimitService } from './services/rate-limit.service';
import { SignatureService } from './services/signature.service';
import { PartnerAclGuard } from './guards/partner-acl.guard';
import { RateLimitInterceptor } from './interceptors/rate-limit.interceptor';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1분
        limit: 100, // 100회 요청
      },
    ]),
    CacheModule.registerAsync({
      useFactory: async () => ({
        store: redisStore,
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD,
        ttl: 300, // 5분 캐시
      }),
    }),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD,
      },
    }),
    ClientsModule.register([
      {
        name: 'wza-monitor',
        transport: Transport.GRPC,
        options: {
          package: 'wza.monitor.v1',
          protoPath: 'libs/proto/wza-service/wza_monitor.proto',
          url: process.env.WZA_MONITOR_GRPC_URL || 'localhost:50058',
        },
      },
    ]),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        url: process.env.DATABASE_URL, // postgres://user:pass@vip:5432/media_router_db
        autoLoadEntities: false,
        synchronize: false,
        ssl: false,
      }),
    }),
  ],
  controllers: [MediaRouterController],
  providers: [
    MediaRouterService,
    NodeSelectionService,
    UrlGenerationService,
    CacheService,
    RateLimitService,
    SignatureService,
    PartnerAclGuard,
    RateLimitInterceptor,
  ],
})
export class AppModule {}
