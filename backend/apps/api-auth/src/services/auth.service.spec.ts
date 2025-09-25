import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../services/auth.service';
import { UserService } from '../services/user.service';
import { SessionService } from '../services/session.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { User } from '@libs/entities/auth-service';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;
  let userService: UserService;
  let sessionService: SessionService;
  let jwtService: JwtService;
  let configService: ConfigService;

  const mockUserService = {
    findByEmail: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };

  const mockSessionService = {
    createSession: jest.fn(),
    validateSession: jest.fn(),
    invalidateSession: jest.fn(),
    invalidateUserSessions: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn(),
    verify: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      if (key === 'JWT_SECRET') return 'testsecret';
      if (key === 'JWT_EXPIRATION_TIME') return '1h';
      if (key === 'JWT_REFRESH_SECRET') return 'testrefreshsecret';
      if (key === 'JWT_REFRESH_EXPIRATION_TIME') return '7d';
      return null;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: mockUserService },
        { provide: SessionService, useValue: mockSessionService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    userService = module.get<UserService>(UserService);
    sessionService = module.get<SessionService>(SessionService);
    jwtService = module.get<JwtService>(JwtService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    it('should login successfully with valid credentials', async () => {
      const email = 'test@example.com';
      const password = 'password123';
      const user = {
        id: '1',
        email: 'test@example.com',
        displayName: 'Test User',
        passwordHash: 'hashedpassword',
        isActive: true,
      };
      const session = {
        id: 'session1',
        userId: '1',
        sessionTokenHash: 'tokenhash',
        expiresAt: new Date(Date.now() + 3600000),
      };

      mockUserService.findByEmail.mockResolvedValue(user);
      mockSessionService.createSession.mockResolvedValue(session);
      mockJwtService.sign.mockReturnValue('jwt-token');
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.login(email, password);

      expect(result).toEqual({
        accessToken: 'jwt-token',
        refreshToken: 'jwt-token',
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
        },
        session: {
          id: session.id,
          expiresAt: session.expiresAt,
        },
      });
      expect(userService.findByEmail).toHaveBeenCalledWith(email);
      expect(sessionService.createSession).toHaveBeenCalledWith(user.id);
    });

    it('should throw error when user not found', async () => {
      const email = 'nonexistent@example.com';
      const password = 'password123';

      mockUserService.findByEmail.mockResolvedValue(null);

      await expect(service.login(email, password)).rejects.toThrow('Invalid credentials');
    });

    it('should throw error when password is invalid', async () => {
      const email = 'test@example.com';
      const password = 'wrongpassword';
      const user = {
        id: '1',
        email: 'test@example.com',
        displayName: 'Test User',
        passwordHash: 'hashedpassword',
        isActive: true,
      };

      mockUserService.findByEmail.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login(email, password)).rejects.toThrow('Invalid credentials');
    });

    it('should handle database errors during login', async () => {
      const email = 'test@example.com';
      const password = 'password123';

      mockUserService.findByEmail.mockRejectedValue(new Error('Database error'));

      await expect(service.login(email, password)).rejects.toThrow('Database error');
    });
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const email = 'newuser@example.com';
      const password = 'password123';
      const name = 'New User';
      const user = {
        id: '1',
        email: 'newuser@example.com',
        displayName: 'New User',
        passwordHash: 'hashedpassword',
        isActive: true,
      };
      const session = {
        id: 'session1',
        userId: '1',
        sessionTokenHash: 'tokenhash',
        expiresAt: new Date(Date.now() + 3600000),
      };

      mockUserService.findByEmail.mockResolvedValue(null);
      mockUserService.create.mockResolvedValue(user);
      mockSessionService.createSession.mockResolvedValue(session);
      mockJwtService.sign.mockReturnValue('jwt-token');
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedpassword');

      const result = await service.register(email, password, name);

      expect(result).toEqual({
        accessToken: 'jwt-token',
        refreshToken: 'jwt-token',
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
        },
        session: {
          id: session.id,
          expiresAt: session.expiresAt,
        },
      });
      expect(userService.findByEmail).toHaveBeenCalledWith(email);
      expect(userService.create).toHaveBeenCalledWith({
        email,
        displayName: name,
        passwordHash: 'hashedpassword',
        isActive: true,
      });
    });

    it('should throw error when user already exists', async () => {
      const email = 'existing@example.com';
      const password = 'password123';
      const name = 'Existing User';
      const existingUser = {
        id: '1',
        email: 'existing@example.com',
        displayName: 'Existing User',
      };

      mockUserService.findByEmail.mockResolvedValue(existingUser);

      await expect(service.register(email, password, name)).rejects.toThrow('User already exists');
    });

    it('should handle password hashing errors', async () => {
      const email = 'newuser@example.com';
      const password = 'password123';
      const name = 'New User';

      mockUserService.findByEmail.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockRejectedValue(new Error('Hashing failed'));

      await expect(service.register(email, password, name)).rejects.toThrow('Hashing failed');
    });
  });
});