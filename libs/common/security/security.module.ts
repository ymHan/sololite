import { Module } from '@nestjs/common';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CustomThrottlerGuard } from './throttler.guard';

// CORS 설정을 위한 export
export { CorsConfig } from './cors.config';

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => [
        {
          name: 'short',
          ttl: 1000, // 1초
          limit: 10, // 10회 요청
        },
        {
          name: 'medium',
          ttl: 10000, // 10초
          limit: 50, // 50회 요청
        },
        {
          name: 'long',
          ttl: 60000, // 1분
          limit: 200, // 200회 요청
        },
      ],
    }),
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: CustomThrottlerGuard,
    },
  ],
  exports: [ThrottlerModule],
})
export class SecurityModule {}
