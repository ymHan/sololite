import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LoginAttempt } from '../entities/mock-entities';

@Injectable()
export class LoginAttemptService {
  constructor(
    @InjectRepository(LoginAttempt)
    private readonly loginAttemptRepository: Repository<LoginAttempt>,
  ) {}

  async recordAttempt(
    userId: string | null,
    email: string | null,
    ipAddress: string,
    userAgent?: string,
    success: boolean = false,
    failureReason?: string,
    mfaAttempted: boolean = false,
    mfaSuccess?: boolean,
    riskScore: number = 0,
  ): Promise<LoginAttempt> {
    const attempt = this.loginAttemptRepository.create({
      userId,
      email,
      ipAddress,
      userAgent,
      success,
      failureReason,
      mfaAttempted,
      mfaSuccess,
      riskScore,
    });

    return this.loginAttemptRepository.save(attempt);
  }

  async getRecentAttempts(userId: string, hours: number = 24): Promise<LoginAttempt[]> {
    const since = new Date();
    since.setHours(since.getHours() - hours);

    return this.loginAttemptRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async getAttemptsByIp(ipAddress: string, hours: number = 24): Promise<LoginAttempt[]> {
    const since = new Date();
    since.setHours(since.getHours() - hours);

    return this.loginAttemptRepository.find({
      where: { ipAddress },
      order: { createdAt: 'DESC' },
    });
  }

  async getFailedAttemptsCount(userId: string, hours: number = 24): Promise<number> {
    const since = new Date();
    since.setHours(since.getHours() - hours);

    return this.loginAttemptRepository.count({
      where: { userId, success: false },
    });
  }

  async getHighRiskAttempts(riskScoreThreshold: number = 70): Promise<LoginAttempt[]> {
    return this.loginAttemptRepository.find({
      where: { riskScore: riskScoreThreshold },
      order: { createdAt: 'DESC' },
    });
  }
}
