import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SessionService } from '../services/session.service';
import { UserSession } from '@libs/entities/auth-service';
import { ReadWriteSplitService } from '@libs/saga';

describe('SessionService - Database Tests', () => {
  let service: SessionService;
  let sessionRepository: Repository<UserSession>;
  let readWriteSplit: ReadWriteSplitService;

  const mockSessionRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  };

  const mockReadWriteSplit = {
    runReadQuery: jest.fn(),
    runWriteTransaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionService,
        {
          provide: getRepositoryToken(UserSession),
          useValue: mockSessionRepository,
        },
        {
          provide: ReadWriteSplitService,
          useValue: mockReadWriteSplit,
        },
      ],
    }).compile();

    service = module.get<SessionService>(SessionService);
    sessionRepository = module.get<Repository<UserSession>>(getRepositoryToken(UserSession));
    readWriteSplit = module.get<ReadWriteSplitService>(ReadWriteSplitService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createSession', () => {
    it('should create a new session', async () => {
      const userId = 'user123';
      const deviceFingerprint = 'device123';
      const ipAddress = '192.168.1.1';
      const userAgent = 'Mozilla/5.0';
      const mockSession = { id: 'session123', userId, deviceFingerprint, ipAddress, userAgent };
      
      mockReadWriteSplit.runWriteTransaction.mockResolvedValue(mockSession);

      const result = await service.createSession(userId, deviceFingerprint, ipAddress, userAgent);
      expect(result).toEqual(mockSession);
      expect(readWriteSplit.runWriteTransaction).toHaveBeenCalled();
    });

    it('should create session with minimal data', async () => {
      const userId = 'user123';
      const mockSession = { id: 'session123', userId };
      
      mockReadWriteSplit.runWriteTransaction.mockResolvedValue(mockSession);

      const result = await service.createSession(userId);
      expect(result).toEqual(mockSession);
      expect(readWriteSplit.runWriteTransaction).toHaveBeenCalled();
    });
  });

  describe('validateSession', () => {
    it('should return session when valid', async () => {
      const sessionId = 'session123';
      const deviceFingerprint = 'device123';
      const mockSession = { id: sessionId, userId: 'user123', deviceFingerprint };
      
      mockReadWriteSplit.runReadQuery.mockResolvedValue(mockSession);

      const result = await service.validateSession(sessionId, deviceFingerprint);
      expect(result).toEqual(mockSession);
      expect(readWriteSplit.runReadQuery).toHaveBeenCalled();
    });

    it('should return null when session not found', async () => {
      const sessionId = 'invalid-session';
      
      mockReadWriteSplit.runReadQuery.mockResolvedValue(null);

      const result = await service.validateSession(sessionId);
      expect(result).toBeNull();
      expect(readWriteSplit.runReadQuery).toHaveBeenCalled();
    });
  });

  describe('invalidateSession', () => {
    it('should invalidate session successfully', async () => {
      const sessionId = 'session123';
      
      mockReadWriteSplit.runWriteTransaction.mockResolvedValue(undefined);

      await service.invalidateSession(sessionId);
      expect(readWriteSplit.runWriteTransaction).toHaveBeenCalled();
    });

    it('should handle invalidation failures', async () => {
      const sessionId = 'session123';
      
      mockReadWriteSplit.runWriteTransaction.mockRejectedValue(new Error('Session invalidation failed'));

      await service.invalidateSession(sessionId);
      
      // 에러가 발생해도 서비스가 처리함
      expect(readWriteSplit.runWriteTransaction).toHaveBeenCalled();
    });
  });

  describe('invalidateUserSessions', () => {
    it('should invalidate all user sessions', async () => {
      const userId = 'user123';
      
      mockReadWriteSplit.runWriteTransaction.mockResolvedValue(undefined);

      await service.invalidateUserSessions(userId);
      expect(readWriteSplit.runWriteTransaction).toHaveBeenCalled();
    });

    it('should invalidate user sessions excluding one', async () => {
      const userId = 'user123';
      const excludeSessionId = 'session123';
      
      mockReadWriteSplit.runWriteTransaction.mockResolvedValue(undefined);

      await service.invalidateUserSessions(userId, excludeSessionId);
      expect(readWriteSplit.runWriteTransaction).toHaveBeenCalled();
    });
  });

  describe('updateLastActivity', () => {
    it('should update last activity successfully', async () => {
      const sessionId = 'session123';
      
      mockReadWriteSplit.runWriteTransaction.mockResolvedValue(undefined);

      await service.updateLastActivity(sessionId);
      expect(readWriteSplit.runWriteTransaction).toHaveBeenCalled();
    });
  });

  describe('findUserSessions', () => {
    it('should return user sessions with default limit', async () => {
      const userId = 'user123';
      const mockSessions = [
        { id: 'session1', userId },
        { id: 'session2', userId },
      ];
      
      mockReadWriteSplit.runReadQuery.mockResolvedValue(mockSessions);

      const result = await service.findUserSessions(userId);
      expect(result).toEqual(mockSessions);
      expect(readWriteSplit.runReadQuery).toHaveBeenCalled();
    });

    it('should return user sessions with custom limit', async () => {
      const userId = 'user123';
      const limit = 10;
      const mockSessions = [{ id: 'session1', userId }];
      
      mockReadWriteSplit.runReadQuery.mockResolvedValue(mockSessions);

      const result = await service.findUserSessions(userId, limit);
      expect(result).toEqual(mockSessions);
      expect(readWriteSplit.runReadQuery).toHaveBeenCalled();
    });
  });

  describe('cleanupExpiredSessions', () => {
    it('should return number of cleaned sessions', async () => {
      const mockCount = 5;
      
      mockReadWriteSplit.runWriteTransaction.mockResolvedValue(mockCount);

      const result = await service.cleanupExpiredSessions();
      expect(result).toBe(mockCount);
      expect(readWriteSplit.runWriteTransaction).toHaveBeenCalled();
    });
  });

  describe('getSessionStats', () => {
    it('should return session statistics', async () => {
      const mockStats = {
        totalSessions: 100,
        activeSessions: 50,
        expiredSessions: 30,
        averageSessionDuration: 3600,
      };
      
      mockReadWriteSplit.runReadQuery.mockResolvedValue(mockStats);

      const result = await service.getSessionStats();
      expect(result).toEqual(mockStats);
      expect(readWriteSplit.runReadQuery).toHaveBeenCalled();
    });
  });
});