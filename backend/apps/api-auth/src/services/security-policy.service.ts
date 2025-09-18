import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SecurityPolicy } from '../entities/mock-entities';
import {
  CreateSecurityPolicyDto,
  UpdateSecurityPolicyDto,
  ValidatePasswordDto,
} from '../dto/security.dto';

@Injectable()
export class SecurityPolicyService {
  constructor(
    @InjectRepository(SecurityPolicy)
    private readonly securityPolicyRepository: Repository<SecurityPolicy>,
  ) {}

  async create(createDto: CreateSecurityPolicyDto): Promise<SecurityPolicy> {
    const policy = this.securityPolicyRepository.create(createDto);
    return this.securityPolicyRepository.save(policy);
  }

  async findOne(id: string): Promise<SecurityPolicy> {
    const policy = await this.securityPolicyRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!policy) {
      throw new NotFoundException('Security policy not found');
    }

    return policy;
  }

  async findByName(name: string): Promise<SecurityPolicy | null> {
    return this.securityPolicyRepository.findOne({
      where: { name, deletedAt: null },
    });
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
    type?: string,
    isActive?: boolean,
  ): Promise<{ policies: SecurityPolicy[]; total: number }> {
    const skip = (page - 1) * limit;

    const queryBuilder = this.securityPolicyRepository
      .createQueryBuilder('policy')
      .where('policy.deletedAt IS NULL');

    if (type) {
      queryBuilder.andWhere('policy.type = :type', { type });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('policy.isActive = :isActive', { isActive });
    }

    const total = await queryBuilder.getCount();
    const policies = await queryBuilder
      .orderBy('policy.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getMany();

    return { policies, total };
  }

  async update(id: string, updateDto: UpdateSecurityPolicyDto): Promise<SecurityPolicy> {
    await this.securityPolicyRepository.update(id, updateDto);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.securityPolicyRepository.update(id, {
      deletedAt: new Date(),
    });
  }

  async validatePassword(
    password: string,
    policyName: string = 'Default Password Policy',
  ): Promise<{ valid: boolean; errors: string[] }> {
    const policy = await this.findByName(policyName);

    if (!policy || !policy.isActive) {
      return { valid: true, errors: [] }; // No policy means no validation
    }

    const config = policy.config;
    const errors: string[] = [];

    // Check minimum length
    if (config['min_length'] && password.length < config['min_length']) {
      errors.push(`Password must be at least ${config['min_length']} characters long`);
    }

    // Check maximum length
    if (config['max_length'] && password.length > config['max_length']) {
      errors.push(`Password must not exceed ${config['max_length']} characters`);
    }

    // Check for uppercase letters
    if (config['require_uppercase'] && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    // Check for lowercase letters
    if (config['require_lowercase'] && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    // Check for numbers
    if (config['require_numbers'] && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    // Check for special characters
    if (config['require_special_chars'] && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    // Check against common passwords
    if (config['prevent_common_passwords'] && this.isCommonPassword(password)) {
      errors.push('Password is too common and easily guessable');
    }

    return { valid: errors.length === 0, errors };
  }

  async getLoginAttemptLimit(): Promise<number> {
    const policy = await this.findByName('Default Login Policy');
    return policy?.config?.['max_attempts'] || 5;
  }

  async getLockoutDuration(): Promise<number> {
    const policy = await this.findByName('Default Login Policy');
    return policy?.config?.['lockout_duration_minutes'] || 30;
  }

  async getSessionTimeout(): Promise<number> {
    const policy = await this.findByName('Default Session Policy');
    return policy?.config?.['timeout_minutes'] || 60;
  }

  async getMaxSessions(): Promise<number> {
    const policy = await this.findByName('Default Session Policy');
    return policy?.config?.['max_sessions'] || 5;
  }

  private isCommonPassword(password: string): boolean {
    const commonPasswords = [
      'password',
      '123456',
      '123456789',
      'qwerty',
      'abc123',
      'password123',
      'admin',
      'letmein',
      'welcome',
      'monkey',
      '1234567890',
      'password1',
      'qwerty123',
      'dragon',
      'master',
    ];

    return commonPasswords.includes(password.toLowerCase());
  }
}
