import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from '../controllers/auth.controller';
import { AuthService } from '../services/auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let service: AuthService;

  const mockAuthService = {
    login: jest.fn(),
    register: jest.fn(),
    refreshToken: jest.fn(),
    logout: jest.fn(),
    getProfile: jest.fn(),
    changePassword: jest.fn(),
    resetPassword: jest.fn(),
    verifyEmail: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should authenticate user and return tokens', async () => {
      const loginDto = { email: 'test@example.com', password: 'password123' };
      const expectedResponse = {
        accessToken: 'jwt-token',
        refreshToken: 'refresh-token',
        user: { id: 'user123', email: 'test@example.com' },
      };

      mockAuthService.login.mockResolvedValue(expectedResponse);

      const result = await controller.login(loginDto);

      expect(result).toEqual(expectedResponse);
      expect(mockAuthService.login).toHaveBeenCalledWith(loginDto);
    });
  });

  describe('register', () => {
    it('should register new user', async () => {
      const registerDto = {
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
      };

      const expectedResponse = {
        message: 'User registered successfully',
        user: { id: 'user123', email: 'new@example.com' },
      };

      mockAuthService.register.mockResolvedValue(expectedResponse);

      const result = await controller.register(registerDto);

      expect(result).toEqual(expectedResponse);
      expect(mockAuthService.register).toHaveBeenCalledWith(registerDto);
    });
  });

  describe('refreshToken', () => {
    it('should refresh access token', async () => {
      const refreshTokenDto = { refreshToken: 'refresh-token' };
      const expectedResponse = {
        accessToken: 'new-jwt-token',
        refreshToken: 'new-refresh-token',
      };

      mockAuthService.refreshToken.mockResolvedValue(expectedResponse);

      const result = await controller.refreshToken(refreshTokenDto);

      expect(result).toEqual(expectedResponse);
      expect(mockAuthService.refreshToken).toHaveBeenCalledWith(refreshTokenDto);
    });
  });

  describe('logout', () => {
    it('should logout user', async () => {
      const logoutDto = { refreshToken: 'refresh-token' };
      const expectedResponse = { message: 'Logged out successfully' };

      mockAuthService.logout.mockResolvedValue(expectedResponse);

      const result = await controller.logout(logoutDto);

      expect(result).toEqual(expectedResponse);
      expect(mockAuthService.logout).toHaveBeenCalledWith(logoutDto);
    });
  });

  describe('getProfile', () => {
    it('should return user profile', async () => {
      const userId = 'user123';
      const expectedResponse = {
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        createdAt: new Date(),
      };

      mockAuthService.getProfile.mockResolvedValue(expectedResponse);

      const result = await controller.getProfile(userId);

      expect(result).toEqual(expectedResponse);
      expect(mockAuthService.getProfile).toHaveBeenCalledWith(userId);
    });
  });

  describe('changePassword', () => {
    it('should change user password', async () => {
      const userId = 'user123';
      const changePasswordDto = {
        currentPassword: 'old-password',
        newPassword: 'new-password',
      };

      const expectedResponse = { message: 'Password changed successfully' };

      mockAuthService.changePassword.mockResolvedValue(expectedResponse);

      const result = await controller.changePassword(userId, changePasswordDto);

      expect(result).toEqual(expectedResponse);
      expect(mockAuthService.changePassword).toHaveBeenCalledWith(userId, changePasswordDto);
    });
  });

  describe('resetPassword', () => {
    it('should reset user password', async () => {
      const resetPasswordDto = { email: 'test@example.com' };
      const expectedResponse = { message: 'Password reset email sent' };

      mockAuthService.resetPassword.mockResolvedValue(expectedResponse);

      const result = await controller.resetPassword(resetPasswordDto);

      expect(result).toEqual(expectedResponse);
      expect(mockAuthService.resetPassword).toHaveBeenCalledWith(resetPasswordDto);
    });
  });

  describe('verifyEmail', () => {
    it('should verify user email', async () => {
      const verifyEmailDto = { token: 'verification-token' };
      const expectedResponse = { message: 'Email verified successfully' };

      mockAuthService.verifyEmail.mockResolvedValue(expectedResponse);

      const result = await controller.verifyEmail(verifyEmailDto);

      expect(result).toEqual(expectedResponse);
      expect(mockAuthService.verifyEmail).toHaveBeenCalledWith(verifyEmailDto);
    });
  });
});
