import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from '../controllers/health.controller';
import { AuthService } from '../services/auth.service';

describe('HealthController', () => {
  let controller: HealthController;
  let authService: AuthService;

  const mockAuthService = {
    getSystemStatus: jest.fn(),
    getUserStatus: jest.fn(),
    getSessionStatus: jest.fn(),
    testUser: jest.fn(),
    testSession: jest.fn(),
    getSystemMetrics: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    authService = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getHealth', () => {
    it('should return health status', async () => {
      const mockHealthStatus = {
        status: 'healthy',
        uptime: 3600,
        version: '1.0.0',
        timestamp: new Date(),
        services: {
          authManager: 'healthy',
          sessionManager: 'healthy',
          jwtManager: 'healthy',
        },
      };

      mockAuthService.getSystemStatus.mockResolvedValue(mockHealthStatus);

      const result = await controller.getHealth();

      expect(result).toEqual(mockHealthStatus);
      expect(mockAuthService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle health check failure', async () => {
      mockAuthService.getSystemStatus.mockRejectedValue(new Error('Health check failed'));

      const result = await controller.getHealth();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Health check failed');
    });
  });

  describe('getServicesHealth', () => {
    it('should return services health status', async () => {
      const mockServicesHealth = {
        services: [
          {
            name: 'auth-manager',
            status: 'healthy',
            uptime: 3600,
            lastChecked: new Date(),
            endpoints: ['/health', '/login', '/register'],
          },
          {
            name: 'session-manager',
            status: 'healthy',
            uptime: 3600,
            lastChecked: new Date(),
            endpoints: ['/health', '/sessions'],
          },
        ],
        total: 2,
        healthy: 2,
        unhealthy: 0,
      };

      mockAuthService.getSystemStatus.mockResolvedValue(mockServicesHealth);

      const result = await controller.getServicesHealth();

      expect(result).toEqual(mockServicesHealth);
      expect(mockAuthService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle services health check failure', async () => {
      mockAuthService.getSystemStatus.mockRejectedValue(new Error('Services health check failed'));

      const result = await controller.getServicesHealth();

      expect(result).toHaveProperty('services');
      expect(result).toHaveProperty('error');
      expect(result.services).toEqual([]);
      expect(result.error).toBe('Services health check failed');
    });
  });

  describe('getUserHealth', () => {
    it('should return user health status', async () => {
      const userId = 'user123';
      const mockUserHealth = {
        id: userId,
        status: 'healthy',
        uptime: 3600,
        lastChecked: new Date(),
        health: 'healthy',
        metrics: {
          responseTime: 150,
          errorRate: 0.01,
          throughput: 100,
          sessionCount: 2,
          lastLogin: new Date(),
        },
      };

      mockAuthService.getUserStatus.mockResolvedValue(mockUserHealth);

      const result = await controller.getUserHealth(userId);

      expect(result).toEqual(mockUserHealth);
      expect(mockAuthService.getUserStatus).toHaveBeenCalledWith(userId);
    });

    it('should handle user health check failure', async () => {
      const userId = 'user123';

      mockAuthService.getUserStatus.mockRejectedValue(new Error('User health check failed'));

      const result = await controller.getUserHealth(userId);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.id).toBe(userId);
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('User health check failed');
    });
  });

  describe('getSessionHealth', () => {
    it('should return session health status', async () => {
      const sessionId = 'session123';
      const mockSessionHealth = {
        id: sessionId,
        status: 'healthy',
        uptime: 3600,
        lastChecked: new Date(),
        health: 'healthy',
        metrics: {
          responseTime: 150,
          errorRate: 0.01,
          throughput: 100,
          expiresAt: new Date(),
          lastActivity: new Date(),
        },
      };

      mockAuthService.getSessionStatus.mockResolvedValue(mockSessionHealth);

      const result = await controller.getSessionHealth(sessionId);

      expect(result).toEqual(mockSessionHealth);
      expect(mockAuthService.getSessionStatus).toHaveBeenCalledWith(sessionId);
    });

    it('should handle session health check failure', async () => {
      const sessionId = 'session123';

      mockAuthService.getSessionStatus.mockRejectedValue(new Error('Session health check failed'));

      const result = await controller.getSessionHealth(sessionId);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.id).toBe(sessionId);
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Session health check failed');
    });
  });

  describe('testUser', () => {
    it('should test user authentication', async () => {
      const userId = 'user123';
      const mockTestResult = {
        success: true,
        message: 'User test successful',
        responseTime: 150,
        timestamp: new Date(),
        metrics: {
          authentication: true,
          authorization: true,
          responseTime: 150,
        },
      };

      mockAuthService.testUser.mockResolvedValue(mockTestResult);

      const result = await controller.testUser(userId);

      expect(result).toEqual(mockTestResult);
      expect(mockAuthService.testUser).toHaveBeenCalledWith(userId);
    });

    it('should handle user test failure', async () => {
      const userId = 'user123';

      mockAuthService.testUser.mockRejectedValue(new Error('User test failed'));

      const result = await controller.testUser(userId);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('User test failed');
    });
  });

  describe('testSession', () => {
    it('should test session validation', async () => {
      const sessionId = 'session123';
      const mockTestResult = {
        success: true,
        message: 'Session test successful',
        responseTime: 120,
        timestamp: new Date(),
        metrics: {
          sessionValidation: true,
          tokenValidation: true,
          responseTime: 120,
        },
      };

      mockAuthService.testSession.mockResolvedValue(mockTestResult);

      const result = await controller.testSession(sessionId);

      expect(result).toEqual(mockTestResult);
      expect(mockAuthService.testSession).toHaveBeenCalledWith(sessionId);
    });

    it('should handle session test failure', async () => {
      const sessionId = 'session123';

      mockAuthService.testSession.mockRejectedValue(new Error('Session test failed'));

      const result = await controller.testSession(sessionId);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Session test failed');
    });
  });

  describe('getSystemMetrics', () => {
    it('should return system metrics', async () => {
      const mockSystemMetrics = {
        cpu: { usage: 45, cores: 4, load: [1.2, 1.5, 1.8] },
        memory: { usage: 60, total: 8192, free: 3276 },
        disk: { usage: 30, total: 1000, free: 700 },
        network: { rx: 1024, tx: 2048 },
        uptime: 3600,
        requests: { total: 1000, successful: 950, failed: 50 },
        users: { total: 100, active: 80, inactive: 20 },
        sessions: { total: 200, active: 150, expired: 50 },
        logins: { total: 1000, today: 100, thisMonth: 3000 },
      };

      mockAuthService.getSystemMetrics.mockResolvedValue(mockSystemMetrics);

      const result = await controller.getSystemMetrics();

      expect(result).toEqual(mockSystemMetrics);
      expect(mockAuthService.getSystemMetrics).toHaveBeenCalled();
    });

    it('should handle metrics retrieval failure', async () => {
      mockAuthService.getSystemMetrics.mockRejectedValue(new Error('Metrics retrieval failed'));

      const result = await controller.getSystemMetrics();

      expect(result).toHaveProperty('error');
      expect(result.error).toBe('Metrics retrieval failed');
    });
  });

  describe('getHealthHistory', () => {
    it('should return health history', async () => {
      const timeRange = {
        startTime: new Date(Date.now() - 86400000), // 1 day ago
        endTime: new Date(),
      };

      const mockHealthHistory = [
        { timestamp: new Date(), status: 'healthy', responseTime: 150 },
        { timestamp: new Date(), status: 'healthy', responseTime: 160 },
        { timestamp: new Date(), status: 'unhealthy', responseTime: 0 },
      ];

      mockAuthService.getSystemStatus.mockResolvedValue(mockHealthHistory);

      const result = await controller.getHealthHistory(timeRange);

      expect(result).toEqual(mockHealthHistory);
      expect(mockAuthService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle health history retrieval failure', async () => {
      const timeRange = {
        startTime: new Date(Date.now() - 86400000),
        endTime: new Date(),
      };

      mockAuthService.getSystemStatus.mockRejectedValue(new Error('Health history retrieval failed'));

      const result = await controller.getHealthHistory(timeRange);

      expect(result).toHaveProperty('error');
      expect(result.error).toBe('Health history retrieval failed');
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      mockAuthService.getSystemStatus.mockRejectedValue(new Error('Service error'));

      const result = await controller.getHealth();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Service error');
    });

    it('should handle validation errors gracefully', async () => {
      const userId = '';

      await expect(controller.getUserHealth(userId)).rejects.toThrow();
    });

    it('should handle timeout errors gracefully', async () => {
      mockAuthService.getSystemStatus.mockRejectedValue(new Error('Request timeout'));

      const result = await controller.getHealth();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Request timeout');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent health checks', async () => {
      const mockHealthStatus = {
        status: 'healthy',
        uptime: 3600,
        version: '1.0.0',
        timestamp: new Date(),
      };

      mockAuthService.getSystemStatus.mockResolvedValue(mockHealthStatus);

      const operations = [
        controller.getHealth(),
        controller.getServicesHealth(),
        controller.getSystemMetrics(),
      ];

      const results = await Promise.all(operations);

      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toBeDefined();
      });
    });

    it('should handle high volume health checks', async () => {
      const mockHealthStatus = {
        status: 'healthy',
        uptime: 3600,
        version: '1.0.0',
        timestamp: new Date(),
      };

      mockAuthService.getSystemStatus.mockResolvedValue(mockHealthStatus);

      const start = Date.now();
      
      for (let i = 0; i < 100; i++) {
        await controller.getHealth();
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
