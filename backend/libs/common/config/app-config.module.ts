import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ConfigService } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        '.env', // 1순위: 각 서비스의 .env
        '../../.env.development', // 2순위: backend/.env.development
        '../../.env.production', // 3순위: backend/.env.production
        '../../.env.common', // 4순위: backend/.env.common
      ],
    }),
  ],
  providers: [ConfigService],
  exports: [ConfigService],
})
export class AppConfigModule {}
