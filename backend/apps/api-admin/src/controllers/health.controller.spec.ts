import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from '../controllers/health.controller';
import { AdminService } from '../services/admin.service';

describe('HealthController', () => {
  let controller: HealthController;
  let adminService: AdminService;

  const mockAdminService = {
    getSystemStatus: jest.fn(),
    getUserStatus: jest.fn(),
    getRoleStatus: jest.fn(),
    testUser: jest.fn(),
    testRole: jest.fn(),
    getSystemMetrics: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: AdminService,
          useValue: mockAdminService,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    adminService = module.get<AdminService>(AdminService);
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
          userManager: 'healthy',
          roleManager: 'healthy',
          permissionManager: 'healthy',
        },
      };

      mockAdminService.getSystemStatus.mockResolvedValue(mockHealthStatus);

      const result = await controller.getHealth();

      expect(result).toEqual(mockHealthStatus);
      expect(mockAdminService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle health check failure', async () => {
      mockAdminService.getSystemStatus.mockRejectedValue(new Error('Health check failed'));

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
            name: 'user-manager',
            status: 'healthy',
            uptime: 3600,
            lastChecked: new Date(),
            endpoints: ['/health', '/users', '/roles'],
          },
          {
            name: 'permission-manager',
            status: 'healthy',
            uptime: 3600,
            lastChecked: new Date(),
            endpoints: ['/health', '/permissions'],
          },
        ],
        total: 2,
        healthy: 2,
        unhealthy: 0,
      };

      mockAdminService.getSystemStatus.mockResolvedValue(mockServicesHealth);

      const result = await controller.getServicesHealth();

      expect(result).toEqual(mockServicesHealth);
      expect(mockAdminService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle services health check failure', async () => {
      mockAdminService.getSystemStatus.mockRejectedValue(new Error('Services health check failed'));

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
          roleCount: 2,
          permissionCount: 10,
        },
      };

      mockAdminService.getUserStatus.mockResolvedValue(mockUserHealth);

      const result = await controller.getUserHealth(userId);

      expect(result).toEqual(mockUserHealth);
      expect(mockAdminService.getUserStatus).toHaveBeenCalledWith(userId);
    });

    it('should handle user health check failure', async () => {
      const userId = 'user123';

      mockAdminService.getUserStatus.mockRejectedValue(new Error('User health check failed'));

      const result = await controller.getUserHealth(userId);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.id).toBe(userId);
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('User health check failed');
    });
  });

  describe('getRoleHealth', () => {
    it('should return role health status', async () => {
      const roleId = 'role123';
      const mockRoleHealth = {
        id: roleId,
        status: 'healthy',
        uptime: 3600,
        lastChecked: new Date(),
        health: 'healthy',
        metrics: {
          responseTime: 150,
          errorRate: 0.01,
          throughput: 100,
          userCount: 5,
          permissionCount: 8,
        },
      };

      mockAdminService.getRoleStatus.mockResolvedValue(mockRoleHealth);

      const result = await controller.getRoleHealth(roleId);

      expect(result).toEqual(mockRoleHealth);
      expect(mockAdminService.getRoleStatus).toHaveBeenCalledWith(roleId);
    });

    it('should handle role health check failure', async () => {
      const roleId = 'role123';

      mockAdminService.getRoleStatus.mockRejectedValue(new Error('Role health check failed'));

      const result = await controller.getRoleHealth(roleId);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.id).toBe(roleId);
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Role health check failed');
    });
  });

  describe('testUser', () => {
    it('should test user connection', async () => {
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

      mockAdminService.testUser.mockResolvedValue(mockTestResult);

      const result = await controller.testUser(userId);

      expect(result).toEqual(mockTestResult);
      expect(mockAdminService.testUser).toHaveBeenCalledWith(userId);
    });

    it('should handle user test failure', async () => {
      const userId = 'user123';

      mockAdminService.testUser.mockRejectedValue(new Error('User test failed'));

      const result = await controller.testUser(userId);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('User test failed');
    });
  });

  describe('testRole', () => {
    it('should test role connection', async () => {
      const roleId = 'role123';
      const mockTestResult = {
        success: true,
        message: 'Role test successful',
        responseTime: 120,
        timestamp: new Date(),
        metrics: {
          permissionCheck: true,
          userAssignment: true,
          responseTime: 120,
        },
      };

      mockAdminService.testRole.mockResolvedValue(mockTestResult);

      const result = await controller.testRole(roleId);

      expect(result).toEqual(mockTestResult);
      expect(mockAdminService.testRole).toHaveBeenCalledWith(roleId);
    });

    it('should handle role test failure', async () => {
      const roleId = 'role123';

      mockAdminService.testRole.mockRejectedValue(new Error('Role test failed'));

      const result = await controller.testRole(roleId);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Role test failed');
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
        roles: { total: 10, active: 8, inactive: 2 },
        permissions: { total: 50, assigned: 40, unassigned: 10 },
      };

      mockAdminService.getSystemMetrics.mockResolvedValue(mockSystemMetrics);

      const result = await controller.getSystemMetrics();

      expect(result).toEqual(mockSystemMetrics);
      expect(mockAdminService.getSystemMetrics).toHaveBeenCalled();
    });

    it('should handle metrics retrieval failure', async () => {
      mockAdminService.getSystemMetrics.mockRejectedValue(new Error('Metrics retrieval failed'));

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

      mockAdminService.getSystemStatus.mockResolvedValue(mockHealthHistory);

      const result = await controller.getHealthHistory(timeRange);

      expect(result).toEqual(mockHealthHistory);
      expect(mockAdminService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle health history retrieval failure', async () => {
      const timeRange = {
        startTime: new Date(Date.now() - 86400000),
        endTime: new Date(),
      };

      mockAdminService.getSystemStatus.mockRejectedValue(new Error('Health history retrieval failed'));

      const result = await controller.getHealthHistory(timeRange);

      expect(result).toHaveProperty('error');
      expect(result.error).toBe('Health history retrieval failed');
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      mockAdminService.getSystemStatus.mockRejectedValue(new Error('Service error'));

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
      mockAdminService.getSystemStatus.mockRejectedValue(new Error('Request timeout'));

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

      mockAdminService.getSystemStatus.mockResolvedValue(mockHealthStatus);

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

      mockAdminService.getSystemStatus.mockResolvedValue(mockHealthStatus);

      const start = Date.now();
      
      for (let i = 0; i < 100; i++) {
        await controller.getHealth();
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
