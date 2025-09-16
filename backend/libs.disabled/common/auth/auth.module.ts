import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy, JwtRefreshStrategy } from '../strategies';
import { JwtAuthGuard, JwtRefreshGuard, RolesGuard, ApiKeyGuard, RateLimitGuard } from '../guards';
import { AuthService } from './auth.service';
import { ApiKeyService } from './api-key.service';
import { RateLimitService } from './rate-limit.service';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get('ACCESS_TOKEN_TTL', '1h'),
          issuer: configService.get('JWT_ISSUER'),
          audience: configService.get('JWT_AUDIENCE'),
        },
      }),
    }),
  ],
  providers: [
    JwtStrategy, 
    JwtRefreshStrategy, 
    JwtAuthGuard, 
    JwtRefreshGuard, 
    RolesGuard, 
    ApiKeyGuard,
    RateLimitGuard,
    AuthService,
    ApiKeyService,
    RateLimitService,
  ],
  exports: [
    JwtAuthGuard, 
    JwtRefreshGuard, 
    RolesGuard, 
    ApiKeyGuard,
    RateLimitGuard,
    AuthService,
    ApiKeyService,
    RateLimitService,
    PassportModule, 
    JwtModule
  ],
})
export class AuthModule {}