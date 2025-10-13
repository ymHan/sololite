import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { AuthService } from '../services/auth.service';
import { UserService } from '../services/user.service';
import { SessionService } from '../services/session.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { User } from '@libs/entities/auth-service';
import { SagaOrchestrator, ReadWriteSplitService } from '@libs/saga';
import { WinstonLoggerService } from '@libs/shared';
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

  const mockSagaOrchestrator = {
    runSaga: jest.fn(),
    executeSaga: jest.fn((saga, initialData) => {
      return Promise.resolve({
        success: true,
        sagaId: saga.sagaId,
        data: {
          user: { 
            id: 'user123', 
            email: 'test@example.com',
            displayName: 'Test User',
            roles: ['user'],
            status: 'active',
            createdAt: new Date(),
          },
          accessToken: 'mock-access-token',
          refreshToken: 'mock-refresh-token',
          session: {
            id: 'session123',
            userId: 'user123',
          },
        },
      });
    }),
  };

  const mockReadWriteSplitService = {
    runReadQuery: jest.fn((callback) => {
      const mockManager = {
        findOne: jest.fn(),
        find: jest.fn(),
        count: jest.fn(),
      };
      return callback(mockManager);
    }),
    runWriteTransaction: jest.fn((callback) => {
      const mockManager = {
        create: jest.fn((entity, data) => ({ ...data, id: 'generated-id' })),
        save: jest.fn((data) => Promise.resolve(data)),
        update: jest.fn(),
        softDelete: jest.fn(),
      };
      return callback(mockManager);
    }),
  };

  const mockWinstonLoggerService = {
    debug: jest.fn(),
    log: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    logBusinessEvent: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: mockUserService },
        { provide: SessionService, useValue: mockSessionService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: SagaOrchestrator, useValue: mockSagaOrchestrator },
        { provide: ReadWriteSplitService, useValue: mockReadWriteSplitService },
        { provide: WinstonLoggerService, useValue: mockWinstonLoggerService },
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

      const result = await service.login(email, password);

      expect(result).toHaveProperty('accessToken', 'mock-access-token');
      expect(result).toHaveProperty('refreshToken', 'mock-refresh-token');
      expect(result.user).toMatchObject({
        id: 'user123',
        email: 'test@example.com',
      });
    });

    it('should throw error when user not found', async () => {
      const email = 'nonexistent@example.com';
      const password = 'password123';

      mockSagaOrchestrator.executeSaga.mockRejectedValue(new UnauthorizedException('Invalid credentials'));

      await expect(service.login(email, password)).rejects.toThrow('Invalid credentials');
    });

    it('should throw error when password is invalid', async () => {
      const email = 'test@example.com';
      const password = 'wrongpassword';

      mockSagaOrchestrator.executeSaga.mockRejectedValue(new UnauthorizedException('Invalid credentials'));

      await expect(service.login(email, password)).rejects.toThrow('Invalid credentials');
    });

    it('should handle database errors during login', async () => {
      const email = 'test@example.com';
      const password = 'password123';

      mockSagaOrchestrator.executeSaga.mockRejectedValue(new Error('Database error'));

      await expect(service.login(email, password)).rejects.toThrow('Database error');
    });
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const email = 'newuser@example.com';
      const password = 'password123';
      const name = 'New User';

      mockUserService.findByEmail.mockResolvedValue(null);

      const result = await service.register(email, password, name);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('email', email);
      expect(userService.findByEmail).toHaveBeenCalledWith(email);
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

      await expect(service.register(email, password, name)).rejects.toThrow('Email already exists');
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