import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { Partner, PartnerStatus } from '../api-partner-service/src/partner/partner.entity';
import { ApiKey, ApiKeyStatus } from '../api-partner-service/src/partner/api-key.entity';
import { ApiKeyHistory } from '../api-partner-service/src/partner/api-key-history.entity';
import { Admin } from '../api-admin-service/src/admin/admin.entity';
import { AdminSession } from '../api-admin-service/src/admin/admin-session.entity';
import { AdminLoginAttempt } from '../api-admin-service/src/admin/admin-login-attempt.entity';
import * as bcrypt from 'bcrypt';

export interface PartnerAuthResult {
  partner: Partner;
  apiKey: ApiKey;
  accessToken: string;
}

export interface AdminAuthResult {
  admin: Admin;
  accessToken: string;
  refreshToken: string;
}

export interface ValidateAuthCodeResult {
  isValid: boolean;
  partner?: Partner;
  apiKey?: ApiKey;
  error?: string;
}

export interface ValidateAdminCredentialsResult {
  isValid: boolean;
  admin?: Admin;
  error?: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Partner) private partnerRepo: Repository<Partner>,
    @InjectRepository(ApiKey) private apiKeyRepo: Repository<ApiKey>,
    @InjectRepository(ApiKeyHistory) private apiKeyHistoryRepo: Repository<ApiKeyHistory>,
    @InjectRepository(Admin) private adminRepo: Repository<Admin>,
    @InjectRepository(AdminSession) private adminSessionRepo: Repository<AdminSession>,
    @InjectRepository(AdminLoginAttempt) private adminLoginAttemptRepo: Repository<AdminLoginAttempt>,
    private jwtService: JwtService,
  ) {}

  /**
   * 파트너 인증코드 검증
   */
  async validateAuthCode(authCode: string): Promise<ValidateAuthCodeResult> {
    try {
      // API 키로 파트너 검색
      const apiKey = await this.apiKeyRepo.findOne({
        where: {
          apiKey: authCode,
          status: ApiKeyStatus.ACTIVE,
        },
        relations: ['partner'],
      });

      if (!apiKey || !apiKey.partner) {
        return {
          isValid: false,
          error: 'Invalid authentication code',
        };
      }

      // 파트너 상태 확인
      if (apiKey.partner.status !== PartnerStatus.ACTIVE) {
        return {
          isValid: false,
          error: 'Partner account is not active',
        };
      }

      // 만료일 확인
      if (apiKey.expiredAt && new Date() > apiKey.expiredAt) {
        return {
          isValid: false,
          error: 'Authentication code has expired',
        };
      }

      // IP 제한 확인 (구현 예정)
      // if (apiKey.allowedIps && apiKey.allowedIps.length > 0) {
      //   // IP 검증 로직 추가
      // }

      // 도메인 제한 확인 (구현 예정)
      // if (apiKey.allowedDomains && apiKey.allowedDomains.length > 0) {
      //   // 도메인 검증 로직 추가
      // }

      return {
        isValid: true,
        partner: apiKey.partner,
        apiKey: apiKey,
      };
    } catch (error) {
      console.error('Error validating auth code:', error);
      return {
        isValid: false,
        error: 'Internal server error',
      };
    }
  }

  /**
   * 관리자 자격증명 검증
   */
  async validateAdminCredentials(email: string, password: string, requestInfo?: any): Promise<ValidateAdminCredentialsResult> {
    try {
      // 관리자 계정 조회
      const admin = await this.adminRepo.findOne({
        where: { email, status: 'ACTIVE' },
        relations: ['roles', 'roles.permissions'],
      });

      if (!admin) {
        await this.recordAdminLoginAttempt(email, false, 'INVALID_EMAIL', requestInfo);
        return {
          isValid: false,
          error: 'Invalid credentials',
        };
      }

      // 비밀번호 검증
      const isPasswordValid = await bcrypt.compare(password, admin.passwordHash);
      if (!isPasswordValid) {
        await this.recordAdminLoginAttempt(email, false, 'INVALID_PASSWORD', requestInfo, admin.id);
        return {
          isValid: false,
          error: 'Invalid credentials',
        };
      }

      // 계정 상태 확인
      if (admin.status !== 'ACTIVE') {
        await this.recordAdminLoginAttempt(email, false, 'ACCOUNT_INACTIVE', requestInfo, admin.id);
        return {
          isValid: false,
          error: 'Account is not active',
        };
      }

      // 성공적인 로그인 기록
      await this.recordAdminLoginAttempt(email, true, 'SUCCESS', requestInfo, admin.id);
      
      // 마지막 로그인 시간 업데이트
      await this.adminRepo.update(admin.id, { lastLoginAt: new Date() });

      return {
        isValid: true,
        admin,
      };
    } catch (error) {
      console.error('Error validating admin credentials:', error);
      return {
        isValid: false,
        error: 'Internal server error',
      };
    }
  }

  /**
   * 파트너 인증 및 JWT 토큰 발급
   */
  async authenticatePartner(authCode: string): Promise<PartnerAuthResult> {
    const validationResult = await this.validateAuthCode(authCode);
    
    if (!validationResult.isValid || !validationResult.partner || !validationResult.apiKey) {
      throw new UnauthorizedException(validationResult.error || 'Authentication failed');
    }

    const payload = {
      type: 'partner',
      partnerId: validationResult.partner.id,
      partnerName: validationResult.partner.name,
      apiKeyId: validationResult.apiKey.id,
      permissions: validationResult.partner.permissions || [],
    };

    const accessToken = this.jwtService.sign(payload, { expiresIn: '24h' });

    // API 키 사용 기록
    await this.recordApiKeyUsage(validationResult.apiKey.id, 'authentication');
    
    // API 키 사용 통계 업데이트
    await this.apiKeyRepo.update(validationResult.apiKey.id, {
      lastUsedAt: new Date(),
      usageCount: validationResult.apiKey.usageCount + 1,
    });

    return {
      partner: validationResult.partner,
      apiKey: validationResult.apiKey,
      accessToken,
    };
  }

  /**
   * 관리자 인증 및 JWT 토큰 발급
   */
  async authenticateAdmin(email: string, password: string, requestInfo?: any): Promise<AdminAuthResult> {
    const validationResult = await this.validateAdminCredentials(email, password, requestInfo);
    
    if (!validationResult.isValid || !validationResult.admin) {
      throw new UnauthorizedException(validationResult.error || 'Authentication failed');
    }

    const payload = {
      type: 'admin',
      adminId: validationResult.admin.id,
      email: validationResult.admin.email,
      displayName: validationResult.admin.displayName,
      isSuperAdmin: validationResult.admin.isSuperAdmin,
      roles: validationResult.admin.roles?.map(role => role.name) || [],
      permissions: validationResult.admin.roles?.flatMap(role => role.permissions?.map(p => p.name) || []) || [],
    };

    const accessToken = this.jwtService.sign(payload, { expiresIn: '1h' });
    const refreshToken = this.jwtService.sign({ ...payload, type: 'refresh' }, { expiresIn: '7d' });

    // 관리자 세션 생성
    await this.createAdminSession(validationResult.admin.id, refreshToken, requestInfo);

    return {
      admin: validationResult.admin,
      accessToken,
      refreshToken,
    };
  }

  /**
   * 관리자 로그인 시도 기록
   */
  private async recordAdminLoginAttempt(
    email: string, 
    success: boolean, 
    errorCode: string, 
    requestInfo?: any, 
    adminId?: string
  ): Promise<void> {
    try {
      const loginAttempt = this.adminLoginAttemptRepo.create({
        adminId,
        email,
        success,
        ipAddress: requestInfo?.ipAddress || '',
        userAgent: requestInfo?.userAgent || '',
        errorCode: success ? '' : errorCode,
        createdAt: new Date(),
      });

      await this.adminLoginAttemptRepo.save(loginAttempt);
    } catch (error) {
      console.error('Error recording admin login attempt:', error);
    }
  }

  /**
   * 관리자 세션 생성
   */
  private async createAdminSession(adminId: string, refreshToken: string, requestInfo?: any): Promise<void> {
    try {
      const session = this.adminSessionRepo.create({
        adminId,
        refreshToken,
        ipAddress: requestInfo?.ipAddress || '',
        userAgent: requestInfo?.userAgent || '',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7일
        createdAt: new Date(),
      });

      await this.adminSessionRepo.save(session);
    } catch (error) {
      console.error('Error creating admin session:', error);
    }
  }

  /**
   * JWT 토큰 검증
   */
  async validateToken(token: string): Promise<any> {
    try {
      return this.jwtService.verify(token);
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }

  /**
   * 파트너 토큰 검증
   */
  async validatePartnerToken(token: string): Promise<Partner> {
    try {
      const payload = this.jwtService.verify(token);
      if (payload.type !== 'partner') {
        throw new UnauthorizedException('Invalid token type');
      }

      const partner = await this.partnerRepo.findOne({
        where: { id: payload.partnerId, status: PartnerStatus.ACTIVE },
      });

      if (!partner) {
        throw new UnauthorizedException('Partner not found or inactive');
      }

      return partner;
    } catch (error) {
      throw new UnauthorizedException('Invalid partner token');
    }
  }

  /**
   * 관리자 토큰 검증
   */
  async validateAdminToken(token: string): Promise<Admin> {
    try {
      const payload = this.jwtService.verify(token);
      if (payload.type !== 'admin') {
        throw new UnauthorizedException('Invalid token type');
      }

      const admin = await this.adminRepo.findOne({
        where: { id: payload.adminId, status: 'ACTIVE' },
        relations: ['roles', 'roles.permissions'],
      });

      if (!admin) {
        throw new UnauthorizedException('Admin not found or inactive');
      }

      return admin;
    } catch (error) {
      throw new UnauthorizedException('Invalid admin token');
    }
  }

  /**
   * 관리자 리프레시 토큰 검증
   */
  async validateAdminRefreshToken(refreshToken: string): Promise<Admin> {
    try {
      const payload = this.jwtService.verify(refreshToken);
      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // 세션에서 리프레시 토큰 확인
      const session = await this.adminSessionRepo.findOne({
        where: { 
          adminId: payload.adminId, 
          refreshToken,
          expiresAt: { $gt: new Date() } as any,
        },
      });

      if (!session) {
        throw new UnauthorizedException('Invalid or expired refresh token');
      }

      const admin = await this.adminRepo.findOne({
        where: { id: payload.adminId, status: 'ACTIVE' },
        relations: ['roles', 'roles.permissions'],
      });

      if (!admin) {
        throw new UnauthorizedException('Admin not found or inactive');
      }

      return admin;
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  /**
   * 관리자 로그아웃
   */
  async logoutAdmin(adminId: string, refreshToken: string): Promise<void> {
    try {
      // 세션 삭제
      await this.adminSessionRepo.delete({
        adminId,
        refreshToken,
      });
    } catch (error) {
      console.error('Error during admin logout:', error);
    }
  }

  /**
   * API 키 사용 기록
   */
  async recordApiKeyUsage(apiKeyId: string, action: string, metadata?: any): Promise<void> {
    try {
      const history = this.apiKeyHistoryRepo.create({
        apiKeyId,
        action,
        metadata: metadata ? JSON.stringify(metadata) : null,
        timestamp: new Date(),
      });

      await this.apiKeyHistoryRepo.save(history);
    } catch (error) {
      console.error('Error recording API key usage:', error);
    }
  }

  /**
   * 인증코드 사용 기록
   */
  async recordAuthCodeUsage(authCode: string, requestInfo: any): Promise<void> {
    try {
      const apiKey = await this.getApiKeyByAuthCode(authCode);
      if (apiKey) {
        await this.recordApiKeyUsage(apiKey.id, 'api_call', requestInfo);
      }
    } catch (error) {
      console.error('Error recording auth code usage:', error);
    }
  }

  /**
   * 인증코드로 API 키 조회
   */
  async getApiKeyByAuthCode(authCode: string): Promise<ApiKey | null> {
    return this.apiKeyRepo.findOne({
      where: { apiKey: authCode, status: ApiKeyStatus.ACTIVE },
    });
  }
}
