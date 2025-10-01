import { Test, TestingModule } from '@nestjs/testing';
import { AdminController } from './admin.controller';
import { AdminService } from '../services/admin.service';
import { ConflictException, NotFoundException } from '@nestjs/common';

describe('AdminController', () => {
  let controller: AdminController;
  let service: AdminService;

  const mockAdminService = {
    createAdminUser: jest.fn(),
    getAdminUser: jest.fn(),
    listAdminUsers: jest.fn(),
    updateAdminUser: jest.fn(),
    deleteAdminUser: jest.fn(),
    createSystemConfig: jest.fn(),
    getSystemConfig: jest.fn(),
    listSystemConfigs: jest.fn(),
    updateSystemConfig: jest.fn(),
    listAuditLogs: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminController],
      providers: [
        {
          provide: AdminService,
          useValue: mockAdminService,
        },
      ],
    }).compile();

    controller = module.get<AdminController>(AdminController);
    service = module.get<AdminService>(AdminService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getHealth', () => {
    it('헬스 체크 응답을 반환해야 함', () => {
      const result = controller.getHealth();
      
      expect(result).toHaveProperty('status', 'ok');
      expect(result).toHaveProperty('service', 'admin-service');
      expect(result).toHaveProperty('timestamp');
      expect(result).toHaveProperty('version', '1.0.0');
    });
  });

  describe('createAdminUser', () => {
    it('새로운 관리자 사용자를 생성해야 함', async () => {
      const request = {
        username: 'admin1',
        email: 'admin1@example.com',
        password: 'password123',
        first_name: 'Admin',
        last_name: 'User',
        role: 'ADMIN',
        permissions: '["read", "write"]',
        created_by: 'system',
      };

      const mockUser = {
        id: 'user-123',
        username: request.username,
        email: request.email,
        firstName: request.first_name,
        lastName: request.last_name,
        role: request.role,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockAdminService.createAdminUser.mockResolvedValue(mockUser);

      const result = await controller.createAdminUser(request);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Admin user created successfully');
      expect(result.user).toBeDefined();
      expect(result.user.username).toBe(request.username);
      expect(mockAdminService.createAdminUser).toHaveBeenCalledWith(
        expect.objectContaining({
          username: request.username,
          email: request.email,
        })
      );
    });

    it('사용자 생성 실패 시 에러 응답을 반환해야 함', async () => {
      const request = {
        username: 'admin1',
        email: 'admin1@example.com',
        password: 'password123',
        first_name: 'Admin',
        last_name: 'User',
        role: 'ADMIN',
        created_by: 'system',
      };

      mockAdminService.createAdminUser.mockRejectedValue(
        new ConflictException('Username or email already exists')
      );

      const result = await controller.createAdminUser(request);

      expect(result.success).toBe(false);
      expect(result.message).toContain('Username or email already exists');
      expect(result.user).toBeUndefined();
    });
  });

  describe('getAdminUser', () => {
    it('ID로 관리자 사용자를 조회해야 함', async () => {
      const userId = 'user-123';
      const mockUser = {
        id: userId,
        username: 'admin1',
        email: 'admin1@example.com',
        firstName: 'Admin',
        lastName: 'User',
        role: 'ADMIN',
        isActive: true,
      };

      mockAdminService.getAdminUser.mockResolvedValue(mockUser);

      const result = await controller.getAdminUser({ id: userId });

      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.user.id).toBe(userId);
      expect(mockAdminService.getAdminUser).toHaveBeenCalledWith(userId);
    });

    it('존재하지 않는 사용자 조회 시 에러 응답을 반환해야 함', async () => {
      const userId = 'non-existent';

      mockAdminService.getAdminUser.mockRejectedValue(
        new NotFoundException(`Admin user with ID ${userId} not found`)
      );

      const result = await controller.getAdminUser({ id: userId });

      expect(result.success).toBe(false);
      expect(result.message).toContain('not found');
      expect(result.user).toBeUndefined();
    });
  });

  describe('listAdminUsers', () => {
    it('페이지네이션된 관리자 사용자 목록을 반환해야 함', async () => {
      const request = {
        page: 1,
        limit: 10,
        search: 'admin',
        role: 'ADMIN',
        is_active: true,
      };

      const mockUsers = [
        {
          id: '1',
          username: 'admin1',
          email: 'admin1@example.com',
          role: 'ADMIN',
          isActive: true,
        },
        {
          id: '2',
          username: 'admin2',
          email: 'admin2@example.com',
          role: 'ADMIN',
          isActive: true,
        },
      ];

      mockAdminService.listAdminUsers.mockResolvedValue({
        users: mockUsers,
        total: 2,
      });

      const result = await controller.listAdminUsers(request);

      expect(result.success).toBe(true);
      expect(result.users).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(mockAdminService.listAdminUsers).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 10,
          search: 'admin',
        })
      );
    });
  });

  describe('updateAdminUser', () => {
    it('관리자 사용자 정보를 업데이트해야 함', async () => {
      const request = {
        id: 'user-123',
        first_name: 'Updated',
        last_name: 'Name',
        role: 'SUPER_ADMIN',
        is_active: true,
      };

      const mockUpdatedUser = {
        id: request.id,
        username: 'admin1',
        email: 'admin1@example.com',
        firstName: request.first_name,
        lastName: request.last_name,
        role: request.role,
        isActive: request.is_active,
        updatedAt: new Date(),
      };

      mockAdminService.updateAdminUser.mockResolvedValue(mockUpdatedUser);

      const result = await controller.updateAdminUser(request);

      expect(result.success).toBe(true);
      expect(result.user.first_name).toBe(request.first_name);
      expect(result.user.last_name).toBe(request.last_name);
      expect(mockAdminService.updateAdminUser).toHaveBeenCalledWith(
        request.id,
        expect.any(Object)
      );
    });
  });

  describe('deleteAdminUser', () => {
    it('관리자 사용자를 삭제해야 함', async () => {
      const request = { id: 'user-123' };

      mockAdminService.deleteAdminUser.mockResolvedValue(undefined);

      const result = await controller.deleteAdminUser(request);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Admin user deleted successfully');
      expect(mockAdminService.deleteAdminUser).toHaveBeenCalledWith(request.id);
    });
  });

  describe('createSystemConfig', () => {
    it('새로운 시스템 설정을 생성해야 함', async () => {
      const request = {
        config_key: 'app.max_upload_size',
        category: 'application',
        config_value: '10MB',
        description: 'Maximum upload file size',
        value_type: 'string',
        is_encrypted: false,
      };

      const mockConfig = {
        id: 'config-123',
        configKey: request.config_key,
        category: request.category,
        configValue: request.config_value,
        description: request.description,
        valueType: request.value_type,
        isEncrypted: request.is_encrypted,
        isActive: true,
        version: 1,
        createdAt: new Date(),
      };

      mockAdminService.createSystemConfig.mockResolvedValue(mockConfig);

      const result = await controller.createSystemConfig(request);

      expect(result.success).toBe(true);
      expect(result.config.config_key).toBe(request.config_key);
      expect(mockAdminService.createSystemConfig).toHaveBeenCalled();
    });
  });

  describe('getSystemConfig', () => {
    it('설정 키로 시스템 설정을 조회해야 함', async () => {
      const configKey = 'app.max_upload_size';
      const mockConfig = {
        id: 'config-123',
        configKey: configKey,
        category: 'application',
        configValue: '10MB',
        isActive: true,
      };

      mockAdminService.getSystemConfig.mockResolvedValue(mockConfig);

      const result = await controller.getSystemConfig({ config_key: configKey });

      expect(result.success).toBe(true);
      expect(result.config.config_key).toBe(configKey);
      expect(mockAdminService.getSystemConfig).toHaveBeenCalledWith(configKey);
    });
  });

  describe('listSystemConfigs', () => {
    it('시스템 설정 목록을 반환해야 함', async () => {
      const request = {
        page: 1,
        limit: 10,
        category: 'application',
      };

      const mockConfigs = [
        {
          id: '1',
          configKey: 'app.max_upload_size',
          configValue: '10MB',
          category: 'application',
        },
        {
          id: '2',
          configKey: 'app.session_timeout',
          configValue: '3600',
          category: 'application',
        },
      ];

      mockAdminService.listSystemConfigs.mockResolvedValue({
        configs: mockConfigs,
        total: 2,
      });

      const result = await controller.listSystemConfigs(request);

      expect(result.success).toBe(true);
      expect(result.configs).toHaveLength(2);
      expect(result.total).toBe(2);
    });
  });

  describe('updateSystemConfig', () => {
    it('시스템 설정을 업데이트해야 함', async () => {
      const request = {
        config_key: 'app.max_upload_size',
        config_value: '20MB',
        description: 'Updated max upload size',
        is_active: true,
      };

      const mockConfig = {
        id: 'config-123',
        configKey: request.config_key,
        configValue: request.config_value,
        description: request.description,
        isActive: request.is_active,
        version: 2,
        updatedAt: new Date(),
      };

      mockAdminService.updateSystemConfig.mockResolvedValue(mockConfig);

      const result = await controller.updateSystemConfig(request);

      expect(result.success).toBe(true);
      expect(result.config.config_value).toBe(request.config_value);
      expect(result.config.version).toBe(2);
    });
  });

  describe('listAuditLogs', () => {
    it('감사 로그 목록을 반환해야 함', async () => {
      const request = {
        page: 1,
        limit: 10,
        user_id: 'user-123',
        action: 'CREATE_ADMIN_USER',
      };

      const mockLogs = [
        {
          id: '1',
          userId: 'user-123',
          username: 'admin1',
          action: 'CREATE_ADMIN_USER',
          resourceType: 'ADMIN_USER',
          resourceId: 'user-456',
          isSuccess: true,
          createdAt: new Date(),
        },
      ];

      mockAdminService.listAuditLogs.mockResolvedValue({
        logs: mockLogs,
        total: 1,
      });

      const result = await controller.listAuditLogs(request);

      expect(result.success).toBe(true);
      expect(result.logs).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.logs[0].action).toBe('CREATE_ADMIN_USER');
    });
  });

  describe('HTTP Endpoints', () => {
    it('createAdminUserHttp가 createAdminUser를 호출해야 함', async () => {
      const body = {
        username: 'admin1',
        email: 'admin1@example.com',
        password: 'password123',
        first_name: 'Admin',
        last_name: 'User',
        role: 'ADMIN',
        created_by: 'system',
      };

      const mockUser = {
        id: 'user-123',
        username: body.username,
        email: body.email,
      };

      mockAdminService.createAdminUser.mockResolvedValue(mockUser);

      await controller.createAdminUserHttp(body);

      expect(mockAdminService.createAdminUser).toHaveBeenCalled();
    });

    it('getAdminUserHttp가 getAdminUser를 호출해야 함', async () => {
      const userId = 'user-123';
      const mockUser = {
        id: userId,
        username: 'admin1',
      };

      mockAdminService.getAdminUser.mockResolvedValue(mockUser);

      await controller.getAdminUserHttp(userId);

      expect(mockAdminService.getAdminUser).toHaveBeenCalledWith(userId);
    });

    it('listAdminUsersHttp가 쿼리 파라미터를 처리해야 함', async () => {
      mockAdminService.listAdminUsers.mockResolvedValue({
        users: [],
        total: 0,
      });

      await controller.listAdminUsersHttp(1, 10, 'admin', 'ADMIN', true);

      expect(mockAdminService.listAdminUsers).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 10,
          search: 'admin',
          role: 'ADMIN',
          isActive: true,
        })
      );
    });
  });
});
