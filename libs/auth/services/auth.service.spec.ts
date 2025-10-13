import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../services/auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AuthService],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should authenticate user and return tokens', async () => {
      const loginDto = { email: 'test@example.com', password: 'password123' };
      const mockUser = {
        id: 'user123',
        email: 'test@example.com',
        name: 'Test User',
        password: 'hashed-password',
        role: 'USER',
        status: 'ACTIVE',
      };

      const mockTokens = {
        accessToken: 'jwt-token',
        refreshToken: 'refresh-token',
      };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'validatePassword').mockResolvedValue(true);
      jest.spyOn(service as any, 'generateTokens').mockResolvedValue(mockTokens);

      const result = await service.login(loginDto);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result).toHaveProperty('user');
      expect(result.accessToken).toBe('jwt-token');
      expect(result.refreshToken).toBe('refresh-token');
    });

    it('should throw error for invalid credentials', async () => {
      const loginDto = { email: 'test@example.com', password: 'wrong-password' };
      const mockUser = {
        id: 'user123',
        email: 'test@example.com',
        password: 'hashed-password',
      };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'validatePassword').mockResolvedValue(false);

      await expect(service.login(loginDto)).rejects.toThrow('Invalid credentials');
    });

    it('should throw error for non-existent user', async () => {
      const loginDto = { email: 'nonexistent@example.com', password: 'password123' };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow('User not found');
    });

    it('should throw error for inactive user', async () => {
      const loginDto = { email: 'test@example.com', password: 'password123' };
      const mockUser = {
        id: 'user123',
        email: 'test@example.com',
        password: 'hashed-password',
        status: 'INACTIVE',
      };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(mockUser);

      await expect(service.login(loginDto)).rejects.toThrow('User account is inactive');
    });
  });

  describe('register', () => {
    it('should register new user', async () => {
      const registerDto = {
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
        role: 'USER',
      };

      const mockUser = {
        id: 'user123',
        ...registerDto,
        password: 'hashed-password',
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(null);
      jest.spyOn(service as any, 'createUser').mockResolvedValue(mockUser);

      const result = await service.register(registerDto);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('message');
      expect(result.user).toEqual(mockUser);
      expect(result.message).toBe('User registered successfully');
    });

    it('should throw error for existing user', async () => {
      const registerDto = {
        email: 'existing@example.com',
        password: 'password123',
        name: 'Existing User',
        role: 'USER',
      };

      const mockUser = { id: 'user123', email: 'existing@example.com' };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(mockUser);

      await expect(service.register(registerDto)).rejects.toThrow('User already exists');
    });

    it('should handle registration failure', async () => {
      const registerDto = {
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
        role: 'USER',
      };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(null);
      jest.spyOn(service as any, 'createUser').mockRejectedValue(new Error('Registration failed'));

      await expect(service.register(registerDto)).rejects.toThrow('Registration failed');
    });
  });

  describe('refreshToken', () => {
    it('should refresh access token', async () => {
      const refreshTokenDto = { refreshToken: 'valid-refresh-token' };
      const mockUser = { id: 'user123', email: 'test@example.com' };

      const mockTokens = {
        accessToken: 'new-jwt-token',
        refreshToken: 'new-refresh-token',
      };

      jest.spyOn(service as any, 'verifyRefreshToken').mockResolvedValue({ userId: 'user123' });
      jest.spyOn(service as any, 'findUserById').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'generateTokens').mockResolvedValue(mockTokens);

      const result = await service.refreshToken(refreshTokenDto);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.accessToken).toBe('new-jwt-token');
      expect(result.refreshToken).toBe('new-refresh-token');
    });

    it('should throw error for invalid refresh token', async () => {
      const refreshTokenDto = { refreshToken: 'invalid-token' };

      jest.spyOn(service as any, 'verifyRefreshToken').mockRejectedValue(new Error('Invalid token'));

      await expect(service.refreshToken(refreshTokenDto)).rejects.toThrow('Invalid refresh token');
    });

    it('should throw error for non-existent user', async () => {
      const refreshTokenDto = { refreshToken: 'valid-refresh-token' };

      jest.spyOn(service as any, 'verifyRefreshToken').mockResolvedValue({ userId: 'non-existent' });
      jest.spyOn(service as any, 'findUserById').mockResolvedValue(null);

      await expect(service.refreshToken(refreshTokenDto)).rejects.toThrow('User not found');
    });
  });

  describe('logout', () => {
    it('should logout user successfully', async () => {
      const logoutDto = { refreshToken: 'valid-refresh-token' };

      jest.spyOn(service as any, 'verifyRefreshToken').mockResolvedValue({ userId: 'user123' });
      jest.spyOn(service as any, 'invalidateRefreshToken').mockResolvedValue({});

      const result = await service.logout(logoutDto);

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('Logged out successfully');
    });

    it('should handle logout failure', async () => {
      const logoutDto = { refreshToken: 'invalid-token' };

      jest.spyOn(service as any, 'verifyRefreshToken').mockRejectedValue(new Error('Invalid token'));

      await expect(service.logout(logoutDto)).rejects.toThrow('Invalid refresh token');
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
      jest.spyOn(service as any, 'updateUser').mockResolvedValue({ ...mockUser, password: 'hashed-new-password' });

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
      const resetPasswordDto = { email: 'test@example.com' };
      const mockUser = { id: 'user123', email: 'test@example.com' };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'generateResetToken').mockResolvedValue('reset-token');
      jest.spyOn(service as any, 'sendResetEmail').mockResolvedValue({});

      const result = await service.resetPassword(resetPasswordDto);

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('Password reset email sent');
    });

    it('should throw error when user not found', async () => {
      const resetPasswordDto = { email: 'nonexistent@example.com' };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(null);

      await expect(service.resetPassword(resetPasswordDto)).rejects.toThrow('User not found');
    });

    it('should handle reset email failure', async () => {
      const resetPasswordDto = { email: 'test@example.com' };
      const mockUser = { id: 'user123', email: 'test@example.com' };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'generateResetToken').mockResolvedValue('reset-token');
      jest.spyOn(service as any, 'sendResetEmail').mockRejectedValue(new Error('Email service error'));

      await expect(service.resetPassword(resetPasswordDto)).rejects.toThrow('Email service error');
    });
  });

  describe('verifyEmail', () => {
    it('should verify user email', async () => {
      const verifyEmailDto = { token: 'verification-token' };
      const mockUser = { id: 'user123', email: 'test@example.com', emailVerified: false };

      jest.spyOn(service as any, 'verifyEmailToken').mockResolvedValue({ userId: 'user123' });
      jest.spyOn(service as any, 'findUserById').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'updateUser').mockResolvedValue({ ...mockUser, emailVerified: true });

      const result = await service.verifyEmail(verifyEmailDto);

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('Email verified successfully');
    });

    it('should throw error for invalid verification token', async () => {
      const verifyEmailDto = { token: 'invalid-token' };

      jest.spyOn(service as any, 'verifyEmailToken').mockRejectedValue(new Error('Invalid token'));

      await expect(service.verifyEmail(verifyEmailDto)).rejects.toThrow('Invalid verification token');
    });

    it('should throw error when user not found', async () => {
      const verifyEmailDto = { token: 'verification-token' };

      jest.spyOn(service as any, 'verifyEmailToken').mockResolvedValue({ userId: 'non-existent' });
      jest.spyOn(service as any, 'findUserById').mockResolvedValue(null);

      await expect(service.verifyEmail(verifyEmailDto)).rejects.toThrow('User not found');
    });
  });

  describe('getProfile', () => {
    it('should return user profile', async () => {
      const userId = 'user123';
      const mockUser = {
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest.spyOn(service as any, 'findUserById').mockResolvedValue(mockUser);

      const result = await service.getProfile(userId);

      expect(result).toEqual(mockUser);
    });

    it('should throw error when user not found', async () => {
      const userId = 'non-existent';

      jest.spyOn(service as any, 'findUserById').mockResolvedValue(null);

      await expect(service.getProfile(userId)).rejects.toThrow('User not found');
    });
  });

  describe('Error Handling', () => {
    it('should handle authentication errors gracefully', async () => {
      const loginDto = { email: 'test@example.com', password: 'password123' };

      jest.spyOn(service as any, 'findUserByEmail').mockRejectedValue(new Error('Database error'));

      await expect(service.login(loginDto)).rejects.toThrow('Database error');
    });

    it('should handle token generation errors gracefully', async () => {
      const loginDto = { email: 'test@example.com', password: 'password123' };
      const mockUser = { id: 'user123', email: 'test@example.com', password: 'hashed-password' };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'validatePassword').mockResolvedValue(true);
      jest.spyOn(service as any, 'generateTokens').mockRejectedValue(new Error('Token generation failed'));

      await expect(service.login(loginDto)).rejects.toThrow('Token generation failed');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent authentication requests', async () => {
      const loginDto = { email: 'test@example.com', password: 'password123' };
      const mockUser = { id: 'user123', email: 'test@example.com', password: 'hashed-password' };
      const mockTokens = { accessToken: 'jwt-token', refreshToken: 'refresh-token' };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'validatePassword').mockResolvedValue(true);
      jest.spyOn(service as any, 'generateTokens').mockResolvedValue(mockTokens);

      const operations = Array.from({ length: 100 }, () => service.login(loginDto));

      const results = await Promise.all(operations);

      expect(results).toHaveLength(100);
      results.forEach(result => {
        expect(result).toHaveProperty('accessToken');
        expect(result).toHaveProperty('refreshToken');
      });
    });

    it('should handle high volume authentication requests', async () => {
      const loginDto = { email: 'test@example.com', password: 'password123' };
      const mockUser = { id: 'user123', email: 'test@example.com', password: 'hashed-password' };
      const mockTokens = { accessToken: 'jwt-token', refreshToken: 'refresh-token' };

      jest.spyOn(service as any, 'findUserByEmail').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'validatePassword').mockResolvedValue(true);
      jest.spyOn(service as any, 'generateTokens').mockResolvedValue(mockTokens);

      const start = Date.now();
      
      for (let i = 0; i < 1000; i++) {
        await service.login(loginDto);
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(10000); // Should complete within 10 seconds
    });
  });
});
