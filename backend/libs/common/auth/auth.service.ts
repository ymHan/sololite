import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import { join } from 'path';
import { JwtPayload, JwtRefreshPayload } from '../types';
import { UserRole } from '../types/user.types';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RefreshTokenPayload {
  sub: string;
  email: string;
  roles: UserRole[];
  partnerId?: string;
  refreshTokenId: string;
}

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  /**
   * 액세스 토큰과 리프레시 토큰을 생성합니다.
   */
  async generateTokenPair(payload: {
    sub: string;
    email: string;
    roles: UserRole[];
    partnerId?: string;
  }): Promise<TokenPair> {
    const refreshTokenId = this.generateRefreshTokenId();
    const accessTokenTtl = this.configService.get('ACCESS_TOKEN_TTL', '1h');
    const refreshTokenTtl = this.configService.get('REFRESH_TOKEN_TTL', '7d');

    const [accessToken, refreshToken] = await Promise.all([
      this.generateAccessToken(payload),
      this.generateRefreshToken({ ...payload, refreshTokenId }),
    ]);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.parseTtlToSeconds(accessTokenTtl),
    };
  }

  /**
   * 액세스 토큰을 생성합니다.
   */
  private async generateAccessToken(payload: {
    sub: string;
    email: string;
    roles: UserRole[];
    partnerId?: string;
  }): Promise<string> {
    const jwtPayload: JwtPayload = {
      sub: payload.sub,
      email: payload.email,
      roles: payload.roles,
      partnerId: payload.partnerId,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + this.parseTtlToSeconds(this.configService.get('ACCESS_TOKEN_TTL', '1h')),
      iss: this.configService.get('JWT_ISSUER'),
      aud: this.configService.get('JWT_AUDIENCE'),
    };

    return this.jwtService.sign(jwtPayload, {
      privateKey: readFileSync(
        join(process.cwd(), this.configService.get('JWT_PRIVATE_KEY_PATH') || ''),
        'utf8',
      ),
      algorithm: this.configService.get('JWT_ALG', 'RS256'),
    });
  }

  /**
   * 리프레시 토큰을 생성합니다.
   */
  private async generateRefreshToken(payload: RefreshTokenPayload): Promise<string> {
    const jwtPayload: JwtRefreshPayload = {
      sub: payload.sub,
      email: payload.email,
      roles: payload.roles,
      partnerId: payload.partnerId,
      refreshTokenId: payload.refreshTokenId,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + this.parseTtlToSeconds(this.configService.get('REFRESH_TOKEN_TTL', '7d')),
      iss: this.configService.get('JWT_ISSUER'),
      aud: this.configService.get('JWT_AUDIENCE'),
    };

    return this.jwtService.sign(jwtPayload, {
      privateKey: readFileSync(
        join(process.cwd(), this.configService.get('JWT_PRIVATE_KEY_PATH') || ''),
        'utf8',
      ),
      algorithm: this.configService.get('JWT_ALG', 'RS256'),
    });
  }

  /**
   * 리프레시 토큰을 검증하고 새로운 토큰 쌍을 생성합니다.
   */
  async refreshTokenPair(refreshToken: string): Promise<TokenPair> {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        publicKey: readFileSync(
          join(process.cwd(), this.configService.get('JWT_PUBLIC_KEY_PATH') || ''),
          'utf8',
        ),
        algorithms: [this.configService.get('JWT_ALG', 'RS256')],
        issuer: this.configService.get('JWT_ISSUER'),
        audience: this.configService.get('JWT_AUDIENCE'),
      }) as JwtRefreshPayload;

      if (!payload.refreshTokenId) {
        throw new UnauthorizedException('유효하지 않은 리프레시 토큰입니다.');
      }

      // 여기서 실제로는 DB에서 refreshTokenId가 유효한지 확인해야 합니다.
      // 현재는 간단히 토큰이 유효한지만 확인합니다.

      return this.generateTokenPair({
        sub: payload.sub,
        email: payload.email,
        roles: payload.roles || [],
        partnerId: payload.partnerId,
      });
    } catch (error) {
      throw new UnauthorizedException('유효하지 않은 리프레시 토큰입니다.');
    }
  }

  /**
   * 리프레시 토큰 ID를 생성합니다.
   */
  private generateRefreshTokenId(): string {
    return `rt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * TTL 문자열을 초 단위로 변환합니다.
   */
  private parseTtlToSeconds(ttl: string): number {
    const units = {
      s: 1,
      m: 60,
      h: 3600,
      d: 86400,
    };

    const match = ttl.match(/^(\d+)([smhd])$/);
    if (!match) {
      return 3600; // 기본값: 1시간
    }

    const [, value, unit] = match;
    return parseInt(value) * units[unit as keyof typeof units];
  }
}
