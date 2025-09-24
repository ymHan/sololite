import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from './jwt.service';
import { UserService } from './user.service';
import { SessionService } from './session.service';
import { PermissionService } from './permission.service';
import { UserStatus } from '@libs/entities/auth-service/user.entity';
import { hashPassword, comparePassword } from '@libs/shared/utils/password.utils';
import { extractRequestInfo } from '@libs/shared/utils/request.utils';
import { Request } from 'express';

/**
 * 인증 서비스
 * 
 * 사용자 인증과 관련된 핵심 비즈니스 로직을 처리하는 서비스입니다.
 * 로그인, 로그아웃, 토큰 관리, 사용자 검증 등의 기능을 제공합니다.
 * 
 * 주요 기능:
 * - 사용자 로그인 처리
 * - JWT 토큰 생성 및 검증
 * - 사용자 세션 관리
 * - 비밀번호 검증
 * - 권한 확인
 * 
 * @Injectable AuthService
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly userService: UserService,
    private readonly sessionService: SessionService,
    private readonly permissionService: PermissionService,
  ) {}

  /**
   * 사용자 로그인을 처리합니다.
   * 
   * @param email 사용자 이메일
   * @param password 사용자 비밀번호
   * @param req Express 요청 객체 (선택사항)
   * @returns 로그인 결과 (토큰, 사용자 정보 등)
   */
  async login(email: string, password: string, req?: Request) {
    try {
      // 입력값 검증
      if (!email || !password) {
        throw new BadRequestException('Email and password are required');
      }

      // 실제 사용자 조회 로직 구현
      const user = await this.userService.findByEmail(email);
      if (!user) {
        throw new UnauthorizedException('Invalid credentials');
      }

      // 실제 비밀번호 검증 로직 구현
      const isPasswordValid = await this.userService.validatePassword(password, user.passwordHash);
      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid credentials');
      }

      // 사용자 상태 확인 (활성화, 잠금 등)
      if (user.status !== UserStatus.ACTIVE) {
        throw new UnauthorizedException('Account is not active');
      }

      // 잠금 상태 확인
      if (user.lockedUntil && user.lockedUntil > new Date()) {
        throw new UnauthorizedException('Account is locked');
      }

      // 사용자 권한 조회
      const permissions = await this.permissionService.getUserPermissions(user.id);
      const roles = await this.permissionService.getUserRoles(user.id);

      // 토큰 페이로드 생성
      const payload = {
        sub: user.id,
        email: user.email,
        roles: roles,
        permissions: permissions,
      };

      // 액세스 토큰과 리프레시 토큰 생성
      const accessToken = await this.jwtService.generateAccessToken(payload);
      const refreshToken = await this.jwtService.generateRefreshToken(payload);

      // 요청 정보 추출
      const requestInfo = req ? extractRequestInfo(req) : {
        userAgent: '',
        ipAddress: '',
        countryCode: '',
        city: '',
        deviceFingerprint: '',
        isMobile: false,
      };

      // 세션 생성
      await this.sessionService.createSession(user.id, {
        sessionTokenHash: await this.jwtService.hashToken(accessToken),
        refreshTokenHash: await this.jwtService.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7일
        userAgent: requestInfo.userAgent,
        ipAddress: requestInfo.ipAddress,
        countryCode: requestInfo.countryCode,
        city: requestInfo.city,
        deviceFingerprint: requestInfo.deviceFingerprint,
        isMobile: requestInfo.isMobile,
      });

      // 마지막 로그인 시간 업데이트
      await this.userService.updateLastLogin(user.id);

      return {
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          roles: roles,
          permissions: permissions,
        },
      };
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof UnauthorizedException) {
        throw error;
      }
      throw new Error(`Login failed: ${error.message}`);
    }
  }

  /**
   * 사용자 로그아웃을 처리합니다.
   * 
   * @param userId 사용자 ID
   * @param token 로그아웃할 토큰 (선택사항)
   * @returns 로그아웃 결과
   */
  async logout(userId: string, token?: string) {
    try {
      if (!userId) {
        throw new BadRequestException('User ID is required');
      }

      // 토큰이 제공된 경우 블랙리스트에 추가
      if (token) {
        try {
          const decoded = await this.jwtService.decodeToken(token);
          if (decoded && decoded.exp) {
            const expiresAt = new Date(decoded.exp * 1000);
            await this.jwtService.blacklistToken(token, expiresAt);
          }
        } catch (error) {
          console.warn('Failed to blacklist token during logout:', error.message);
        }
      }

      // 실제 세션 무효화 로직 구현
      await this.sessionService.invalidateUserSessions(userId);

      return {
        success: true,
        message: 'Logout successful',
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new Error(`Logout failed: ${error.message}`);
    }
  }

  /**
   * JWT 토큰을 검증합니다.
   * 
   * @param token 검증할 JWT 토큰
   * @returns 토큰 검증 결과
   */
  async validateToken(token: string) {
    try {
      if (!token) {
        throw new BadRequestException('Token is required');
      }

      // 토큰이 블랙리스트에 있는지 확인
      const isBlacklisted = await this.jwtService.isTokenBlacklisted(token);
      if (isBlacklisted) {
        throw new UnauthorizedException('Token has been revoked');
      }

      // 토큰 검증
      const payload = await this.jwtService.verifyToken(token);
      
      return {
        valid: true,
        payload,
        user: {
          userId: payload.sub,
          email: payload.email,
          roles: payload.roles || [],
          permissions: payload.permissions || [],
        },
      };
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof UnauthorizedException) {
        throw error;
      }
      throw new Error(`Token validation failed: ${error.message}`);
    }
  }

  /**
   * 사용자 권한을 확인합니다.
   * 
   * @param userId 사용자 ID
   * @param permission 필요한 권한
   * @returns 권한 확인 결과
   */
  async checkPermission(userId: string, permission: string) {
    try {
      if (!userId || !permission) {
        throw new BadRequestException('User ID and permission are required');
      }

      // 실제 권한 확인 로직 구현
      const hasPermission = await this.permissionService.checkUserPermission(userId, permission);

      return {
        hasPermission,
        permission,
        userId,
      };
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof UnauthorizedException) {
        throw error;
      }
      throw new Error(`Permission check failed: ${error.message}`);
    }
  }

  /**
   * 리프레시 토큰을 사용하여 새로운 액세스 토큰을 발급합니다.
   * 
   * @param refreshToken 리프레시 토큰
   * @returns 새로운 액세스 토큰
   */
  async refreshAccessToken(refreshToken: string) {
    try {
      if (!refreshToken) {
        throw new BadRequestException('Refresh token is required');
      }

      // 리프레시 토큰 검증
      const payload = await this.jwtService.verifyRefreshToken(refreshToken);
      
      // 실제 사용자 존재 확인
      const user = await this.userService.findById(payload.sub);
      if (!user || user.status !== UserStatus.ACTIVE) {
        throw new UnauthorizedException('User not found or inactive');
      }

      // 사용자 권한 재조회
      const permissions = await this.permissionService.getUserPermissions(user.id);
      const roles = await this.permissionService.getUserRoles(user.id);

      // 새로운 액세스 토큰 생성
      const newPayload = {
        sub: payload.sub,
        email: payload.email,
        roles: roles,
        permissions: permissions,
      };

      const newAccessToken = await this.jwtService.generateAccessToken(newPayload);

      return {
        accessToken: newAccessToken,
        user: {
          userId: payload.sub,
          email: payload.email,
          roles: roles,
          permissions: permissions,
        },
      };
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof UnauthorizedException) {
        throw error;
      }
      throw new Error(`Token refresh failed: ${error.message}`);
    }
  }

  /**
   * 사용자 비밀번호를 검증합니다.
   * 
   * @param password 평문 비밀번호
   * @param hashedPassword 해시된 비밀번호
   * @returns 비밀번호 일치 여부
   */
  async validatePassword(password: string, hashedPassword: string): Promise<boolean> {
    try {
      return await comparePassword(password, hashedPassword);
    } catch (error) {
      throw new Error(`Password validation failed: ${error.message}`);
    }
  }

  /**
   * 비밀번호를 해시합니다.
   * 
   * @param password 평문 비밀번호
   * @returns 해시된 비밀번호
   */
  async hashPassword(password: string): Promise<string> {
    try {
      return await hashPassword(password);
    } catch (error) {
      throw new Error(`Password hashing failed: ${error.message}`);
    }
  }
}