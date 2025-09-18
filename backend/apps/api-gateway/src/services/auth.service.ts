import { Injectable, Logger, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import {
  LoginRequest,
  LoginResponse,
  RefreshTokenRequest,
  RefreshTokenResponse,
} from '../dto/auth.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly blacklistedTokens = new Set<string>();

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async login(loginRequest: LoginRequest): Promise<LoginResponse> {
    this.logger.debug(`Login attempt for email: ${loginRequest.email}`);

    try {
      // 사용자 검증
      const user = await this.validateUser(loginRequest.email, loginRequest.password);
      if (!user) {
        throw new UnauthorizedException('Invalid credentials');
      }

      // JWT 페이로드 생성
      const payload = {
        sub: user.id,
        email: user.email,
        name: user.name,
        roles: user.roles,
        permissions: user.permissions,
        iat: Math.floor(Date.now() / 1000),
      };

      // 토큰 생성
      const accessToken = this.jwtService.sign(payload, {
        expiresIn: this.configService.get('JWT_ACCESS_EXPIRES_IN', '1h'),
      });

      const refreshToken = this.jwtService.sign(
        { sub: user.id, type: 'refresh' },
        {
          expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_IN', '7d'),
        }
      );

      // 세션 정보 생성
      const sessionId = this.generateSessionId();
      const expiresAt = new Date(Date.now() + 3600 * 1000); // 1시간

      this.logger.log(`User ${user.email} logged in successfully`);

      return {
        accessToken,
        refreshToken,
        expiresIn: 3600,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          roles: user.roles,
          permissions: user.permissions,
        },
        session: {
          id: sessionId,
          expiresAt: expiresAt.toISOString(),
          ipAddress: loginRequest.ipAddress || 'unknown',
          userAgent: loginRequest.userAgent || 'unknown',
        },
      };
    } catch (error) {
      this.logger.error(`Login failed for ${loginRequest.email}: ${error.message}`);
      throw error;
    }
  }

  async refreshToken(refreshRequest: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    this.logger.debug('Refresh token attempt');

    try {
      // 리프레시 토큰 검증
      const payload = this.jwtService.verify(refreshRequest.refreshToken);
      
      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid token type');
      }

      // 사용자 정보 조회 (실제 구현에서는 DB에서 조회)
      const user = await this.getUserById(payload.sub);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      // 새로운 액세스 토큰 생성
      const newPayload = {
        sub: user.id,
        email: user.email,
        name: user.name,
        roles: user.roles,
        permissions: user.permissions,
        iat: Math.floor(Date.now() / 1000),
      };

      const accessToken = this.jwtService.sign(newPayload, {
        expiresIn: this.configService.get('JWT_ACCESS_EXPIRES_IN', '1h'),
      });

      // 새로운 리프레시 토큰 생성
      const newRefreshToken = this.jwtService.sign(
        { sub: user.id, type: 'refresh' },
        {
          expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_IN', '7d'),
        }
      );

      this.logger.log(`Token refreshed for user ${user.email}`);

      return {
        accessToken,
        refreshToken: newRefreshToken,
        expiresIn: 3600,
      };
    } catch (error) {
      this.logger.error(`Token refresh failed: ${error.message}`);
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: string, token?: string): Promise<void> {
    this.logger.debug(`Logout for user: ${userId}`);

    try {
      // 토큰 블랙리스트에 추가
      if (token) {
        this.blacklistedTokens.add(token);
      }

      // 세션 무효화 (실제 구현에서는 DB에서 세션 삭제)
      this.logger.log(`User ${userId} logged out successfully`);
    } catch (error) {
      this.logger.error(`Logout failed for user ${userId}: ${error.message}`);
      throw error;
    }
  }

  async validateUser(email: string, password: string): Promise<any> {
    try {
      // 실제 구현에서는 DB에서 사용자 조회
      // 여기서는 하드코딩된 사용자 데이터 사용
      const users = [
        {
          id: 'admin-123',
          email: 'admin@sololite.com',
          password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password123
          name: 'Admin User',
          roles: ['admin', 'super-admin'],
          permissions: ['read', 'write', 'delete'],
        },
        {
          id: 'user-456',
          email: 'user@sololite.com',
          password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password123
          name: 'Regular User',
          roles: ['user'],
          permissions: ['read'],
        },
      ];

      const user = users.find(u => u.email === email);
      if (!user) {
        return null;
      }

      // 비밀번호 검증
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return null;
      }

      // 비밀번호 제외하고 반환
      const { password: _, ...userWithoutPassword } = user;
      return userWithoutPassword;
    } catch (error) {
      this.logger.error(`User validation failed: ${error.message}`);
      return null;
    }
  }

  async getUserById(userId: string): Promise<any> {
    // 실제 구현에서는 DB에서 사용자 조회
    const users = [
      {
        id: 'admin-123',
        email: 'admin@sololite.com',
        name: 'Admin User',
        roles: ['admin', 'super-admin'],
        permissions: ['read', 'write', 'delete'],
      },
      {
        id: 'user-456',
        email: 'user@sololite.com',
        name: 'Regular User',
        roles: ['user'],
        permissions: ['read'],
      },
    ];

    return users.find(u => u.id === userId);
  }

  async verifyToken(token: string): Promise<any> {
    try {
      // 블랙리스트 확인
      if (this.blacklistedTokens.has(token)) {
        throw new UnauthorizedException('Token has been revoked');
      }

      return this.jwtService.verify(token);
    } catch (error) {
      this.logger.error(`Token verification failed: ${error.message}`);
      throw new UnauthorizedException('Invalid token');
    }
  }

  async revokeToken(token: string): Promise<void> {
    this.blacklistedTokens.add(token);
    this.logger.log('Token revoked successfully');
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  async hashPassword(password: string): Promise<string> {
    const saltRounds = this.configService.get('BCRYPT_SALT_ROUNDS', 10);
    return bcrypt.hash(password, saltRounds);
  }

  async comparePassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }
}
