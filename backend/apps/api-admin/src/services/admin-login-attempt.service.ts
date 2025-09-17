import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { AdminLoginAttempt } from '@libs/entities/admin-service';
import {
  CreateAdminLoginAttemptDto,
  ListAdminLoginAttemptsDto,
} from '../dto/admin-login-attempt.dto';

@Injectable()
export class AdminLoginAttemptService {
  private readonly logger = new Logger(AdminLoginAttemptService.name);

  constructor(
    @InjectRepository(AdminLoginAttempt)
    private readonly adminLoginAttemptRepository: Repository<AdminLoginAttempt>,
  ) {}

  async create(createAdminLoginAttemptDto: CreateAdminLoginAttemptDto): Promise<AdminLoginAttempt> {
    this.logger.debug(`Creating login attempt for: ${createAdminLoginAttemptDto.email}`);

    const loginAttempt = this.adminLoginAttemptRepository.create(createAdminLoginAttemptDto);
    const savedLoginAttempt = await this.adminLoginAttemptRepository.save(loginAttempt);

    this.logger.log(`Created login attempt: ${savedLoginAttempt.id}`);
    return savedLoginAttempt;
  }

  async findAll(listAdminLoginAttemptsDto: ListAdminLoginAttemptsDto): Promise<AdminLoginAttempt[]> {
    this.logger.debug(`Finding login attempts with filters: ${JSON.stringify(listAdminLoginAttemptsDto)}`);

    const whereConditions: any = {
      deletedAt: null,
      ...(listAdminLoginAttemptsDto.adminId && { adminId: listAdminLoginAttemptsDto.adminId }),
      ...(listAdminLoginAttemptsDto.email && { email: listAdminLoginAttemptsDto.email }),
      ...(listAdminLoginAttemptsDto.success !== undefined && { success: listAdminLoginAttemptsDto.success }),
    };

    // 날짜 범위 필터
    if (listAdminLoginAttemptsDto.fromDate || listAdminLoginAttemptsDto.toDate) {
      whereConditions.createdAt = {};
      
      if (listAdminLoginAttemptsDto.fromDate) {
        whereConditions.createdAt.$gte = new Date(listAdminLoginAttemptsDto.fromDate);
      }
      
      if (listAdminLoginAttemptsDto.toDate) {
        whereConditions.createdAt.$lte = new Date(listAdminLoginAttemptsDto.toDate);
      }
    }

    const options: FindManyOptions<AdminLoginAttempt> = {
      where: whereConditions,
      relations: ['admin'],
      skip: (listAdminLoginAttemptsDto.page - 1) * listAdminLoginAttemptsDto.pageSize,
      take: listAdminLoginAttemptsDto.pageSize,
      order: { createdAt: 'DESC' },
    };

    return this.adminLoginAttemptRepository.find(options);
  }

  async findRecentFailedAttempts(email: string, minutes: number = 15): Promise<AdminLoginAttempt[]> {
    this.logger.debug(`Finding recent failed attempts for: ${email} in last ${minutes} minutes`);

    const cutoffTime = new Date();
    cutoffTime.setMinutes(cutoffTime.getMinutes() - minutes);

    return this.adminLoginAttemptRepository.find({
      where: {
        email,
        success: false,
        deletedAt: null,
        createdAt: { $gte: cutoffTime } as any,
      },
      order: { createdAt: 'DESC' },
    });
  }

  async findRecentAttemptsByIp(ipAddress: string, minutes: number = 15): Promise<AdminLoginAttempt[]> {
    this.logger.debug(`Finding recent attempts from IP: ${ipAddress} in last ${minutes} minutes`);

    const cutoffTime = new Date();
    cutoffTime.setMinutes(cutoffTime.getMinutes() - minutes);

    return this.adminLoginAttemptRepository.find({
      where: {
        ipAddress,
        deletedAt: null,
        createdAt: { $gte: cutoffTime } as any,
      },
      order: { createdAt: 'DESC' },
    });
  }

  async countFailedAttempts(email: string, minutes: number = 15): Promise<number> {
    this.logger.debug(`Counting failed attempts for: ${email} in last ${minutes} minutes`);

    const cutoffTime = new Date();
    cutoffTime.setMinutes(cutoffTime.getMinutes() - minutes);

    return this.adminLoginAttemptRepository.count({
      where: {
        email,
        success: false,
        deletedAt: null,
        createdAt: { $gte: cutoffTime } as any,
      },
    });
  }

  async countAttemptsByIp(ipAddress: string, minutes: number = 15): Promise<number> {
    this.logger.debug(`Counting attempts from IP: ${ipAddress} in last ${minutes} minutes`);

    const cutoffTime = new Date();
    cutoffTime.setMinutes(cutoffTime.getMinutes() - minutes);

    return this.adminLoginAttemptRepository.count({
      where: {
        ipAddress,
        deletedAt: null,
        createdAt: { $gte: cutoffTime } as any,
      },
    });
  }

  async recordSuccessfulLogin(adminId: string, email: string, ipAddress?: string, userAgent?: string): Promise<AdminLoginAttempt> {
    this.logger.debug(`Recording successful login for admin: ${adminId}`);

    const loginAttempt: CreateAdminLoginAttemptDto = {
      adminId,
      email,
      success: true,
      ipAddress,
      userAgent,
    };

    return this.create(loginAttempt);
  }

  async recordFailedLogin(email: string, errorCode: string, ipAddress?: string, userAgent?: string): Promise<AdminLoginAttempt> {
    this.logger.debug(`Recording failed login for: ${email}`);

    const loginAttempt: CreateAdminLoginAttemptDto = {
      email,
      success: false,
      errorCode,
      ipAddress,
      userAgent,
    };

    return this.create(loginAttempt);
  }

  async cleanupOldAttempts(days: number = 90): Promise<number> {
    this.logger.debug(`Cleaning up login attempts older than ${days} days`);

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const oldAttempts = await this.adminLoginAttemptRepository.find({
      where: {
        deletedAt: null,
        createdAt: { $lt: cutoffDate } as any,
      },
    });

    let cleanedCount = 0;
    for (const attempt of oldAttempts) {
      attempt.deletedAt = new Date();
      await this.adminLoginAttemptRepository.save(attempt);
      cleanedCount++;
    }

    this.logger.log(`Cleaned up ${cleanedCount} old login attempts`);
    return cleanedCount;
  }

  async getSecurityMetrics(adminId?: string, days: number = 30): Promise<{
    totalAttempts: number;
    successfulAttempts: number;
    failedAttempts: number;
    uniqueIps: number;
    topErrorCodes: Array<{ errorCode: string; count: number }>;
  }> {
    this.logger.debug(`Getting security metrics for ${days} days`);

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const whereConditions: any = {
      deletedAt: null,
      createdAt: { $gte: cutoffDate } as any,
      ...(adminId && { adminId }),
    };

    const [totalAttempts, successfulAttempts, failedAttempts] = await Promise.all([
      this.adminLoginAttemptRepository.count({ where: whereConditions }),
      this.adminLoginAttemptRepository.count({ where: { ...whereConditions, success: true } }),
      this.adminLoginAttemptRepository.count({ where: { ...whereConditions, success: false } }),
    ]);

    // TODO: uniqueIps와 topErrorCodes 계산 로직 구현
    const uniqueIps = 0;
    const topErrorCodes: Array<{ errorCode: string; count: number }> = [];

    return {
      totalAttempts,
      successfulAttempts,
      failedAttempts,
      uniqueIps,
      topErrorCodes,
    };
  }
}
