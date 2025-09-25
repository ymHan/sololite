import { Test, TestingModule } from '@nestjs/testing';
import { AdminController } from '../controllers/admin.controller';
import { AdminService } from '../services/admin.service';

describe('AdminController', () => {
  let controller: AdminController;
  let service: AdminService;

  const mockAdminService = {
    createUser: jest.fn(),
    getUser: jest.fn(),
    listUsers: jest.fn(),
    updateUser: jest.fn(),
    deleteUser: jest.fn(),
    createRole: jest.fn(),
    assignRole: jest.fn(),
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

  describe('createUser', () => {
    it('should create a new user', async () => {
      const createUserDto = {
        email: 'admin@example.com',
        password: 'password123',
        name: 'Admin User',
        role: 'ADMIN',
      };

      const mockUser = {
        id: 'user123',
        ...createUserDto,
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockAdminService.createUser.mockResolvedValue(mockUser);

      const result = await controller.createUser(createUserDto);

      expect(result).toEqual(mockUser);
      expect(mockAdminService.createUser).toHaveBeenCalledWith(createUserDto);
    });
  });

  describe('getUser', () => {
    it('should return user by id', async () => {
      const userId = 'user123';
      const mockUser = {
        id: userId,
        email: 'admin@example.com',
        name: 'Admin User',
        role: 'ADMIN',
        status: 'ACTIVE',
      };

      mockAdminService.getUser.mockResolvedValue(mockUser);

      const result = await controller.getUser(userId);

      expect(result).toEqual(mockUser);
      expect(mockAdminService.getUser).toHaveBeenCalledWith(userId);
    });
  });

  describe('listUsers', () => {
    it('should return paginated list of users', async () => {
      const listUsersDto = {
        page: 1,
        limit: 10,
        search: 'admin',
        role: 'ADMIN' as const,
      };

      const mockResult = {
        users: [
          { id: '1', email: 'admin1@example.com', role: 'ADMIN' },
          { id: '2', email: 'admin2@example.com', role: 'ADMIN' },
        ],
        total: 2,
      };

      mockAdminService.listUsers.mockResolvedValue(mockResult);

      const result = await controller.listUsers(listUsersDto);

      expect(result).toEqual(mockResult);
      expect(mockAdminService.listUsers).toHaveBeenCalledWith(listUsersDto);
    });
  });

  describe('updateUser', () => {
    it('should update user successfully', async () => {
      const userId = 'user123';
      const updateUserDto = {
        name: 'Updated Admin',
        role: 'SUPER_ADMIN',
      };

      const mockUpdatedUser = {
        id: userId,
        ...updateUserDto,
        email: 'admin@example.com',
        status: 'ACTIVE',
        updatedAt: new Date(),
      };

      mockAdminService.updateUser.mockResolvedValue(mockUpdatedUser);

      const result = await controller.updateUser(userId, updateUserDto);

      expect(result).toEqual(mockUpdatedUser);
      expect(mockAdminService.updateUser).toHaveBeenCalledWith(userId, updateUserDto);
    });
  });

  describe('deleteUser', () => {
    it('should delete user successfully', async () => {
      const userId = 'user123';
      mockAdminService.deleteUser.mockResolvedValue(undefined);

      await controller.deleteUser(userId);

      expect(mockAdminService.deleteUser).toHaveBeenCalledWith(userId);
    });
  });

  describe('createRole', () => {
    it('should create a new role', async () => {
      const createRoleDto = {
        name: 'MODERATOR',
        description: 'Moderator role',
        permissions: ['read', 'write'],
      };

      const mockRole = {
        id: 'role123',
        ...createRoleDto,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockAdminService.createRole.mockResolvedValue(mockRole);

      const result = await controller.createRole(createRoleDto);

      expect(result).toEqual(mockRole);
      expect(mockAdminService.createRole).toHaveBeenCalledWith(createRoleDto);
    });
  });

  describe('assignRole', () => {
    it('should assign role to user', async () => {
      const userId = 'user123';
      const roleId = 'role123';

      mockAdminService.assignRole.mockResolvedValue({ success: true });

      const result = await controller.assignRole(userId, roleId);

      expect(result).toEqual({ success: true });
      expect(mockAdminService.assignRole).toHaveBeenCalledWith(userId, roleId);
    });
  });
});
