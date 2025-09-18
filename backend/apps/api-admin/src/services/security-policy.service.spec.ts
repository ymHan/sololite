import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException, ConflictException } from '@nestjs/common';

import { SecurityPolicyService } from './security-policy.service';
import { SecurityPolicy } from '@libs/entities/admin-service';
import { CreateSecurityPolicyDto, UpdateSecurityPolicyDto } from '../dto/security-policy.dto';

describe('SecurityPolicyService', () => {
  let service: SecurityPolicyService;
  let repository: Repository<SecurityPolicy>;

  const mockRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SecurityPolicyService,
        {
          provide: getRepositoryToken(SecurityPolicy),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<SecurityPolicyService>(SecurityPolicyService);
    repository = module.get<Repository<SecurityPolicy>>(getRepositoryToken(SecurityPolicy));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new security policy successfully', async () => {
      const createPolicyDto: CreateSecurityPolicyDto = {
        name: 'password_policy',
        description: 'Password strength policy',
        policyType: 'password',
        config: { min_length: 8, require_uppercase: true },
        isActive: true,
      };

      const mockPolicy = {
        id: 'uuid-123',
        name: 'password_policy',
        description: 'Password strength policy',
        policyType: 'password',
        config: { min_length: 8, require_uppercase: true },
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockReturnValue(mockPolicy);
      mockRepository.save.mockResolvedValue(mockPolicy);

      const result = await service.create(createPolicyDto);

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { name: 'password_policy', deletedAt: null },
      });
      expect(mockRepository.create).toHaveBeenCalled();
      expect(mockRepository.save).toHaveBeenCalled();
      expect(result).toEqual(mockPolicy);
    });

    it('should throw ConflictException if policy name already exists', async () => {
      const createPolicyDto: CreateSecurityPolicyDto = {
        name: 'existing_policy',
        description: 'Existing policy',
        policyType: 'login',
      };

      mockRepository.findOne.mockResolvedValue({ id: 'existing-id' });

      await expect(service.create(createPolicyDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findOne', () => {
    it('should return policy if found', async () => {
      const mockPolicy = {
        id: 'uuid-123',
        name: 'password_policy',
        policyType: 'password',
      };

      mockRepository.findOne.mockResolvedValue(mockPolicy);

      const result = await service.findOne('uuid-123');

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'uuid-123', deletedAt: null },
      });
      expect(result).toEqual(mockPolicy);
    });

    it('should throw NotFoundException if policy not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('validatePassword', () => {
    it('should return valid result for strong password', async () => {
      const mockPolicy = {
        id: 'uuid-123',
        name: 'password_policy',
        config: {
          min_length: 8,
          require_uppercase: true,
          require_lowercase: true,
          require_numbers: true,
          require_symbols: true,
        },
      };

      mockRepository.findOne.mockResolvedValue(mockPolicy);

      const result = await service.validatePassword('StrongP@ss123');

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should return invalid result for weak password', async () => {
      const mockPolicy = {
        id: 'uuid-123',
        name: 'password_policy',
        config: {
          min_length: 8,
          require_uppercase: true,
          require_lowercase: true,
          require_numbers: true,
          require_symbols: true,
        },
      };

      mockRepository.findOne.mockResolvedValue(mockPolicy);

      const result = await service.validatePassword('weak');

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors).toContain('Password must be at least 8 characters long');
      expect(result.errors).toContain('Password must contain at least one uppercase letter');
      expect(result.errors).toContain('Password must contain at least one number');
      expect(result.errors).toContain('Password must contain at least one special character (@$!%*?&)');
    });

    it('should return valid if no password policy exists', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.validatePassword('anypassword');

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('getLoginAttemptLimit', () => {
    it('should return configured limit', async () => {
      const mockPolicy = {
        id: 'uuid-123',
        name: 'login_policy',
        config: { max_attempts: 3 },
      };

      mockRepository.findOne.mockResolvedValue(mockPolicy);

      const result = await service.getLoginAttemptLimit();

      expect(result).toBe(3);
    });

    it('should return default limit if policy not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.getLoginAttemptLimit();

      expect(result).toBe(5);
    });
  });

  describe('getLockoutDuration', () => {
    it('should return configured duration', async () => {
      const mockPolicy = {
        id: 'uuid-123',
        name: 'login_policy',
        config: { lockout_duration_minutes: 30 },
      };

      mockRepository.findOne.mockResolvedValue(mockPolicy);

      const result = await service.getLockoutDuration();

      expect(result).toBe(30);
    });

    it('should return default duration if policy not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.getLockoutDuration();

      expect(result).toBe(15);
    });
  });

  describe('getSessionTimeout', () => {
    it('should return configured timeout', async () => {
      const mockPolicy = {
        id: 'uuid-123',
        name: 'login_policy',
        config: { session_timeout_minutes: 120 },
      };

      mockRepository.findOne.mockResolvedValue(mockPolicy);

      const result = await service.getSessionTimeout();

      expect(result).toBe(120);
    });

    it('should return default timeout if policy not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.getSessionTimeout();

      expect(result).toBe(60);
    });
  });

  describe('getMaxSessions', () => {
    it('should return configured max sessions', async () => {
      const mockPolicy = {
        id: 'uuid-123',
        name: 'login_policy',
        config: { max_sessions: 3 },
      };

      mockRepository.findOne.mockResolvedValue(mockPolicy);

      const result = await service.getMaxSessions();

      expect(result).toBe(3);
    });

    it('should return default max sessions if policy not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.getMaxSessions();

      expect(result).toBe(5);
    });
  });
});
