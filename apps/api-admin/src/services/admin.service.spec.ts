import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminService } from './admin.service';
import { AdminUserEntity, SystemConfigEntity, AdminAuditLogEntity } from '@libs/entities/admin-service';

describe('AdminService', () => {
  let service: AdminService;
  let userRepository: Repository<AdminUserEntity>;
  let configRepository: Repository<SystemConfigEntity>;
  let auditRepository: Repository<AdminAuditLogEntity>;

  const mockUserRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockConfigRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockAuditRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        {
          provide: getRepositoryToken(AdminUserEntity, 'write'),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(AdminUserEntity, 'read'),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(SystemConfigEntity, 'write'),
          useValue: mockConfigRepository,
        },
        {
          provide: getRepositoryToken(SystemConfigEntity, 'read'),
          useValue: mockConfigRepository,
        },
        {
          provide: getRepositoryToken(AdminAuditLogEntity, 'write'),
          useValue: mockAuditRepository,
        },
        {
          provide: getRepositoryToken(AdminAuditLogEntity, 'read'),
          useValue: mockAuditRepository,
        },
      ],
    }).compile();

    service = module.get<AdminService>(AdminService);
    userRepository = module.get<Repository<AdminUserEntity>>(getRepositoryToken(AdminUserEntity, 'write'));
    configRepository = module.get<Repository<SystemConfigEntity>>(getRepositoryToken(SystemConfigEntity, 'write'));
    auditRepository = module.get<Repository<AdminAuditLogEntity>>(getRepositoryToken(AdminAuditLogEntity, 'write'));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createAdminUser', () => {
    it('should create and save an admin user', async () => {
      const createUserDto = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password',
        firstName: 'Test',
        lastName: 'User',
        role: 'ADMIN' as const,
        permissions: ['read', 'write'],
        createdBy: 'system',
      };
      const newUser = { id: '1', ...createUserDto, createdAt: new Date(), updatedAt: new Date() };
      mockUserRepository.findOne.mockResolvedValue(null); // No existing user
      mockUserRepository.create.mockReturnValue(newUser);
      mockUserRepository.save.mockResolvedValue(newUser);
      mockAuditRepository.create.mockReturnValue({});
      mockAuditRepository.save.mockResolvedValue({});

      const result = await service.createAdminUser(createUserDto);
      expect(result).toEqual(newUser);
      expect(mockUserRepository.create).toHaveBeenCalled();
      expect(mockUserRepository.save).toHaveBeenCalledWith(newUser);
    });

    it('should throw ConflictException if username already exists', async () => {
      const createUserDto = {
        username: 'existinguser',
        email: 'test@example.com',
        password: 'password',
        firstName: 'Test',
        lastName: 'User',
        role: 'ADMIN' as const,
        permissions: ['read', 'write'],
        createdBy: 'system',
      };
      mockUserRepository.findOne.mockResolvedValue({ id: '1', username: 'existinguser' });

      await expect(service.createAdminUser(createUserDto)).rejects.toThrow('Username or email already exists');
    });
  });

  describe('getAdminUser', () => {
    it('should return an admin user if found', async () => {
      const user = { id: '1', username: 'testuser', email: 'test@example.com' };
      mockUserRepository.findOne.mockResolvedValue(user);

      const result = await service.getAdminUser('1');
      expect(result).toEqual(user);
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { id: '1', deletedAt: null },
      });
    });

    it('should throw NotFoundException if user not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.getAdminUser('2')).rejects.toThrow('Admin user with ID 2 not found');
    });
  });

  describe('listAdminUsers', () => {
    it('should return a list of admin users and total count', async () => {
      const users = [{ id: '1', username: 'testuser' }];
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([users, 1]),
      };
      mockUserRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.listAdminUsers({ page: 1, limit: 10 });
      expect(result.users).toEqual(users);
      expect(result.total).toBe(1);
      expect(mockUserRepository.createQueryBuilder).toHaveBeenCalledWith('user');
    });
  });

  describe('updateAdminUser', () => {
    it('should update an admin user', async () => {
      const updateUserDto = { firstName: 'Updated', lastName: 'User' };
      const existingUser = { id: '1', username: 'testuser', email: 'test@example.com', firstName: 'Test', lastName: 'User' };
      const updatedUser = { ...existingUser, ...updateUserDto };

      mockUserRepository.findOne.mockResolvedValue(existingUser);
      mockUserRepository.save.mockResolvedValue(updatedUser);
      mockAuditRepository.create.mockReturnValue({});
      mockAuditRepository.save.mockResolvedValue({});

      const result = await service.updateAdminUser('1', updateUserDto);
      expect(result).toEqual(updatedUser);
      expect(mockUserRepository.save).toHaveBeenCalledWith({ ...existingUser, ...updateUserDto, updatedAt: expect.any(Date) });
    });
  });

  describe('deleteAdminUser', () => {
    it('should soft delete an admin user', async () => {
      const user = { id: '1', username: 'testuser', email: 'test@example.com' };
      mockUserRepository.findOne.mockResolvedValue(user);
      mockUserRepository.save.mockResolvedValue({ ...user, deletedAt: new Date() });
      mockAuditRepository.create.mockReturnValue({});
      mockAuditRepository.save.mockResolvedValue({});

      await service.deleteAdminUser('1');
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { id: '1', deletedAt: null },
      });
      expect(mockUserRepository.save).toHaveBeenCalledWith({ ...user, deletedAt: expect.any(Date) });
    });
  });

  describe('createSystemConfig', () => {
    it('should create and save a system config', async () => {
      const createConfigDto = {
        configKey: 'test.config',
        category: 'general',
        configValue: 'test-value',
        description: 'Test config',
        valueType: 'string' as const,
        isEncrypted: false,
      };
      const newConfig = { id: '1', ...createConfigDto, createdAt: new Date(), updatedAt: new Date() };
      mockConfigRepository.create.mockReturnValue(newConfig);
      mockConfigRepository.save.mockResolvedValue(newConfig);

      const result = await service.createSystemConfig(createConfigDto);
      expect(result).toEqual(newConfig);
      expect(mockConfigRepository.create).toHaveBeenCalledWith(createConfigDto);
      expect(mockConfigRepository.save).toHaveBeenCalledWith(newConfig);
    });
  });

  describe('getSystemConfig', () => {
    it('should return a system config if found', async () => {
      const config = { id: '1', configKey: 'test.config', configValue: 'test-value' };
      mockConfigRepository.findOne.mockResolvedValue(config);

      const result = await service.getSystemConfig('test.config');
      expect(result).toEqual(config);
      expect(mockConfigRepository.findOne).toHaveBeenCalledWith({
        where: { configKey: 'test.config', isActive: true },
      });
    });

    it('should throw NotFoundException if config not found', async () => {
      mockConfigRepository.findOne.mockResolvedValue(null);

      await expect(service.getSystemConfig('nonexistent.config')).rejects.toThrow('System config nonexistent.config not found');
    });
  });

  describe('listSystemConfigs', () => {
    it('should return a list of system configs and total count', async () => {
      const configs = [{ id: '1', configKey: 'test.config' }];
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([configs, 1]),
      };
      mockConfigRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.listSystemConfigs({ page: 1, limit: 10 });
      expect(result.configs).toEqual(configs);
      expect(result.total).toBe(1);
      expect(mockConfigRepository.createQueryBuilder).toHaveBeenCalledWith('config');
    });
  });

  describe('listAuditLogs', () => {
    it('should return a list of audit logs and total count', async () => {
      const logs = [{ id: '1', action: 'CREATE_ADMIN_USER' }];
      const mockQueryBuilder = {
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([logs, 1]),
      };
      mockAuditRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.listAuditLogs({ page: 1, limit: 10 });
      expect(result.logs).toEqual(logs);
      expect(result.total).toBe(1);
      expect(mockAuditRepository.createQueryBuilder).toHaveBeenCalledWith('log');
    });
  });
});