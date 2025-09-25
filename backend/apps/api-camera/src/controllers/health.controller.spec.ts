import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from '../controllers/health.controller';
import { CameraService } from '../services/camera.service';

describe('HealthController', () => {
  let controller: HealthController;
  let cameraService: CameraService;

  const mockCameraService = {
    getSystemStatus: jest.fn(),
    getCameraStatus: jest.fn(),
    testCamera: jest.fn(),
    getCameraMetrics: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: CameraService,
          useValue: mockCameraService,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    cameraService = module.get<CameraService>(CameraService);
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
          cameraManager: 'healthy',
          rtspProcessor: 'healthy',
          streamManager: 'healthy',
        },
      };

      mockCameraService.getSystemStatus.mockResolvedValue(mockHealthStatus);

      const result = await controller.getHealth();

      expect(result).toEqual(mockHealthStatus);
      expect(mockCameraService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle health check failure', async () => {
      mockCameraService.getSystemStatus.mockRejectedValue(new Error('Health check failed'));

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
            name: 'camera-manager',
            status: 'healthy',
            uptime: 3600,
            lastChecked: new Date(),
            endpoints: ['/health', '/cameras', '/streams'],
          },
          {
            name: 'rtsp-processor',
            status: 'healthy',
            uptime: 3600,
            lastChecked: new Date(),
            endpoints: ['/health', '/process'],
          },
        ],
        total: 2,
        healthy: 2,
        unhealthy: 0,
      };

      mockCameraService.getSystemStatus.mockResolvedValue(mockServicesHealth);

      const result = await controller.getServicesHealth();

      expect(result).toEqual(mockServicesHealth);
      expect(mockCameraService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle services health check failure', async () => {
      mockCameraService.getSystemStatus.mockRejectedValue(new Error('Services health check failed'));

      const result = await controller.getServicesHealth();

      expect(result).toHaveProperty('services');
      expect(result).toHaveProperty('error');
      expect(result.services).toEqual([]);
      expect(result.error).toBe('Services health check failed');
    });
  });

  describe('getCameraHealth', () => {
    it('should return camera health status', async () => {
      const cameraId = 'camera123';
      const mockCameraHealth = {
        id: cameraId,
        status: 'healthy',
        uptime: 3600,
        lastChecked: new Date(),
        health: 'healthy',
        metrics: {
          responseTime: 150,
          errorRate: 0.01,
          throughput: 100,
          frameRate: 30,
          resolution: '1920x1080',
        },
      };

      mockCameraService.getCameraStatus.mockResolvedValue(mockCameraHealth);

      const result = await controller.getCameraHealth(cameraId);

      expect(result).toEqual(mockCameraHealth);
      expect(mockCameraService.getCameraStatus).toHaveBeenCalledWith(cameraId);
    });

    it('should handle camera health check failure', async () => {
      const cameraId = 'camera123';

      mockCameraService.getCameraStatus.mockRejectedValue(new Error('Camera health check failed'));

      const result = await controller.getCameraHealth(cameraId);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.id).toBe(cameraId);
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Camera health check failed');
    });
  });

  describe('testCamera', () => {
    it('should test camera connection', async () => {
      const cameraId = 'camera123';
      const mockTestResult = {
        success: true,
        message: 'Camera test successful',
        responseTime: 150,
        timestamp: new Date(),
        metrics: {
          frameRate: 30,
          resolution: '1920x1080',
          bitrate: 2000,
        },
      };

      mockCameraService.testCamera.mockResolvedValue(mockTestResult);

      const result = await controller.testCamera(cameraId);

      expect(result).toEqual(mockTestResult);
      expect(mockCameraService.testCamera).toHaveBeenCalledWith(cameraId);
    });

    it('should handle camera test failure', async () => {
      const cameraId = 'camera123';

      mockCameraService.testCamera.mockRejectedValue(new Error('Camera test failed'));

      const result = await controller.testCamera(cameraId);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Camera test failed');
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
        cameras: { total: 10, active: 8, inactive: 2 },
        streams: { total: 20, active: 15, inactive: 5 },
        rtspConnections: { total: 15, active: 12, failed: 3 },
      };

      mockCameraService.getSystemStatus.mockResolvedValue(mockSystemMetrics);

      const result = await controller.getSystemMetrics();

      expect(result).toEqual(mockSystemMetrics);
      expect(mockCameraService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle metrics retrieval failure', async () => {
      mockCameraService.getSystemStatus.mockRejectedValue(new Error('Metrics retrieval failed'));

      const result = await controller.getSystemMetrics();

      expect(result).toHaveProperty('error');
      expect(result.error).toBe('Metrics retrieval failed');
    });
  });

  describe('getCameraMetrics', () => {
    it('should return camera metrics', async () => {
      const cameraId = 'camera123';
      const mockCameraMetrics = {
        id: cameraId,
        metrics: {
          frameRate: 30,
          resolution: '1920x1080',
          bitrate: 2000,
          quality: 'high',
          latency: 150,
          packetLoss: 0.01,
          uptime: 3600,
          lastFrameTime: new Date(),
        },
        timestamp: new Date(),
      };

      mockCameraService.getCameraMetrics.mockResolvedValue(mockCameraMetrics);

      const result = await controller.getCameraMetrics(cameraId);

      expect(result).toEqual(mockCameraMetrics);
      expect(mockCameraService.getCameraMetrics).toHaveBeenCalledWith(cameraId);
    });

    it('should handle camera metrics retrieval failure', async () => {
      const cameraId = 'camera123';

      mockCameraService.getCameraMetrics.mockRejectedValue(new Error('Camera metrics retrieval failed'));

      const result = await controller.getCameraMetrics(cameraId);

      expect(result).toHaveProperty('error');
      expect(result.error).toBe('Camera metrics retrieval failed');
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

      mockCameraService.getSystemStatus.mockResolvedValue(mockHealthHistory);

      const result = await controller.getHealthHistory(timeRange);

      expect(result).toEqual(mockHealthHistory);
      expect(mockCameraService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle health history retrieval failure', async () => {
      const timeRange = {
        startTime: new Date(Date.now() - 86400000),
        endTime: new Date(),
      };

      mockCameraService.getSystemStatus.mockRejectedValue(new Error('Health history retrieval failed'));

      const result = await controller.getHealthHistory(timeRange);

      expect(result).toHaveProperty('error');
      expect(result.error).toBe('Health history retrieval failed');
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      mockCameraService.getSystemStatus.mockRejectedValue(new Error('Service error'));

      const result = await controller.getHealth();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Service error');
    });

    it('should handle validation errors gracefully', async () => {
      const cameraId = '';

      await expect(controller.getCameraHealth(cameraId)).rejects.toThrow();
    });

    it('should handle timeout errors gracefully', async () => {
      mockCameraService.getSystemStatus.mockRejectedValue(new Error('Request timeout'));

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

      mockCameraService.getSystemStatus.mockResolvedValue(mockHealthStatus);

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

      mockCameraService.getSystemStatus.mockResolvedValue(mockHealthStatus);

      const start = Date.now();
      
      for (let i = 0; i < 100; i++) {
        await controller.getHealth();
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
