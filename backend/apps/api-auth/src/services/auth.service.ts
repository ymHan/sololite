import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  UserEntity,
  UserSessionEntity,
  UserLoginAttemptEntity,
  LoginAttempt,
} from '@libs/entities/auth-service';
import { UserService } from './user.service';
import { SessionService } from './session.service';
import { SagaOrchestrator, ReadWriteSplitService, SagaDefinition, SagaStep } from '@libs/saga';
import { WinstonLoggerService } from '@libs/shared';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly userService: UserService,
    private readonly sessionService: SessionService,
    private readonly sagaOrchestrator: SagaOrchestrator,
    private readonly readWriteSplit: ReadWriteSplitService,
    private readonly logger: WinstonLoggerService,
  ) {}

  async login(
    email: string,
    password: string,
    deviceFingerprint?: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    this.logger.debug(`Login attempt for email: ${email}`, 'AuthService');

    // Saga 패턴으로 로그인 프로세스 정의
    const loginSaga: SagaDefinition<any> = {
      sagaId: 'UserLogin',
      steps: [
        {
          name: 'validateUser',
          execute: async (data) => {
            const user = await this.userService.findByEmail(email);
            if (!user) {
              throw new UnauthorizedException('Invalid credentials');
            }
            return { user };
          },
          compensate: async () => {
            // 사용자 검증 실패 시 보상 작업 없음
          },
        },
        {
          name: 'validatePassword',
          execute: async (data) => {
            const isPasswordValid = await bcrypt.compare(password, data.user.passwordHash);
            if (!isPasswordValid) {
              throw new UnauthorizedException('Invalid credentials');
            }
            return { passwordValid: true };
          },
          compensate: async () => {
            // 비밀번호 검증 실패 시 보상 작업 없음
          },
        },
        {
          name: 'checkAccountStatus',
          execute: async (data) => {
            if (!data.user.isActive) {
              throw new UnauthorizedException('Account is inactive');
            }
            return { accountActive: true };
          },
          compensate: async () => {
            // 계정 상태 확인 실패 시 보상 작업 없음
          },
        },
        {
          name: 'createSession',
          execute: async (data) => {
            const session = await this.sessionService.createSession(
              data.user.id,
              deviceFingerprint,
              ipAddress,
              userAgent,
            );
            return { session };
          },
          compensate: async (data) => {
            // 세션 생성 실패 시 보상 작업 없음
          },
        },
        {
          name: 'generateTokens',
          execute: async (data) => {
            const payload = {
              sub: data.user.id,
              email: data.user.email,
              name: data.user.name,
              role: data.user.role,
              sessionId: data.session.id,
            };

            const accessToken = this.jwtService.sign(payload, { expiresIn: '15m' });
            const refreshToken = this.jwtService.sign(
              { sub: data.user.id, sessionId: data.session.id },
              { expiresIn: '7d' },
            );
            return { accessToken, refreshToken };
          },
          compensate: async () => {
            // 토큰 생성 실패 시 보상 작업 없음
          },
        },
        {
          name: 'recordLoginAttempt',
          execute: async (data) => {
            await this.recordLoginAttempt(email, true, ipAddress, userAgent, 'Login successful');
            return { loginRecorded: true };
          },
          compensate: async () => {
            // 로그인 기록 실패 시 보상 작업 없음
          },
        },
      ],
    };

    try {
      const result = await this.sagaOrchestrator.executeSaga(loginSaga, {});

      this.logger.logBusinessEvent(
        'USER_LOGIN_SUCCESS',
        {
          email,
          userId: result.data?.user?.id,
        },
        'AuthService',
      );

      return {
        accessToken: result.data?.accessToken,
        refreshToken: result.data?.refreshToken,
        user: {
          id: result.data?.user?.id,
          email: result.data?.user?.email,
          name: result.data?.user?.displayName,
          roles: result.data?.user?.roles,
          status: result.data?.user?.status,
          createdAt: result.data?.user?.createdAt,
        },
      };
    } catch (error) {
      // 로그인 실패 기록
      await this.recordLoginAttempt(email, false, ipAddress, userAgent, error.message);
      throw error;
    }
  }

  async register(
    email: string,
    password: string,
    name: string,
    phone?: string,
    deviceFingerprint?: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    this.logger.debug(`Registration attempt for email: ${email}`, 'AuthService');

    // 이메일 중복 확인
    const existingUser = await this.userService.findByEmail(email);
    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    // 비밀번호 해시화
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 사용자 생성
    const user = await this.readWriteSplit.runWriteTransaction(async (manager) => {
      const newUser = manager.create(UserEntity, {
        email,
        passwordHash,
        name,
        phone,
        role: 'user',
        isActive: true,
        emailVerified: false,
        lastLoginAt: null,
        loginCount: 0,
        failedLoginCount: 0,
        lastFailedLoginAt: null,
        passwordChangedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      return await manager.save(newUser);
    });

    this.logger.logBusinessEvent(
      'USER_REGISTRATION_SUCCESS',
      {
        email,
        userId: user.id,
      },
      'AuthService',
    );

    return {
      id: user.id,
      email: user.email,
      name: user.displayName,
      roles: user.roles,
      status: user.status,
      createdAt: user.createdAt,
    };
  }

  async refreshToken(refreshToken: string, deviceFingerprint?: string) {
    try {
      const payload = this.jwtService.verify(refreshToken);
      const { sub: userId, sessionId } = payload;

      // 세션 검증
      const session = await this.sessionService.validateSession(sessionId, deviceFingerprint);
      if (!session) {
        throw new UnauthorizedException('Invalid session');
      }

      // 사용자 조회
      const user = await this.userService.findById(userId);
      if (!user || user.status !== 'active') {
        throw new UnauthorizedException('User not found or inactive');
      }

      // 새 토큰 생성
      const newPayload = {
        sub: user.id,
        email: user.email,
        name: user.displayName,
        roles: user.roles,
        sessionId: session.id,
      };

      const newAccessToken = this.jwtService.sign(newPayload, { expiresIn: '15m' });
      const newRefreshToken = this.jwtService.sign(
        { sub: user.id, sessionId: session.id },
        { expiresIn: '7d' },
      );

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken);
      const { sessionId } = payload;

      await this.sessionService.invalidateSession(sessionId);
      this.logger.log(`User logged out successfully`);
    } catch (error) {
      this.logger.warn(`Logout failed: ${error.message}`);
    }
  }

  async validateToken(token: string) {
    try {
      const payload = this.jwtService.verify(token);
      const { sub: userId, sessionId } = payload;

      // 세션 검증
      const session = await this.sessionService.validateSession(sessionId);
      if (!session) {
        throw new UnauthorizedException('Invalid session');
      }

      // 사용자 조회
      const user = await this.userService.findById(userId);
      if (!user || user.status !== 'active') {
        throw new UnauthorizedException('User not found or inactive');
      }

      return {
        id: user.id,
        email: user.email,
        name: user.displayName,
        roles: user.roles,
        status: user.status,
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }

  private async recordLoginAttempt(
    email: string,
    success: boolean,
    ipAddress?: string,
    userAgent?: string,
    reason?: string,
  ) {
    try {
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        const attempt = manager.create(LoginAttempt, {
          email,
          success,
          ipAddress,
          userAgent,
          reason,
          attemptedAt: new Date(),
          createdAt: new Date(),
        });

        await manager.save(attempt);
      });
    } catch (error) {
      this.logger.error(`Failed to record login attempt: ${error.message}`);
    }
  }
}
