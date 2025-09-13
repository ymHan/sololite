import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ApiKeyService } from '@libs/common/auth';

/**
 * Auth Module
 * 
 * @description
 * - 인증 관련 서비스 및 가드 제공
 * - JWT 토큰 처리
 * - API 키 검증 서비스
 */
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET', 'your-secret-key'),
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRES_IN', '1h'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [ApiKeyService],
  exports: [ApiKeyService, JwtModule],
})
export class AuthModule {}
