import { Injectable, Logger, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { SecurityPolicy } from '@libs/entities/admin-service';
import {
  CreateSecurityPolicyDto,
  UpdateSecurityPolicyDto,
  ListSecurityPoliciesDto,
} from '../dto/security-policy.dto';

@Injectable()
export class SecurityPolicyService {
  private readonly logger = new Logger(SecurityPolicyService.name);

  constructor(
    @InjectRepository(SecurityPolicy)
    private readonly securityPolicyRepository: Repository<SecurityPolicy>,
  ) {}

  async create(createSecurityPolicyDto: CreateSecurityPolicyDto): Promise<SecurityPolicy> {
    this.logger.debug(`Creating security policy: ${createSecurityPolicyDto.name}`);

    // 이름 중복 확인
    const existingPolicy = await this.securityPolicyRepository.findOne({
      where: { name: createSecurityPolicyDto.name, deletedAt: null },
    });

    if (existingPolicy) {
      throw new ConflictException(`Security policy with name ${createSecurityPolicyDto.name} already exists`);
    }

    const policy = this.securityPolicyRepository.create({
      ...createSecurityPolicyDto,
      config: createSecurityPolicyDto.config || {},
    });

    const savedPolicy = await this.securityPolicyRepository.save(policy);
    this.logger.log(`Created security policy: ${savedPolicy.id}`);
    return savedPolicy;
  }

  async findOne(id: string): Promise<SecurityPolicy> {
    this.logger.debug(`Finding security policy: ${id}`);

    const policy = await this.securityPolicyRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!policy) {
      throw new NotFoundException(`Security policy with ID ${id} not found`);
    }

    return policy;
  }

  async findByName(name: string): Promise<SecurityPolicy | null> {
    this.logger.debug(`Finding security policy by name: ${name}`);

    return this.securityPolicyRepository.findOne({
      where: { name, deletedAt: null },
    });
  }

  async findByType(policyType: string): Promise<SecurityPolicy[]> {
    this.logger.debug(`Finding security policies by type: ${policyType}`);

    return this.securityPolicyRepository.find({
      where: { policyType, isActive: true, deletedAt: null },
      order: { createdAt: 'ASC' },
    });
  }

  async findAll(listSecurityPoliciesDto: ListSecurityPoliciesDto): Promise<SecurityPolicy[]> {
    this.logger.debug(`Finding security policies with filters: ${JSON.stringify(listSecurityPoliciesDto)}`);

    const options: FindManyOptions<SecurityPolicy> = {
      where: {
        deletedAt: null,
        ...(listSecurityPoliciesDto.policyType && { policyType: listSecurityPoliciesDto.policyType }),
        ...(listSecurityPoliciesDto.isActive !== undefined && { isActive: listSecurityPoliciesDto.isActive }),
        ...(listSecurityPoliciesDto.search && [
          { name: { $like: `%${listSecurityPoliciesDto.search}%` } as any },
          { description: { $like: `%${listSecurityPoliciesDto.search}%` } as any },
        ]),
      },
      skip: (listSecurityPoliciesDto.page - 1) * listSecurityPoliciesDto.pageSize,
      take: listSecurityPoliciesDto.pageSize,
      order: { createdAt: 'DESC' },
    };

    return this.securityPolicyRepository.find(options);
  }

  async update(id: string, updateSecurityPolicyDto: UpdateSecurityPolicyDto): Promise<SecurityPolicy> {
    this.logger.debug(`Updating security policy: ${id}`);

    const policy = await this.findOne(id);

    // 이름 변경 시 중복 확인
    if (updateSecurityPolicyDto.name && updateSecurityPolicyDto.name !== policy.name) {
      const existingPolicy = await this.securityPolicyRepository.findOne({
        where: { name: updateSecurityPolicyDto.name, deletedAt: null },
      });

      if (existingPolicy) {
        throw new ConflictException(`Security policy with name ${updateSecurityPolicyDto.name} already exists`);
      }
    }

    Object.assign(policy, updateSecurityPolicyDto);
    const updatedPolicy = await this.securityPolicyRepository.save(policy);

    this.logger.log(`Updated security policy: ${id}`);
    return updatedPolicy;
  }

  async remove(id: string): Promise<void> {
    this.logger.debug(`Soft deleting security policy: ${id}`);

    const policy = await this.findOne(id);
    policy.deletedAt = new Date();
    await this.securityPolicyRepository.save(policy);

    this.logger.log(`Soft deleted security policy: ${id}`);
  }

  async getPasswordPolicy(): Promise<SecurityPolicy | null> {
    this.logger.debug(`Getting password policy`);

    return this.findByName('password_policy');
  }

  async getLoginPolicy(): Promise<SecurityPolicy | null> {
    this.logger.debug(`Getting login policy`);

    return this.findByName('login_policy');
  }

  async getApiPolicy(): Promise<SecurityPolicy | null> {
    this.logger.debug(`Getting API policy`);

    return this.findByName('api_policy');
  }

  async validatePassword(password: string): Promise<{ isValid: boolean; errors: string[] }> {
    this.logger.debug(`Validating password strength`);

    const passwordPolicy = await this.getPasswordPolicy();
    if (!passwordPolicy) {
      return { isValid: true, errors: [] };
    }

    const config = passwordPolicy.config;
    const errors: string[] = [];

    // 최소 길이 검사
    if (config.min_length && password.length < config.min_length) {
      errors.push(`Password must be at least ${config.min_length} characters long`);
    }

    // 대문자 포함 검사
    if (config.require_uppercase && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    // 소문자 포함 검사
    if (config.require_lowercase && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    // 숫자 포함 검사
    if (config.require_numbers && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    // 특수문자 포함 검사
    if (config.require_symbols && !/[@$!%*?&]/.test(password)) {
      errors.push('Password must contain at least one special character (@$!%*?&)');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  async getLoginAttemptLimit(): Promise<number> {
    this.logger.debug(`Getting login attempt limit`);

    const loginPolicy = await this.getLoginPolicy();
    return loginPolicy?.config?.max_attempts || 5;
  }

  async getLockoutDuration(): Promise<number> {
    this.logger.debug(`Getting lockout duration`);

    const loginPolicy = await this.getLoginPolicy();
    return loginPolicy?.config?.lockout_duration_minutes || 15;
  }

  async getSessionTimeout(): Promise<number> {
    this.logger.debug(`Getting session timeout`);

    const loginPolicy = await this.getLoginPolicy();
    return loginPolicy?.config?.session_timeout_minutes || 60;
  }

  async getMaxSessions(): Promise<number> {
    this.logger.debug(`Getting max sessions`);

    const loginPolicy = await this.getLoginPolicy();
    return loginPolicy?.config?.max_sessions || 5;
  }
}
