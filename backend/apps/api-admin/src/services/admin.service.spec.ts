import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { AdminService } from './admin.service';
import { Admin, AdminStatus } from '@libs/entities/admin-service';
import { CreateAdminDto, UpdateAdminDto, LoginDto } from '../dto/admin.dto';

describe('AdminService', () => {
  let service: AdminService;
  let repository: Repository<Admin>;

  const mockRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        {
          provide: getRepositoryToken(Admin),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<AdminService>(AdminService);
    repository = module.get<Repository<Admin>>(getRepositoryToken(Admin));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new admin successfully', async () => {
      const createAdminDto: CreateAdminDto = {
        email: 'test@example.com',
        displayName: 'Test Admin',
        password: 'password123',
        status: AdminStatus.PENDING,
      };

      const mockAdmin = {
        id: 'uuid-123',
        email: 'test@example.com',
        displayName: 'Test Admin',
        passwordHash: 'hashed-password',
        passwordAlgo: 'bcrypt',
        status: AdminStatus.PENDING,
        isSuperAdmin: false,
        mfaEnabled: false,
        failedLoginAttempts: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockReturnValue(mockAdmin);
      mockRepository.save.mockResolvedValue(mockAdmin);

      const result = await service.create(createAdminDto);

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { email: 'test@example.com', deletedAt: null },
      });
      expect(mockRepository.create).toHaveBeenCalled();
      expect(mockRepository.save).toHaveBeenCalled();
      expect(result).toEqual(mockAdmin);
    });

    it('should throw ConflictException if email already exists', async () => {
      const createAdminDto: CreateAdminDto = {
        email: 'existing@example.com',
        displayName: 'Test Admin',
        password: 'password123',
      };

      mockRepository.findOne.mockResolvedValue({ id: 'existing-id' });

      await expect(service.create(createAdminDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findOne', () => {
    it('should return admin if found', async () => {
      const mockAdmin = {
        id: 'uuid-123',
        email: 'test@example.com',
        displayName: 'Test Admin',
        status: AdminStatus.ACTIVE,
      };

      mockRepository.findOne.mockResolvedValue(mockAdmin);

      const result = await service.findOne('uuid-123');

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'uuid-123', deletedAt: null },
        relations: ['adminRoles', 'adminRoles.role'],
      });
      expect(result).toEqual(mockAdmin);
    });

    it('should throw NotFoundException if admin not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByEmail', () => {
    it('should return admin if found by email', async () => {
      const mockAdmin = {
        id: 'uuid-123',
        email: 'test@example.com',
        displayName: 'Test Admin',
      };

      mockRepository.findOne.mockResolvedValue(mockAdmin);

      const result = await service.findByEmail('test@example.com');

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { email: 'test@example.com', deletedAt: null },
        relations: ['adminRoles', 'adminRoles.role'],
      });
      expect(result).toEqual(mockAdmin);
    });

    it('should return null if admin not found by email', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.findByEmail('non-existent@example.com');

      expect(result).toBeNull();
    });
  });

  describe('validateCredentials', () => {
    it('should return admin if credentials are valid', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'password123',
      };

      const mockAdmin = {
        id: 'uuid-123',
        email: 'test@example.com',
        passwordHash: await bcrypt.hash('password123', 12),
        status: AdminStatus.ACTIVE,
        mfaSecret: null,
      };

      mockRepository.findOne.mockResolvedValue(mockAdmin);

      const result = await service.validateCredentials(loginDto);

      expect(result).toEqual(mockAdmin);
    });

    it('should return null if password is invalid', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'wrong-password',
      };

      const mockAdmin = {
        id: 'uuid-123',
        email: 'test@example.com',
        passwordHash: await bcrypt.hash('password123', 12),
        status: AdminStatus.ACTIVE,
        mfaSecret: null,
      };

      mockRepository.findOne.mockResolvedValue(mockAdmin);

      const result = await service.validateCredentials(loginDto);

      expect(result).toBeNull();
    });

    it('should return null if admin not found', async () => {
      const loginDto: LoginDto = {
        email: 'non-existent@example.com',
        password: 'password123',
      };

      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.validateCredentials(loginDto);

      expect(result).toBeNull();
    });

    it('should return null if admin status is not active', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'password123',
      };

      const mockAdmin = {
        id: 'uuid-123',
        email: 'test@example.com',
        passwordHash: await bcrypt.hash('password123', 12),
        status: AdminStatus.LOCKED,
        mfaSecret: null,
      };

      mockRepository.findOne.mockResolvedValue(mockAdmin);

      const result = await service.validateCredentials(loginDto);

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('should update admin successfully', async () => {
      const updateAdminDto: UpdateAdminDto = {
        displayName: 'Updated Admin',
        status: AdminStatus.ACTIVE,
      };

      const mockAdmin = {
        id: 'uuid-123',
        email: 'test@example.com',
        displayName: 'Test Admin',
        status: AdminStatus.PENDING,
      };

      const updatedAdmin = {
        ...mockAdmin,
        displayName: 'Updated Admin',
        status: AdminStatus.ACTIVE,
      };

      mockRepository.findOne.mockResolvedValue(mockAdmin);
      mockRepository.save.mockResolvedValue(updatedAdmin);

      const result = await service.update('uuid-123', updateAdminDto);

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'uuid-123', deletedAt: null },
        relations: ['adminRoles', 'adminRoles.role'],
      });
      expect(mockRepository.save).toHaveBeenCalledWith(updatedAdmin);
      expect(result).toEqual(updatedAdmin);
    });

    it('should throw ConflictException if email already exists', async () => {
      const updateAdminDto: UpdateAdminDto = {
        email: 'existing@example.com',
      };

      const mockAdmin = {
        id: 'uuid-123',
        email: 'test@example.com',
        displayName: 'Test Admin',
      };

      mockRepository.findOne
        .mockResolvedValueOnce(mockAdmin)
        .mockResolvedValueOnce({ id: 'existing-id' });

      await expect(service.update('uuid-123', updateAdminDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('remove', () => {
    it('should soft delete admin successfully', async () => {
      const mockAdmin = {
        id: 'uuid-123',
        email: 'test@example.com',
        displayName: 'Test Admin',
        deletedAt: null,
      };

      mockRepository.findOne.mockResolvedValue(mockAdmin);
      mockRepository.save.mockResolvedValue({
        ...mockAdmin,
        deletedAt: new Date(),
      });

      await service.remove('uuid-123');

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'uuid-123', deletedAt: null },
        relations: ['adminRoles', 'adminRoles.role'],
      });
      expect(mockRepository.save).toHaveBeenCalled();
    });
  });

  describe('approveAdmin', () => {
    it('should approve pending admin successfully', async () => {
      const approveAdminDto = {
        adminId: 'uuid-123',
        reason: 'Approved by supervisor',
      };

      const mockAdmin = {
        id: 'uuid-123',
        status: AdminStatus.PENDING,
        approvedById: null,
        approvedAt: null,
      };

      const approvedAdmin = {
        ...mockAdmin,
        status: AdminStatus.ACTIVE,
        approvedById: 'uuid-123',
        approvedAt: new Date(),
      };

      mockRepository.findOne.mockResolvedValue(mockAdmin);
      mockRepository.save.mockResolvedValue(approvedAdmin);

      const result = await service.approveAdmin(approveAdminDto);

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'uuid-123', deletedAt: null },
        relations: ['adminRoles', 'adminRoles.role'],
      });
      expect(mockRepository.save).toHaveBeenCalled();
      expect(result.status).toBe(AdminStatus.ACTIVE);
      expect(result.approvedAt).toBeDefined();
    });

    it('should throw ConflictException if admin is not pending', async () => {
      const approveAdminDto = {
        adminId: 'uuid-123',
        reason: 'Approved by supervisor',
      };

      const mockAdmin = {
        id: 'uuid-123',
        status: AdminStatus.ACTIVE,
      };

      mockRepository.findOne.mockResolvedValue(mockAdmin);

      await expect(service.approveAdmin(approveAdminDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('checkAccountLock', () => {
    it('should return locked status for locked account', async () => {
      const mockAdmin = {
        id: 'uuid-123',
        status: AdminStatus.LOCKED,
      };

      const result = await service.checkAccountLock(mockAdmin);

      expect(result.isLocked).toBe(true);
      expect(result.reason).toBe('Account is locked');
    });

    it('should return locked status for suspended account', async () => {
      const mockAdmin = {
        id: 'uuid-123',
        status: AdminStatus.SUSPENDED,
      };

      const result = await service.checkAccountLock(mockAdmin);

      expect(result.isLocked).toBe(true);
      expect(result.reason).toBe('Account is suspended');
    });

    it('should return locked status for pending account', async () => {
      const mockAdmin = {
        id: 'uuid-123',
        status: AdminStatus.PENDING,
      };

      const result = await service.checkAccountLock(mockAdmin);

      expect(result.isLocked).toBe(true);
      expect(result.reason).toBe('Account is pending approval');
    });

    it('should return locked status if locked until future date', async () => {
      const futureDate = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
      const mockAdmin = {
        id: 'uuid-123',
        status: AdminStatus.ACTIVE,
        lockedUntil: futureDate,
      };

      const result = await service.checkAccountLock(mockAdmin);

      expect(result.isLocked).toBe(true);
      expect(result.reason).toContain('Account is locked until');
    });

    it('should return not locked for active account', async () => {
      const mockAdmin = {
        id: 'uuid-123',
        status: AdminStatus.ACTIVE,
        lockedUntil: null,
        passwordExpiresAt: null,
      };

      const result = await service.checkAccountLock(mockAdmin);

      expect(result.isLocked).toBe(false);
    });
  });
});
