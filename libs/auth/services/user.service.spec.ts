import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from '../services/user.service';

describe('UserService', () => {
  let service: UserService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UserService],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findByEmail', () => {
    it('should return user by email', async () => {
      const email = 'test@example.com';
      const mockUser = {
        id: 'user123',
        email,
        name: 'Test User',
        password: 'hashed-password',
        role: 'USER',
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(mockUser);

      const result = await service.findByEmail(email);

      expect(result).toEqual(mockUser);
    });

    it('should return null for non-existent user', async () => {
      const email = 'nonexistent@example.com';

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(null);

      const result = await service.findByEmail(email);

      expect(result).toBeNull();
    });

    it('should handle invalid email format', async () => {
      const email = 'invalid-email';

      await expect(service.findByEmail(email)).rejects.toThrow();
    });
  });

  describe('findById', () => {
    it('should return user by id', async () => {
      const userId = 'user123';
      const mockUser = {
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        status: 'ACTIVE',
      };

      jest.spyOn(service as any, 'findUserById').mockResolvedValue(mockUser);

      const result = await service.findById(userId);

      expect(result).toEqual(mockUser);
    });

    it('should return null for non-existent user', async () => {
      const userId = 'non-existent';

      jest.spyOn(service as any, 'findUserById').mockResolvedValue(null);

      const result = await service.findById(userId);

      expect(result).toBeNull();
    });

    it('should handle invalid user id', async () => {
      const userId = '';

      await expect(service.findById(userId)).rejects.toThrow();
    });
  });

  describe('createUser', () => {
    it('should create new user', async () => {
      const createUserDto = {
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
        role: 'USER',
      };

      const mockUser = {
        id: 'user123',
        ...createUserDto,
        password: 'hashed-password',
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest.spyOn(service as any, 'createUserData').mockResolvedValue(mockUser);

      const result = await service.createUser(createUserDto);

      expect(result).toEqual(mockUser);
    });

    it('should handle user creation failure', async () => {
      const createUserDto = {
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
        role: 'USER',
      };

      jest.spyOn(service as any, 'createUserData').mockRejectedValue(new Error('Database error'));

      await expect(service.createUser(createUserDto)).rejects.toThrow('Database error');
    });

    it('should handle duplicate email', async () => {
      const createUserDto = {
        email: 'existing@example.com',
        password: 'password123',
        name: 'New User',
        role: 'USER',
      };

      jest.spyOn(service as any, 'createUserData').mockRejectedValue(new Error('Email already exists'));

      await expect(service.createUser(createUserDto)).rejects.toThrow('Email already exists');
    });
  });

  describe('updateUser', () => {
    it('should update user', async () => {
      const userId = 'user123';
      const updateUserDto = {
        name: 'Updated User',
        email: 'updated@example.com',
        role: 'ADMIN',
      };

      const mockUpdatedUser = {
        id: userId,
        ...updateUserDto,
        status: 'ACTIVE',
        updatedAt: new Date(),
      };

      jest.spyOn(service as any, 'findUserById').mockResolvedValue({ id: userId });
      jest.spyOn(service as any, 'updateUserData').mockResolvedValue(mockUpdatedUser);

      const result = await service.updateUser(userId, updateUserDto);

      expect(result).toEqual(mockUpdatedUser);
    });

    it('should throw error when user not found', async () => {
      const userId = 'non-existent';
      const updateUserDto = { name: 'Updated User' };

      jest.spyOn(service as any, 'findUserById').mockResolvedValue(null);

      await expect(service.updateUser(userId, updateUserDto)).rejects.toThrow('User not found');
    });

    it('should handle update failure', async () => {
      const userId = 'user123';
      const updateUserDto = { name: 'Updated User' };

      jest.spyOn(service as any, 'findUserById').mockResolvedValue({ id: userId });
      jest.spyOn(service as any, 'updateUserData').mockRejectedValue(new Error('Update failed'));

      await expect(service.updateUser(userId, updateUserDto)).rejects.toThrow('Update failed');
    });
  });

  describe('deleteUser', () => {
    it('should soft delete user', async () => {
      const userId = 'user123';

      jest.spyOn(service as any, 'findUserById').mockResolvedValue({ id: userId });
      jest.spyOn(service as any, 'softDeleteUser').mockResolvedValue({});

      const result = await service.deleteUser(userId);

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('User deleted successfully');
    });

    it('should throw error when user not found', async () => {
      const userId = 'non-existent';

      jest.spyOn(service as any, 'findUserById').mockResolvedValue(null);

      await expect(service.deleteUser(userId)).rejects.toThrow('User not found');
    });

    it('should handle delete failure', async () => {
      const userId = 'user123';

      jest.spyOn(service as any, 'findUserById').mockResolvedValue({ id: userId });
      jest.spyOn(service as any, 'softDeleteUser').mockRejectedValue(new Error('Delete failed'));

      await expect(service.deleteUser(userId)).rejects.toThrow('Delete failed');
    });
  });

  describe('listUsers', () => {
    it('should return paginated list of users', async () => {
      const listUsersDto = { page: 1, limit: 10, search: 'test' };
      const mockUsers = [
        { id: '1', email: 'test1@example.com', name: 'Test User 1' },
        { id: '2', email: 'test2@example.com', name: 'Test User 2' },
      ];

      jest.spyOn(service as any, 'findUsers').mockResolvedValue(mockUsers);
      jest.spyOn(service as any, 'countUsers').mockResolvedValue(2);

      const result = await service.listUsers(listUsersDto);

      expect(result.users).toEqual(mockUsers);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
    });

    it('should handle empty results', async () => {
      const listUsersDto = { page: 1, limit: 10 };

      jest.spyOn(service as any, 'findUsers').mockResolvedValue([]);
      jest.spyOn(service as any, 'countUsers').mockResolvedValue(0);

      const result = await service.listUsers(listUsersDto);

      expect(result.users).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should handle search filters', async () => {
      const listUsersDto = { page: 1, limit: 10, search: 'admin', role: 'ADMIN' };
      const mockUsers = [
        { id: '1', email: 'admin1@example.com', name: 'Admin User 1', role: 'ADMIN' },
        { id: '2', email: 'admin2@example.com', name: 'Admin User 2', role: 'ADMIN' },
      ];

      jest.spyOn(service as any, 'findUsers').mockResolvedValue(mockUsers);
      jest.spyOn(service as any, 'countUsers').mockResolvedValue(2);

      const result = await service.listUsers(listUsersDto);

      expect(result.users).toEqual(mockUsers);
      expect(result.total).toBe(2);
    });
  });

  describe('changePassword', () => {
    it('should change user password', async () => {
      const userId = 'user123';
      const changePasswordDto = {
        currentPassword: 'old-password',
        newPassword: 'new-password',
      };

      const mockUser = { id: userId, password: 'hashed-old-password' };

      jest.spyOn(service as any, 'findUserById').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'validatePassword').mockResolvedValue(true);
      jest.spyOn(service as any, 'updateUserData').mockResolvedValue({ ...mockUser, password: 'hashed-new-password' });

      const result = await service.changePassword(userId, changePasswordDto);

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('Password changed successfully');
    });

    it('should throw error for incorrect current password', async () => {
      const userId = 'user123';
      const changePasswordDto = {
        currentPassword: 'wrong-password',
        newPassword: 'new-password',
      };

      const mockUser = { id: userId, password: 'hashed-old-password' };

      jest.spyOn(service as any, 'findUserById').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'validatePassword').mockResolvedValue(false);

      await expect(service.changePassword(userId, changePasswordDto)).rejects.toThrow('Current password is incorrect');
    });

    it('should throw error when user not found', async () => {
      const userId = 'non-existent';
      const changePasswordDto = {
        currentPassword: 'old-password',
        newPassword: 'new-password',
      };

      jest.spyOn(service as any, 'findUserById').mockResolvedValue(null);

      await expect(service.changePassword(userId, changePasswordDto)).rejects.toThrow('User not found');
    });
  });

  describe('resetPassword', () => {
    it('should reset user password', async () => {
      const email = 'test@example.com';
      const resetToken = 'reset-token-123';

      const mockUser = { id: 'user123', email, resetToken: 'hashed-reset-token' };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'validateResetToken').mockResolvedValue(true);
      jest.spyOn(service as any, 'updateUserData').mockResolvedValue({ ...mockUser, password: 'hashed-new-password' });

      const result = await service.resetPassword(email, resetToken, 'new-password');

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('Password reset successfully');
    });

    it('should throw error for invalid reset token', async () => {
      const email = 'test@example.com';
      const resetToken = 'invalid-token';

      const mockUser = { id: 'user123', email, resetToken: 'hashed-reset-token' };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'validateResetToken').mockResolvedValue(false);

      await expect(service.resetPassword(email, resetToken, 'new-password')).rejects.toThrow('Invalid reset token');
    });

    it('should throw error when user not found', async () => {
      const email = 'nonexistent@example.com';
      const resetToken = 'reset-token-123';

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(null);

      await expect(service.resetPassword(email, resetToken, 'new-password')).rejects.toThrow('User not found');
    });
  });

  describe('getUserStatistics', () => {
    it('should return user statistics', async () => {
      const mockStats = {
        totalUsers: 1000,
        activeUsers: 950,
        inactiveUsers: 50,
        newUsersThisMonth: 100,
        usersByRole: [
          { role: 'USER', count: 800 },
          { role: 'ADMIN', count: 150 },
          { role: 'SUPER_ADMIN', count: 50 },
        ],
        averageUsersPerDay: 10,
        peakUsersPerDay: 50,
      };

      jest.spyOn(service as any, 'calculateUserStats').mockResolvedValue(mockStats);

      const result = await service.getUserStatistics();

      expect(result).toEqual(mockStats);
    });
  });

  describe('Error Handling', () => {
    it('should handle database connection errors gracefully', async () => {
      const email = 'test@example.com';

      jest.spyOn(service as any, 'findUserByEmail').mockRejectedValue(new Error('Database connection failed'));

      await expect(service.findByEmail(email)).rejects.toThrow('Database connection failed');
    });

    it('should handle user service errors gracefully', async () => {
      const createUserDto = {
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
        role: 'USER',
      };

      jest.spyOn(service as any, 'createUserData').mockRejectedValue(new Error('User service error'));

      await expect(service.createUser(createUserDto)).rejects.toThrow('User service error');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent user operations', async () => {
      const email = 'test@example.com';
      const mockUser = { id: 'user123', email, name: 'Test User' };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(mockUser);

      const operations = [
        service.findByEmail(email),
        service.findByEmail(email),
        service.findByEmail(email),
      ];

      const results = await Promise.all(operations);

      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toEqual(mockUser);
      });
    });

    it('should handle high volume user operations', async () => {
      const email = 'test@example.com';
      const mockUser = { id: 'user123', email, name: 'Test User' };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(mockUser);

      const start = Date.now();
      
      for (let i = 0; i < 1000; i++) {
        await service.findByEmail(email);
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
