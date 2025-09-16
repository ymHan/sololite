import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import { join } from 'path';
import { JwtRefreshPayload } from '../types/jwt.types';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(private configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: readFileSync(
        join(process.cwd(), configService.get('JWT_PUBLIC_KEY_PATH') || ''),
        'utf8',
      ),
      algorithms: [configService.get('JWT_ALG', 'RS256')],
      issuer: configService.get('JWT_ISSUER'),
      audience: configService.get('JWT_AUDIENCE'),
    });
  }

  async validate(payload: JwtRefreshPayload) {
    // 리프레시 토큰에서 사용자 정보 추출
    const user = {
      id: payload.sub,
      email: payload.email,
      roles: payload.roles || [],
      partnerId: payload.partnerId,
      refreshTokenId: payload.refreshTokenId,
      iat: payload.iat,
      exp: payload.exp,
    };

    if (!user.id || !user.refreshTokenId) {
      throw new UnauthorizedException('유효하지 않은 리프레시 토큰입니다.');
    }

    return user;
  }
}
