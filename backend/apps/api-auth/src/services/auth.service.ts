import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Inject,
  OnModuleInit,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ClientGrpc } from '@nestjs/microservices';
import { LoginAttempt, User } from '@libs/entities/auth-service';
import { UserService } from './user.service';
import { SessionService } from './session.service';
import { SagaOrchestrator, ReadWriteSplitService, SagaDefinition } from '@libs/saga';
import { WinstonLoggerService, comparePassword, hashPassword } from '@libs/shared';
import { firstValueFrom, Observable } from 'rxjs';

// Admin Service gRPC 인터페이스
interface AdminValidateResponse {
  success: boolean;
  message: string;
  admin?: {
    id: string;
    email: string;
    display_name: string;
    status: string;
    is_super_admin: boolean;
    created_at: string;
  };
  permissions: string[];
}

interface AdminServiceGrpc {
  validateAdmin(data: { email: string; password: string }): Observable<AdminValidateResponse>;
}

/**
 * 인증 서비스
 *
 * 사용자 인증과 관련된 핵심 비즈니스 로직을 처리하는 서비스입니다.
 * Saga 패턴을 활용하여 분산 트랜잭션을 관리하고, 안전한 인증 프로세스를 제공합니다.
 *
 * 주요 기능:
 * - 사용자 로그인/로그아웃 처리
 * - 회원가입 처리
 * - JWT 토큰 생성 및 검증
 * - 리프레시 토큰 관리
 * - 로그인 시도 기록 및 보안 관리
 * - 비밀번호 해시화 및 검증
 *
 * 보안을 위해 bcrypt를 사용하여 비밀번호를 해시화하며,
 * 실패한 로그인 시도를 기록하여 보안 위협을 모니터링합니다.
 */
@Injectable()
export class AuthService implements OnModuleInit {
  private adminService: AdminServiceGrpc;

  constructor(
    private readonly jwtService: JwtService,
    private readonly userService: UserService,
    private readonly sessionService: SessionService,
    private readonly sagaOrchestrator: SagaOrchestrator,
    private readonly readWriteSplit: ReadWriteSplitService,
    private readonly logger: WinstonLoggerService,
    @Inject('ADMIN_SERVICE') private readonly adminClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.adminService = this.adminClient.getService<AdminServiceGrpc>('AdminService');
  }

  async login(
    email: string,
    password: string,
    deviceFingerprint?: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    this.logger.debug(`Login attempt for email: ${email}`, 'AuthService');

    // Saga 패턴으로 로그인 프로세스 정의
    const loginSaga: SagaDefinition<unknown> = {
      sagaId: 'UserLogin',
      steps: [
        {
          name: 'validateUser',
          execute: async (_data: unknown) => {
            // 1. 일반 사용자 확인
            let user = await this.userService.findByEmail(email);
            let userType = 'USER';
            let permissions: string[] = [];

            // 2. 일반 사용자가 없으면 Admin 확인
            if (!user) {
              try {
                this.logger.debug(`Checking admin for email: ${email}`, 'AuthService');
                const adminResponse = await firstValueFrom<AdminValidateResponse>(
                  this.adminService.validateAdmin({ email, password }),
                );

                this.logger.debug(
                  `Admin service response for ${email}: success=${adminResponse.success}, message=${adminResponse.message}`,
                  'AuthService',
                );

                if (adminResponse.success && adminResponse.admin) {
                  this.logger.debug(`Admin found: ${email}`, 'AuthService');

                  this.logger.debug(
                    `Admin status from gRPC: ${adminResponse.admin.status} (type: ${typeof adminResponse.admin.status})`,
                    'AuthService',
                  );

                  // proto enum AdminStatus를 문자열로 변환
                  const statusEnumToString: Record<string, string> = {
                    ADMIN_STATUS_ACTIVE: 'active',
                    ADMIN_STATUS_LOCKED: 'locked',
                    ADMIN_STATUS_SUSPENDED: 'suspended',
                    ADMIN_STATUS_PENDING: 'pending',
                    ADMIN_STATUS_EXPIRED: 'expired',
                  };

                  const statusNumberToString: Record<number, string> = {
                    1: 'active',
                    2: 'locked',
                    3: 'suspended',
                    4: 'pending',
                    5: 'expired',
                  };

                  let statusString = 'inactive';
                  if (typeof adminResponse.admin.status === 'string') {
                    statusString = statusEnumToString[adminResponse.admin.status] || 'inactive';
                  } else if (typeof adminResponse.admin.status === 'number') {
                    statusString = statusNumberToString[adminResponse.admin.status] || 'inactive';
                  }

                  this.logger.debug(
                    `Converted status: statusString=${statusString}, isActive=${statusString === 'active'}`,
                    'AuthService',
                  );

                  // Admin 정보를 User 형식으로 변환
                  user = {
                    id: adminResponse.admin.id,
                    email: adminResponse.admin.email,
                    displayName: adminResponse.admin.display_name,
                    passwordHash: 'N/A', // 이미 검증됨
                    isActive: statusString === 'active',
                    role: adminResponse.admin.is_super_admin ? 'SUPER_ADMIN' : 'ADMIN',
                    status: statusString,
                    createdAt: adminResponse.admin.created_at,
                  } as unknown as User;
                  userType = 'ADMIN';
                  permissions = adminResponse.permissions || [];

                  this.logger.debug(
                    `Admin permissions from gRPC: ${permissions.length} permissions`,
                    'AuthService',
                  );
                } else {
                  this.logger.debug(
                    `Admin not found or validation failed for ${email}: ${adminResponse.message}`,
                    'AuthService',
                  );
                }
              } catch (error) {
                this.logger.error(
                  `Admin validation error for ${email}: ${(error as Error).message}`,
                  (error as Error).stack,
                  'AuthService',
                );
              }
            }

            if (!user) {
              throw new UnauthorizedException('Invalid credentials');
            }

            return { user, userType, permissions, passwordAlreadyValidated: userType === 'ADMIN' };
          },
          compensate: async () => {
            // 사용자 검증 실패 시 보상 작업 없음
          },
        },
        {
          name: 'validatePassword',
          execute: async (data: Record<string, unknown>) => {
            // Admin은 이미 비밀번호 검증됨
            if (data.passwordAlreadyValidated) {
              return { passwordValid: true };
            }

            const isPasswordValid = await comparePassword(
              password,
              (data.user as User).passwordHash,
            );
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
          execute: async (data: Record<string, unknown>) => {
            if ((data.user as User).status !== 'active') {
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
          execute: async (data: Record<string, unknown>) => {
            // Admin 사용자는 세션을 생성하지 않음 (admin.admins 테이블 사용)
            if (data.userType === 'ADMIN') {
              return { session: { id: 'admin-session-' + Date.now() } };
            }

            const session = await this.sessionService.createSession(
              (data.user as User).id,
              deviceFingerprint,
              ipAddress,
              userAgent,
            );
            return { session };
          },
          compensate: async (_data) => {
            // 세션 생성 실패 시 보상 작업 없음
          },
        },
        {
          name: 'generateTokens',
          execute: async (data: Record<string, unknown>) => {
            const user = data.user as User;
            const session = data.session as { id: string };
            const payload = {
              sub: user.id,
              email: user.email,
              name: user.displayName,
              roles: user.roles,
              userType: (data.userType as string) || 'USER',
              permissions: (data.permissions as string[]) || [],
              sessionId: session.id,
            };

            const accessToken = this.jwtService.sign(payload, { expiresIn: '15m' });
            const refreshToken = this.jwtService.sign(
              { sub: user.id, sessionId: session.id, userType: data.userType },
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
          execute: async (_data: unknown) => {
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

      // Saga 실행 실패 체크
      if (!result.success) {
        const errorMessage = result.error?.message || 'Login failed';
        throw result.error || new UnauthorizedException(errorMessage);
      }

      const resultData = result.data as Record<string, unknown>;
      const resultUser = resultData.user as User;

      this.logger.logBusinessEvent(
        'USER_LOGIN_SUCCESS',
        {
          email,
          userId: resultUser?.id,
        },
        'AuthService',
      );

      return {
        accessToken: resultData.accessToken as string,
        refreshToken: resultData.refreshToken as string,
        user: {
          id: resultUser?.id,
          email: resultUser?.email,
          name: resultUser?.displayName,
          roles: resultUser?.roles,
          status: resultUser?.status,
          createdAt: resultUser?.createdAt,
        },
      };
    } catch (error) {
      // 로그인 실패 기록
      this.logger.error(
        `Login failed for ${email}: ${(error as Error).message}`,
        (error as Error).stack,
        'AuthService',
      );
      await this.recordLoginAttempt(email, false, ipAddress, userAgent, (error as Error).message);
      throw error;
    }
  }

  async register(
    email: string,
    password: string,
    name: string,
    phone?: string,
    _deviceFingerprint?: string,
    _ipAddress?: string,
    _userAgent?: string,
  ) {
    this.logger.debug(`Registration attempt for email: ${email}`, 'AuthService');

    // 이메일 중복 확인
    const existingUser = await this.userService.findByEmail(email);
    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    // 비밀번호 해시화
    const passwordHash = await hashPassword(password);

    // 사용자 생성
    const user = (await this.readWriteSplit.runWriteTransaction(async (manager) => {
      const newUser = manager.create(User, {
        email,
        passwordHash,
        name,
        phone,
        role: 'user',
        isActive: true,
        emailVerified: false,
        lastLoginAt: undefined,
        loginCount: 0,
        failedLoginCount: 0,
        lastFailedLoginAt: undefined,
        passwordChangedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      return await manager.save(newUser);
    })) as User;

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
    } catch (_error) {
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
      this.logger.warn(`Logout failed: ${(error as Error).message}`);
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
    } catch (_error) {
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
      this.logger.error(`Failed to record login attempt: ${(error as Error).message}`);
    }
  }
}
