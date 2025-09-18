import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
// JWT service import removed for simplification
import {
  LoginRequest,
  LoginResponse,
  RefreshTokenRequest,
  RefreshTokenResponse,
} from '../dto/auth.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor() {}

  // Mock JWT service methods
  private mockJwtService = {
    sign: (payload: any, options?: any) => {
      const header = { alg: 'HS256', typ: 'JWT' };
      const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
      const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
      const signature = Buffer.from('mock-signature').toString('base64url');
      return `${encodedHeader}.${encodedPayload}.${signature}`;
    },
    verify: (token: string) => {
      // Mock verification - return decoded payload
      try {
        const parts = token.split('.');
        if (parts.length !== 3) throw new Error('Invalid token');
        const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
        return payload;
      } catch {
        throw new Error('Invalid token');
      }
    },
    verifyAsync: async (token: string, options?: any) => {
      return this.mockJwtService.verify(token);
    }
  };

  async login(loginRequest: LoginRequest): Promise<LoginResponse> {
    this.logger.debug(`Login attempt for email: ${loginRequest.email}`);

    // TODO: 실제 인증 로직 구현
    // 여기서는 더미 데이터로 응답
    if (loginRequest.email === 'admin@sololite.com' && loginRequest.password === 'password123') {
      const payload = {
        sub: 'admin-123',
        email: loginRequest.email,
        name: 'Admin User',
        roles: ['admin', 'super-admin'],
        permissions: ['read', 'write', 'delete'],
      };

      const accessToken = this.mockJwtService.sign(payload);
      const refreshToken = this.mockJwtService.sign(payload, { expiresIn: '7d' });

      return {
        accessToken,
        refreshToken,
        expiresIn: 3600,
        user: {
          id: 'admin-123',
          email: loginRequest.email,
          name: 'Admin User',
          roles: ['admin', 'super-admin'],
          permissions: ['read', 'write', 'delete'],
        },
        session: {
          id: 'session-123',
          expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
          ipAddress: loginRequest.ipAddress || 'unknown',
          userAgent: loginRequest.userAgent || 'unknown',
        },
      };
    }

    throw new UnauthorizedException('Invalid credentials');
  }

  async refreshToken(refreshRequest: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    this.logger.debug('Refresh token attempt');

    try {
      // TODO: 실제 토큰 검증 로직 구현
      const payload = this.mockJwtService.verify(refreshRequest.refreshToken);

      const newPayload = {
        sub: payload.sub,
        email: payload.email,
        name: payload.name,
        roles: payload.roles,
        permissions: payload.permissions,
      };

      const accessToken = this.mockJwtService.sign(newPayload);
      const refreshToken = this.mockJwtService.sign(newPayload, { expiresIn: '7d' });

      return {
        accessToken,
        refreshToken,
        expiresIn: 3600,
      };
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: string): Promise<void> {
    this.logger.debug(`Logout for user: ${userId}`);
    // TODO: 실제 로그아웃 로직 구현 (토큰 블랙리스트 등)
  }

  async validateUser(email: string, password: string): Promise<any> {
    // TODO: 실제 사용자 검증 로직 구현
    if (email === 'admin@sololite.com' && password === 'password123') {
      return {
        id: 'admin-123',
        email: 'admin@sololite.com',
        name: 'Admin User',
        roles: ['admin', 'super-admin'],
        permissions: ['read', 'write', 'delete'],
      };
    }
    return null;
  }
}
