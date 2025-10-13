import { Test, TestingModule } from '@nestjs/testing';
import { SessionService } from '../services/session.service';

describe('SessionService', () => {
  let service: SessionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SessionService],
    }).compile();

    service = module.get<SessionService>(SessionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createSession', () => {
    it('should create a new session', async () => {
      const userId = 'user123';
      const sessionData = {
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0',
        deviceType: 'desktop',
      };

      const mockSession = {
        id: 'session123',
        userId,
        ...sessionData,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
      };

      jest.spyOn(service as any, 'createSessionData').mockResolvedValue(mockSession);

      const result = await service.createSession(userId, sessionData);

      expect(result).toEqual(mockSession);
    });

    it('should handle session creation failure', async () => {
      const userId = '';
      const sessionData = {
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0',
        deviceType: 'desktop',
      };

      jest.spyOn(service as any, 'createSessionData').mockRejectedValue(new Error('Invalid user ID'));

      await expect(service.createSession(userId, sessionData)).rejects.toThrow('Invalid user ID');
    });

    it('should handle invalid session data', async () => {
      const userId = 'user123';
      const sessionData = {
        ipAddress: 'invalid-ip',
        userAgent: 'Mozilla/5.0',
        deviceType: 'desktop',
      };

      jest.spyOn(service as any, 'createSessionData').mockRejectedValue(new Error('Invalid IP address'));

      await expect(service.createSession(userId, sessionData)).rejects.toThrow('Invalid IP address');
    });
  });

  describe('getSession', () => {
    it('should return session by id', async () => {
      const sessionId = 'session123';
      const mockSession = {
        id: sessionId,
        userId: 'user123',
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0',
        deviceType: 'desktop',
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 3600000),
      };

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue(mockSession);

      const result = await service.getSession(sessionId);

      expect(result).toEqual(mockSession);
    });

    it('should return null for non-existent session', async () => {
      const sessionId = 'non-existent';

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue(null);

      const result = await service.getSession(sessionId);

      expect(result).toBeNull();
    });

    it('should handle invalid session id', async () => {
      const sessionId = '';

      await expect(service.getSession(sessionId)).rejects.toThrow();
    });
  });

  describe('updateSession', () => {
    it('should update session', async () => {
      const sessionId = 'session123';
      const updateData = {
        lastActivity: new Date(),
        ipAddress: '192.168.1.101',
      };

      const mockUpdatedSession = {
        id: sessionId,
        ...updateData,
        userId: 'user123',
        updatedAt: new Date(),
      };

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue({ id: sessionId });
      jest.spyOn(service as any, 'updateSessionData').mockResolvedValue(mockUpdatedSession);

      const result = await service.updateSession(sessionId, updateData);

      expect(result).toEqual(mockUpdatedSession);
    });

    it('should throw error for non-existent session', async () => {
      const sessionId = 'non-existent';
      const updateData = { lastActivity: new Date() };

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue(null);

      await expect(service.updateSession(sessionId, updateData)).rejects.toThrow('Session not found');
    });

    it('should handle update failure', async () => {
      const sessionId = 'session123';
      const updateData = { lastActivity: new Date() };

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue({ id: sessionId });
      jest.spyOn(service as any, 'updateSessionData').mockRejectedValue(new Error('Update failed'));

      await expect(service.updateSession(sessionId, updateData)).rejects.toThrow('Update failed');
    });
  });

  describe('deleteSession', () => {
    it('should delete session', async () => {
      const sessionId = 'session123';

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue({ id: sessionId });
      jest.spyOn(service as any, 'deleteSessionData').mockResolvedValue({});

      const result = await service.deleteSession(sessionId);

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('Session deleted successfully');
    });

    it('should throw error for non-existent session', async () => {
      const sessionId = 'non-existent';

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue(null);

      await expect(service.deleteSession(sessionId)).rejects.toThrow('Session not found');
    });

    it('should handle delete failure', async () => {
      const sessionId = 'session123';

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue({ id: sessionId });
      jest.spyOn(service as any, 'deleteSessionData').mockRejectedValue(new Error('Delete failed'));

      await expect(service.deleteSession(sessionId)).rejects.toThrow('Delete failed');
    });
  });

  describe('listUserSessions', () => {
    it('should return user sessions', async () => {
      const userId = 'user123';
      const mockSessions = [
        { id: 'session1', userId, deviceType: 'desktop', createdAt: new Date() },
        { id: 'session2', userId, deviceType: 'mobile', createdAt: new Date() },
      ];

      jest.spyOn(service as any, 'findSessionsByUserId').mockResolvedValue(mockSessions);

      const result = await service.listUserSessions(userId);

      expect(result).toEqual(mockSessions);
      expect(result.length).toBe(2);
    });

    it('should return empty array for user with no sessions', async () => {
      const userId = 'user123';

      jest.spyOn(service as any, 'findSessionsByUserId').mockResolvedValue([]);

      const result = await service.listUserSessions(userId);

      expect(result).toEqual([]);
    });

    it('should handle invalid user id', async () => {
      const userId = '';

      await expect(service.listUserSessions(userId)).rejects.toThrow();
    });
  });

  describe('validateSession', () => {
    it('should validate active session', async () => {
      const sessionId = 'session123';
      const mockSession = {
        id: sessionId,
        userId: 'user123',
        expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
        isActive: true,
      };

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue(mockSession);

      const result = await service.validateSession(sessionId);

      expect(result).toBe(true);
    });

    it('should reject expired session', async () => {
      const sessionId = 'session123';
      const mockSession = {
        id: sessionId,
        userId: 'user123',
        expiresAt: new Date(Date.now() - 3600000), // 1 hour ago
        isActive: false,
      };

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue(mockSession);

      const result = await service.validateSession(sessionId);

      expect(result).toBe(false);
    });

    it('should reject non-existent session', async () => {
      const sessionId = 'non-existent';

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue(null);

      const result = await service.validateSession(sessionId);

      expect(result).toBe(false);
    });

    it('should reject inactive session', async () => {
      const sessionId = 'session123';
      const mockSession = {
        id: sessionId,
        userId: 'user123',
        expiresAt: new Date(Date.now() + 3600000),
        isActive: false,
      };

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue(mockSession);

      const result = await service.validateSession(sessionId);

      expect(result).toBe(false);
    });
  });

  describe('refreshSession', () => {
    it('should refresh session expiration', async () => {
      const sessionId = 'session123';
      const mockSession = {
        id: sessionId,
        userId: 'user123',
        expiresAt: new Date(Date.now() + 3600000),
      };

      const mockRefreshedSession = {
        ...mockSession,
        expiresAt: new Date(Date.now() + 7200000), // 2 hours from now
        updatedAt: new Date(),
      };

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue(mockSession);
      jest.spyOn(service as any, 'updateSessionData').mockResolvedValue(mockRefreshedSession);

      const result = await service.refreshSession(sessionId);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('expiresAt');
      expect(result.expiresAt.getTime()).toBeGreaterThan(mockSession.expiresAt.getTime());
    });

    it('should throw error for non-existent session', async () => {
      const sessionId = 'non-existent';

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue(null);

      await expect(service.refreshSession(sessionId)).rejects.toThrow('Session not found');
    });

    it('should handle refresh failure', async () => {
      const sessionId = 'session123';
      const mockSession = { id: sessionId, userId: 'user123', expiresAt: new Date() };

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue(mockSession);
      jest.spyOn(service as any, 'updateSessionData').mockRejectedValue(new Error('Refresh failed'));

      await expect(service.refreshSession(sessionId)).rejects.toThrow('Refresh failed');
    });
  });

  describe('cleanupExpiredSessions', () => {
    it('should clean up expired sessions', async () => {
      const mockExpiredSessions = [
        { id: 'session1', expiresAt: new Date(Date.now() - 3600000) },
        { id: 'session2', expiresAt: new Date(Date.now() - 7200000) },
      ];

      jest.spyOn(service as any, 'findExpiredSessions').mockResolvedValue(mockExpiredSessions);
      jest.spyOn(service as any, 'deleteSessionData').mockResolvedValue({});

      const result = await service.cleanupExpiredSessions();

      expect(result).toEqual({ deletedCount: 2, message: 'Expired sessions cleaned up' });
    });

    it('should handle no expired sessions', async () => {
      jest.spyOn(service as any, 'findExpiredSessions').mockResolvedValue([]);

      const result = await service.cleanupExpiredSessions();

      expect(result).toEqual({ deletedCount: 0, message: 'No expired sessions found' });
    });

    it('should handle cleanup failure', async () => {
      jest.spyOn(service as any, 'findExpiredSessions').mockRejectedValue(new Error('Cleanup failed'));

      await expect(service.cleanupExpiredSessions()).rejects.toThrow('Cleanup failed');
    });
  });

  describe('getSessionStatistics', () => {
    it('should return session statistics', async () => {
      const mockStats = {
        totalSessions: 1000,
        activeSessions: 850,
        expiredSessions: 150,
        averageSessionDuration: 3600,
        peakConcurrentSessions: 120,
        sessionsByDeviceType: [
          { deviceType: 'desktop', count: 600 },
          { deviceType: 'mobile', count: 300 },
          { deviceType: 'tablet', count: 100 },
        ],
      };

      jest.spyOn(service as any, 'calculateSessionStats').mockResolvedValue(mockStats);

      const result = await service.getSessionStatistics();

      expect(result).toEqual(mockStats);
    });

    it('should handle statistics calculation failure', async () => {
      jest.spyOn(service as any, 'calculateSessionStats').mockRejectedValue(new Error('Stats calculation failed'));

      await expect(service.getSessionStatistics()).rejects.toThrow('Stats calculation failed');
    });
  });

  describe('Error Handling', () => {
    it('should handle database connection errors gracefully', async () => {
      const sessionId = 'session123';

      jest.spyOn(service as any, 'findSessionById').mockRejectedValue(new Error('Database connection failed'));

      await expect(service.getSession(sessionId)).rejects.toThrow('Database connection failed');
    });

    it('should handle session service errors gracefully', async () => {
      const userId = 'user123';
      const sessionData = {
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0',
        deviceType: 'desktop',
      };

      jest.spyOn(service as any, 'createSessionData').mockRejectedValue(new Error('Session service error'));

      await expect(service.createSession(userId, sessionData)).rejects.toThrow('Session service error');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent session operations', async () => {
      const sessionId = 'session123';
      const mockSession = { id: sessionId, userId: 'user123', expiresAt: new Date() };

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue(mockSession);
      jest.spyOn(service as any, 'updateSessionData').mockResolvedValue(mockSession);

      const operations = [
        service.getSession(sessionId),
        service.validateSession(sessionId),
        service.updateSession(sessionId, { lastActivity: new Date() }),
      ];

      const results = await Promise.all(operations);

      expect(results).toHaveLength(3);
      expect(results[0]).toEqual(mockSession);
      expect(results[1]).toBe(true);
      expect(results[2]).toEqual(mockSession);
    });

    it('should handle high volume session operations', async () => {
      const sessionId = 'session123';
      const mockSession = { id: sessionId, userId: 'user123', expiresAt: new Date() };

      jest.spyOn(service as any, 'findSessionById').mockResolvedValue(mockSession);

      const start = Date.now();
      
      for (let i = 0; i < 1000; i++) {
        await service.getSession(sessionId);
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
