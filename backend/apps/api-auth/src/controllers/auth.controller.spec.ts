import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from '../services/auth.service';
import { UserService } from '../services/user.service';
import { SessionService } from '../services/session.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;
  let userService: UserService;
  let sessionService: SessionService;

  const mockAuthService = {
    login: jest.fn(),
    register: jest.fn(),
    refreshToken: jest.fn(),
    logout: jest.fn(),
    validateToken: jest.fn(),
  };

  const mockUserService = {
    findByEmail: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
  };

  const mockSessionService = {
    createSession: jest.fn(),
    invalidateSession: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
        {
          provide: UserService,
          useValue: mockUserService,
        },
        {
          provide: SessionService,
          useValue: mockSessionService,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
    userService = module.get<UserService>(UserService);
    sessionService = module.get<SessionService>(SessionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('login', () => {
    it('사용자 인증 후 토큰을 반환해야 함', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'password123',
        deviceFingerprint: 'device123',
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
      };

      const mockResult = {
        accessToken: 'jwt-access-token',
        refreshToken: 'jwt-refresh-token',
        user: {
          id: 'user123',
          email: 'test@example.com',
          name: 'Test User',
        },
      };

      mockAuthService.login.mockResolvedValue(mockResult);

      const result = await controller.login(loginData);

      expect(result.success).toBe(true);
      expect(result.accessToken).toBe(mockResult.accessToken);
      expect(result.refreshToken).toBe(mockResult.refreshToken);
      expect(result.user).toEqual(mockResult.user);
      expect(mockAuthService.login).toHaveBeenCalledWith(
        loginData.email,
        loginData.password,
        loginData.deviceFingerprint,
        loginData.ipAddress,
        loginData.userAgent,
      );
    });

    it('로그인 실패 시 에러 메시지를 반환해야 함', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'wrong-password',
      };

      mockAuthService.login.mockRejectedValue(new Error('Invalid credentials'));

      const result = await controller.login(loginData);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Invalid credentials');
      expect(result.accessToken).toBeUndefined();
    });
  });

  describe('register', () => {
    it('새로운 사용자를 등록해야 함', async () => {
      const registerData = {
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
        phone: '010-1234-5678',
      };

      const mockUser = {
        id: 'user123',
        email: registerData.email,
        name: registerData.name,
      };

      mockAuthService.register.mockResolvedValue(mockUser);

      const result = await controller.register(registerData);

      expect(result.success).toBe(true);
      expect(result.user).toEqual(mockUser);
      expect(mockAuthService.register).toHaveBeenCalledWith(
        registerData.email,
        registerData.password,
        registerData.name,
        registerData.phone,
        undefined,
        undefined,
        undefined,
      );
    });

    it('등록 실패 시 에러 메시지를 반환해야 함', async () => {
      const registerData = {
        email: 'existing@example.com',
        password: 'password123',
        name: 'New User',
      };

      mockAuthService.register.mockRejectedValue(new Error('Email already exists'));

      const result = await controller.register(registerData);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Email already exists');
      expect(result.user).toBeUndefined();
    });
  });

  describe('refreshToken', () => {
    it('새로운 액세스 토큰을 발급해야 함', async () => {
      const refreshData = {
        refreshToken: 'old-refresh-token',
        deviceFingerprint: 'device123',
      };

      const mockResult = {
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
      };

      mockAuthService.refreshToken.mockResolvedValue(mockResult);

      const result = await controller.refreshToken(refreshData);

      expect(result.success).toBe(true);
      expect(result.accessToken).toBe(mockResult.accessToken);
      expect(result.refreshToken).toBe(mockResult.refreshToken);
      expect(mockAuthService.refreshToken).toHaveBeenCalledWith(
        refreshData.refreshToken,
        refreshData.deviceFingerprint,
      );
    });

    it('유효하지 않은 리프레시 토큰은 거부해야 함', async () => {
      const refreshData = {
        refreshToken: 'invalid-token',
      };

      mockAuthService.refreshToken.mockRejectedValue(new Error('Invalid refresh token'));

      const result = await controller.refreshToken(refreshData);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Invalid refresh token');
    });
  });

  describe('logout', () => {
    it('사용자 로그아웃을 처리해야 함', async () => {
      const logoutData = {
        refreshToken: 'refresh-token',
      };

      mockAuthService.logout.mockResolvedValue(undefined);

      const result = await controller.logout(logoutData);

      expect(result.success).toBe(true);
      expect(mockAuthService.logout).toHaveBeenCalledWith(logoutData.refreshToken);
    });

    it('로그아웃 실패 시 에러 메시지를 반환해야 함', async () => {
      const logoutData = {
        refreshToken: 'invalid-token',
      };

      mockAuthService.logout.mockRejectedValue(new Error('Token not found'));

      const result = await controller.logout(logoutData);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Token not found');
    });
  });

  describe('validateToken', () => {
    it('유효한 토큰을 검증하고 사용자 정보를 반환해야 함', async () => {
      const tokenData = {
        token: 'valid-token',
      };

      const mockUser = {
        id: 'user123',
        email: 'test@example.com',
        name: 'Test User',
      };

      mockAuthService.validateToken.mockResolvedValue(mockUser);

      const result = await controller.validateToken(tokenData);

      expect(result.valid).toBe(true);
      expect(result.user).toEqual(mockUser);
      expect(mockAuthService.validateToken).toHaveBeenCalledWith(tokenData.token);
    });

    it('유효하지 않은 토큰은 거부해야 함', async () => {
      const tokenData = {
        token: 'invalid-token',
      };

      mockAuthService.validateToken.mockRejectedValue(new Error('Invalid token'));

      const result = await controller.validateToken(tokenData);

      expect(result.valid).toBe(false);
      expect(result.message).toBe('Invalid token');
    });
  });

  describe('HTTP Endpoints', () => {
    it('httpLogin이 login을 호출해야 함', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'password123',
      };

      const mockResult = {
        accessToken: 'token',
        refreshToken: 'refresh',
        user: { id: '1', email: loginData.email },
      };

      mockAuthService.login.mockResolvedValue(mockResult);

      await controller.httpLogin(loginData);

      expect(mockAuthService.login).toHaveBeenCalled();
    });

    it('httpRegister가 register를 호출해야 함', async () => {
      const registerData = {
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
      };

      const mockUser = {
        id: '1',
        email: registerData.email,
        name: registerData.name,
      };

      mockAuthService.register.mockResolvedValue(mockUser);

      await controller.httpRegister(registerData);

      expect(mockAuthService.register).toHaveBeenCalled();
    });

    it('httpRefreshToken이 refreshToken을 호출해야 함', async () => {
      const refreshData = {
        refreshToken: 'refresh-token',
      };

      const mockResult = {
        accessToken: 'new-token',
        refreshToken: 'new-refresh',
      };

      mockAuthService.refreshToken.mockResolvedValue(mockResult);

      await controller.httpRefreshToken(refreshData);

      expect(mockAuthService.refreshToken).toHaveBeenCalled();
    });

    it('httpLogout이 logout을 호출해야 함', async () => {
      const logoutData = {
        refreshToken: 'refresh-token',
      };

      mockAuthService.logout.mockResolvedValue(undefined);

      await controller.httpLogout(logoutData);

      expect(mockAuthService.logout).toHaveBeenCalled();
    });

    it('httpValidateToken이 validateToken을 호출해야 함', async () => {
      const token = 'test-token';
      const mockUser = {
        id: '1',
        email: 'test@example.com',
      };

      mockAuthService.validateToken.mockResolvedValue(mockUser);

      await controller.httpValidateToken(token);

      expect(mockAuthService.validateToken).toHaveBeenCalledWith(token);
    });
  });

  describe('getProfile', () => {
    it('현재 로그인한 사용자 프로필을 반환해야 함', async () => {
      const mockUser = {
        id: 'user123',
        email: 'test@example.com',
        name: 'Test User',
      };

      const result = await controller.getProfile(mockUser);

      expect(result.user).toEqual(mockUser);
    });

    it('사용자 객체를 그대로 반환해야 함', async () => {
      const mockUser = {
        id: 'user456',
        email: 'another@example.com',
        name: 'Another User',
        role: 'admin',
      };

      const result = await controller.getProfile(mockUser);

      expect(result.user).toBe(mockUser);
      expect(result.user.role).toBe('admin');
    });
  });
});
