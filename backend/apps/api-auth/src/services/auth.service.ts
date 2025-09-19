import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from './user.service';
import { UserSessionService } from './user-session.service';
import { LoginAttemptService } from './login-attempt.service';
import { IpAccessControlService } from './ip-access-control.service';
import { SecurityPolicyService } from './security-policy.service';
import { LoginDto, RefreshTokenDto, LogoutDto } from '../dto/user.dto';
import { User } from '@libs/entities/auth-service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly userSessionService: UserSessionService,
    private readonly loginAttemptService: LoginAttemptService,
    private readonly ipAccessControlService: IpAccessControlService,
    private readonly securityPolicyService: SecurityPolicyService,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    user: User;
    sessionId: string;
  }> {
    const { email, password, mfaCode, ipAddress, userAgent, deviceFingerprint } = loginDto;

    // Check IP access control
    if (ipAddress) {
      const ipAccess = await this.ipAccessControlService.checkIpAccess(ipAddress);
      if (!ipAccess.allowed) {
        await this.loginAttemptService.recordAttempt(
          null,
          email,
          ipAddress,
          userAgent,
          false,
          ipAccess.reason,
        );
        throw new UnauthorizedException(`Access denied: ${ipAccess.reason}`);
      }
    }

    // Find user
    const user = await this.userService.findByEmail(email);
    if (!user) {
      await this.loginAttemptService.recordAttempt(
        null,
        email,
        ipAddress,
        userAgent,
        false,
        'User not found',
      );
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check account lock status
    const lockStatus = await this.userService.checkAccountLock(user.id);
    if (lockStatus.isLocked) {
      await this.loginAttemptService.recordAttempt(
        user.id,
        email,
        ipAddress,
        userAgent,
        false,
        lockStatus.reason,
      );
      throw new UnauthorizedException(lockStatus.reason);
    }

    // Validate password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      await this.userService.incrementFailedAttempts(user.id);
      await this.loginAttemptService.recordAttempt(
        user.id,
        email,
        ipAddress,
        userAgent,
        false,
        'Invalid password',
      );
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check MFA if enabled
    if (user.mfaEnabled) {
      if (!mfaCode) {
        await this.loginAttemptService.recordAttempt(
          user.id,
          email,
          ipAddress,
          userAgent,
          false,
          'MFA code required',
        );
        throw new UnauthorizedException('MFA code is required');
      }

      // TODO: Implement MFA validation logic
      // const isMfaValid = await this.validateMfaCode(user.mfaSecret, mfaCode);
      // if (!isMfaValid) {
      //   await this.loginAttemptService.recordAttempt(user.id, email, ipAddress, userAgent, false, 'Invalid MFA code');
      //   throw new UnauthorizedException('Invalid MFA code');
      // }
    }

    // Calculate risk score
    const riskScore = await this.calculateRiskScore(
      user.id,
      ipAddress,
      userAgent,
      deviceFingerprint,
    );

    // Reset failed attempts on successful login
    await this.userService.resetFailedAttempts(user.id);
    await this.userService.updateLastLogin(user.id, ipAddress);

    // Generate tokens
    const payload = {
      sub: user.id,
      email: user.email,
      roles: [], // TODO: Get user roles
      permissions: [], // TODO: Get user permissions
    };

    const accessToken = this.jwtService.sign(payload, { expiresIn: '1h' });
    const refreshToken = this.jwtService.sign(payload, { expiresIn: '7d' });

    // Create session
    const session = await this.userSessionService.create({
      userId: user.id,
      sessionTokenHash: await bcrypt.hash(accessToken, 10),
      refreshTokenHash: await bcrypt.hash(refreshToken, 10),
      ipAddress,
      userAgent,
      deviceFingerprint,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    });

    // Record successful login attempt
    await this.loginAttemptService.recordAttempt(
      user.id,
      email,
      ipAddress,
      userAgent,
      true,
      null,
      user.mfaEnabled,
      user.mfaEnabled,
      riskScore,
    );

    // Remove password hash from user object
    delete user.passwordHash;

    return {
      accessToken,
      refreshToken,
      expiresIn: 3600, // 1 hour
      user,
      sessionId: session.id,
    };
  }

  async refreshToken(refreshTokenDto: RefreshTokenDto): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  }> {
    const { refreshToken } = refreshTokenDto;

    try {
      // Verify refresh token
      const payload = this.jwtService.verify(refreshToken);

      // Find session
      const session = await this.userSessionService.findByRefreshToken(refreshToken);
      if (!session || session.expiresAt < new Date()) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Get user
      const user = await this.userService.findOne(payload.sub);

      // Generate new tokens
      const newPayload = {
        sub: user.id,
        email: user.email,
        roles: [], // TODO: Get user roles
        permissions: [], // TODO: Get user permissions
      };

      const newAccessToken = this.jwtService.sign(newPayload, { expiresIn: '1h' });
      const newRefreshToken = this.jwtService.sign(newPayload, { expiresIn: '7d' });

      // Update session
      await this.userSessionService.update(session.id, {
        sessionTokenHash: await bcrypt.hash(newAccessToken, 10),
        refreshTokenHash: await bcrypt.hash(newRefreshToken, 10),
        lastAccessedAt: new Date(),
      });

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        expiresIn: 3600,
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(logoutDto: LogoutDto): Promise<void> {
    const { accessToken, reason } = logoutDto;

    try {
      // Verify access token
      const payload = this.jwtService.verify(accessToken);

      // Find and revoke session
      const session = await this.userSessionService.findByAccessToken(accessToken);
      if (session) {
        await this.userSessionService.revoke(session.id, reason);
      }

      // Add token to revoked tokens list
      // TODO: Implement revoked tokens service
    } catch (error) {
      // Even if token is invalid, we should not throw error during logout
      console.warn('Invalid token during logout:', error.message);
    }
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.userService.findOne(userId);

    if (!user.passwordHash) {
      throw new BadRequestException('User has no password set');
    }

    // Validate current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isCurrentPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    // Validate new password against policy
    const passwordValidation = await this.securityPolicyService.validatePassword(
      newPassword,
      'Default Password Policy',
    );
    if (!passwordValidation.valid) {
      throw new BadRequestException(
        `Password validation failed: ${passwordValidation.errors.join(', ')}`,
      );
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update password
    await this.userService.update(userId, {
      id: userId,
      password: hashedPassword,
    });
  }

  async resetPassword(email: string, resetToken: string, newPassword: string): Promise<void> {
    // TODO: Implement password reset logic
    // 1. Validate reset token
    // 2. Check token expiration
    // 3. Validate new password against policy
    // 4. Update password
    // 5. Invalidate reset token
    throw new BadRequestException('Password reset not implemented yet');
  }

  private async calculateRiskScore(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
    deviceFingerprint?: string,
  ): Promise<number> {
    let riskScore = 0;

    // Get recent login attempts
    const recentAttempts = await this.loginAttemptService.getRecentAttempts(userId, 24); // Last 24 hours
    const failedAttempts = recentAttempts.filter((attempt) => !attempt.success);

    if (failedAttempts.length > 0) {
      riskScore += failedAttempts.length * 10;
    }

    // Check for new IP address
    const user = await this.userService.findOne(userId);
    if (ipAddress && user.lastLoginIp && ipAddress !== user.lastLoginIp) {
      riskScore += 20;
    }

    // Check for new device fingerprint
    if (deviceFingerprint) {
      const existingSessions = await this.userSessionService.findByUser(userId);
      const hasExistingDevice = existingSessions.some(
        (session) => session.deviceFingerprint === deviceFingerprint,
      );

      if (!hasExistingDevice) {
        riskScore += 30;
      }
    }

    // Check for suspicious user agent
    if (userAgent && !userAgent.includes('Mozilla')) {
      riskScore += 15;
    }

    return Math.min(riskScore, 100); // Cap at 100
  }

  private async validateMfaCode(mfaSecret: string, mfaCode: string): Promise<boolean> {
    // TODO: Implement TOTP validation
    // Use libraries like 'speakeasy' or 'otplib'
    return true; // Placeholder
  }
}
