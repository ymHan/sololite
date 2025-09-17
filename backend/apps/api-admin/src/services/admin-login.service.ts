import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminSessionService } from './admin-session.service';
import { AdminLoginAttemptService } from './admin-login-attempt.service';
import { SecurityPolicyService } from './security-policy.service';
import { IpAccessControlService } from './ip-access-control.service';
import { LoginDto } from '../dto/admin.dto';
import { Admin, AdminStatus } from '@libs/entities/admin-service';
import { LoginResult } from '@libs/entities/admin-service/admin-login-attempt.entity';

export interface LoginResponse {
  success: boolean;
  message: string;
  admin?: Admin;
  session?: any;
  errorCode?: string;
  mfaRequired?: boolean;
  lockoutUntil?: Date;
  riskScore?: number;
}

export interface RiskAssessment {
  score: number;
  factors: string[];
  recommendation: 'allow' | 'require_mfa' | 'block';
}

@Injectable()
export class AdminLoginService {
  private readonly logger = new Logger(AdminLoginService.name);

  constructor(
    private readonly adminService: AdminService,
    private readonly adminSessionService: AdminSessionService,
    private readonly adminLoginAttemptService: AdminLoginAttemptService,
    private readonly securityPolicyService: SecurityPolicyService,
    private readonly ipAccessControlService: IpAccessControlService,
  ) {}

  async login(loginDto: LoginDto): Promise<LoginResponse> {
    this.logger.debug(`Login attempt for: ${loginDto.email}`);

    try {
      // 1. IP 접근 제어 확인
      const ipAccessResult = await this.checkIpAccess(loginDto.ipAddress);
      if (!ipAccessResult.allowed) {
        await this.recordFailedLogin(loginDto, LoginResult.IP_BLOCKED, ipAccessResult.reason);
        return {
          success: false,
          message: ipAccessResult.reason || 'IP access denied',
          errorCode: 'IP_BLOCKED',
        };
      }

      // 2. 관리자 조회
      const admin = await this.adminService.findByEmail(loginDto.email);
      if (!admin) {
        await this.recordFailedLogin(loginDto, LoginResult.INVALID_CREDENTIALS);
        return {
          success: false,
          message: 'Invalid credentials',
          errorCode: 'INVALID_CREDENTIALS',
        };
      }

      // 3. 계정 상태 확인
      const accountStatus = await this.adminService.checkAccountLock(admin);
      if (accountStatus.isLocked) {
        await this.recordFailedLogin(loginDto, LoginResult.ACCOUNT_LOCKED, accountStatus.reason);
        return {
          success: false,
          message: accountStatus.reason,
          errorCode: 'ACCOUNT_LOCKED',
        };
      }

      // 4. 비밀번호 검증
      const passwordValid = await this.adminService.validateCredentials(loginDto);
      if (!passwordValid) {
        await this.adminService.incrementFailedAttempts(admin);
        await this.recordFailedLogin(loginDto, LoginResult.INVALID_CREDENTIALS);
        
        // 계정 잠금 확인
        const updatedAdmin = await this.adminService.findOne(admin.id);
        if (updatedAdmin.status === AdminStatus.LOCKED) {
          return {
            success: false,
            message: 'Account locked due to too many failed attempts',
            errorCode: 'ACCOUNT_LOCKED',
            lockoutUntil: updatedAdmin.lockedUntil,
          };
        }

        return {
          success: false,
          message: 'Invalid credentials',
          errorCode: 'INVALID_CREDENTIALS',
        };
      }

      // 5. 위험도 평가
      const riskAssessment = await this.assessRisk(admin, loginDto);
      this.logger.debug(`Risk assessment: ${riskAssessment.score}/100 - ${riskAssessment.recommendation}`);

      // 6. MFA 확인
      if (admin.mfaEnabled) {
        if (!loginDto.mfaCode) {
          await this.recordFailedLogin(loginDto, LoginResult.MFA_REQUIRED);
          return {
            success: false,
            message: 'MFA verification required',
            errorCode: 'MFA_REQUIRED',
            mfaRequired: true,
          };
        }

        const mfaValid = await this.validateMfa(admin, loginDto.mfaCode);
        if (!mfaValid) {
          await this.recordFailedLogin(loginDto, LoginResult.MFA_INVALID);
          return {
            success: false,
            message: 'Invalid MFA code',
            errorCode: 'MFA_INVALID',
          };
        }
      }

      // 7. 위험도에 따른 처리
      if (riskAssessment.recommendation === 'block') {
        await this.handleHighRiskLogin(admin, loginDto, riskAssessment);
        await this.recordFailedLogin(loginDto, LoginResult.RATE_LIMITED);
        return {
          success: false,
          message: 'Login blocked due to high risk assessment',
          errorCode: 'HIGH_RISK_BLOCKED',
          riskScore: riskAssessment.score,
        };
      }

      if (riskAssessment.recommendation === 'require_mfa' && !admin.mfaEnabled) {
        await this.recordFailedLogin(loginDto, LoginResult.MFA_REQUIRED);
        return {
          success: false,
          message: 'MFA required due to risk assessment',
          errorCode: 'MFA_REQUIRED',
          mfaRequired: true,
          riskScore: riskAssessment.score,
        };
      }

      // 8. 세션 관리
      const sessionResult = await this.manageSessions(admin, loginDto);
      if (!sessionResult.success) {
        return sessionResult;
      }

      // 9. 성공적인 로그인 처리
      await this.handleSuccessfulLogin(admin, loginDto, sessionResult.session);

      return {
        success: true,
        message: 'Login successful',
        admin,
        session: sessionResult.session,
        riskScore: riskAssessment.score,
      };

    } catch (error) {
      this.logger.error(`Login error: ${error.message}`, error.stack);
      return {
        success: false,
        message: 'Internal server error',
        errorCode: 'INTERNAL_ERROR',
      };
    }
  }

  private async checkIpAccess(ipAddress?: string): Promise<{ allowed: boolean; reason?: string }> {
    if (!ipAddress) {
      return { allowed: true }; // IP가 없으면 허용
    }

    try {
      return await this.ipAccessControlService.checkIpAccess({ ipAddress });
    } catch (error) {
      this.logger.warn(`IP access check failed: ${error.message}`);
      return { allowed: true }; // 에러 시 허용
    }
  }

  private async assessRisk(admin: Admin, loginDto: LoginDto): Promise<RiskAssessment> {
    let score = 0;
    const factors: string[] = [];

    // 1. IP 주소 분석
    if (loginDto.ipAddress) {
      const ipAccess = await this.ipAccessControlService.checkIpAccess({ ipAddress: loginDto.ipAddress });
      if (ipAccess.reason?.includes('blacklist')) {
        score += 50;
        factors.push('IP in blacklist');
      }
    }

    // 2. 지리적 위치 분석
    const lastLoginIp = admin.lastLoginIp;
    if (lastLoginIp && loginDto.ipAddress && lastLoginIp !== loginDto.ipAddress) {
      score += 20;
      factors.push('Different IP from last login');
    }

    // 3. 디바이스 지문 분석
    if (loginDto.deviceFingerprint) {
      const recentSessions = await this.adminSessionService.findByAdmin(admin.id);
      const knownDevices = recentSessions.map(s => s.deviceFingerprint).filter(Boolean);
      if (!knownDevices.includes(loginDto.deviceFingerprint)) {
        score += 15;
        factors.push('Unknown device');
      }
    }

    // 4. 시간대 분석
    const hour = new Date().getHours();
    if (hour < 6 || hour > 22) {
      score += 10;
      factors.push('Unusual login time');
    }

    // 5. 실패 시도 이력
    const recentAttempts = await this.adminLoginAttemptService.findRecentFailedAttempts(admin.id, 24);
    if (recentAttempts.length > 3) {
      score += 25;
      factors.push('Multiple recent failed attempts');
    }

    // 6. User Agent 분석
    if (loginDto.userAgent) {
      const isMobile = /Mobile|Android|iPhone|iPad/.test(loginDto.userAgent);
      const recentSessions = await this.adminSessionService.findByAdmin(admin.id);
      const recentMobileSessions = recentSessions.filter(s => s.isMobile);
      
      if (isMobile && recentMobileSessions.length === 0) {
        score += 15;
        factors.push('First mobile login');
      }
    }

    // 권장사항 결정
    let recommendation: 'allow' | 'require_mfa' | 'block';
    if (score >= 80) {
      recommendation = 'block';
    } else if (score >= 50) {
      recommendation = 'require_mfa';
    } else {
      recommendation = 'allow';
    }

    return { score, factors, recommendation };
  }

  private async validateMfa(admin: Admin, mfaCode: string): Promise<boolean> {
    if (!admin.mfaSecret) {
      return false;
    }

    // TOTP 검증 로직 (실제 구현에서는 speakeasy 등을 사용)
    // 여기서는 간단한 예시
    try {
      // TODO: 실제 TOTP 검증 로직 구현
      return mfaCode.length === 6 && /^\d+$/.test(mfaCode);
    } catch (error) {
      this.logger.error(`MFA validation error: ${error.message}`);
      return false;
    }
  }

  private async manageSessions(admin: Admin, loginDto: LoginDto): Promise<{ success: boolean; session?: any; message?: string; errorCode?: string }> {
    try {
      const maxSessions = await this.securityPolicyService.getMaxSessions();
      const activeSessions = await this.adminSessionService.findActiveByAdmin(admin.id);

      if (activeSessions.length >= maxSessions) {
        // 가장 오래된 세션 제거
        const oldestSession = activeSessions.sort((a, b) => 
          a.lastSeenAt.getTime() - b.lastSeenAt.getTime()
        )[0];
        
        await this.adminSessionService.remove(oldestSession.id);
      }

      // 새 세션 생성
      const session = await this.adminSessionService.create({
        adminId: admin.id,
        userAgent: loginDto.userAgent,
        ipAddress: loginDto.ipAddress,
        deviceFingerprint: loginDto.deviceFingerprint,
      });

      return { success: true, session };
    } catch (error) {
      this.logger.error(`Session management error: ${error.message}`);
      return {
        success: false,
        message: 'Failed to create session',
        errorCode: 'SESSION_ERROR',
      };
    }
  }

  private async handleSuccessfulLogin(admin: Admin, loginDto: LoginDto, session: any): Promise<void> {
    try {
      // 실패 시도 횟수 리셋
      await this.adminService.resetFailedAttempts(admin);

      // 마지막 로그인 정보 업데이트
      await this.adminService.updateLastLogin(admin.id);

      // 성공적인 로그인 시도 기록
      await this.adminLoginAttemptService.recordSuccessfulLogin(
        admin.id,
        admin.email,
        loginDto.ipAddress,
        loginDto.userAgent,
        session.id,
      );

      this.logger.log(`Successful login for admin: ${admin.email}`);
    } catch (error) {
      this.logger.error(`Error handling successful login: ${error.message}`);
    }
  }

  private async handleHighRiskLogin(admin: Admin, loginDto: LoginDto, riskAssessment: RiskAssessment): Promise<void> {
    try {
      // 고위험 로그인 시도 시 임시 계정 잠금
      await this.adminService.lockAdminWithDuration({
        adminId: admin.id,
        durationMinutes: 30,
        reason: `High risk login detected: ${riskAssessment.factors.join(', ')}`,
      });

      // IP 차단 고려
      if (loginDto.ipAddress && riskAssessment.score >= 90) {
        await this.ipAccessControlService.addToBlacklist(
          loginDto.ipAddress,
          `High risk login attempt: ${riskAssessment.factors.join(', ')}`,
          new Date(Date.now() + 24 * 60 * 60 * 1000) // 24시간 차단
        );
      }

      this.logger.warn(`High risk login blocked for admin: ${admin.email}, score: ${riskAssessment.score}`);
    } catch (error) {
      this.logger.error(`Error handling high risk login: ${error.message}`);
    }
  }

  private async recordFailedLogin(loginDto: LoginDto, result: LoginResult, errorMessage?: string): Promise<void> {
    try {
      await this.adminLoginAttemptService.recordFailedLogin(
        loginDto.email,
        result,
        loginDto.ipAddress,
        loginDto.userAgent,
        errorMessage,
      );
    } catch (error) {
      this.logger.error(`Error recording failed login: ${error.message}`);
    }
  }

  async logout(sessionId: string): Promise<{ success: boolean; message: string }> {
    try {
      await this.adminSessionService.remove(sessionId);
      return {
        success: true,
        message: 'Logout successful',
      };
    } catch (error) {
      this.logger.error(`Logout error: ${error.message}`);
      return {
        success: false,
        message: 'Logout failed',
      };
    }
  }

  async refreshSession(sessionId: string): Promise<{ success: boolean; session?: any; message?: string }> {
    try {
      const session = await this.adminSessionService.refresh(sessionId);
      if (!session) {
        return {
          success: false,
          message: 'Session not found or expired',
        };
      }

      return {
        success: true,
        session,
        message: 'Session refreshed successfully',
      };
    } catch (error) {
      this.logger.error(`Session refresh error: ${error.message}`);
      return {
        success: false,
        message: 'Session refresh failed',
      };
    }
  }
}
