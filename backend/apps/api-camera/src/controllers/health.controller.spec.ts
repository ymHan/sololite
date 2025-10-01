import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { HealthService } from '../services/health.service';

describe('HealthController', () => {
  let controller: HealthController;
  let healthService: HealthService;

  const mockHealthService = {
    getHealth: jest.fn(),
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
          provide: HealthService,
          useValue: mockHealthService,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    healthService = module.get<HealthService>(HealthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getHealth', () => {
    it('헬스 체크 응답을 반환해야 함', () => {
      const mockHealth = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        service: 'camera-service',
      };

      mockHealthService.getHealth.mockReturnValue(mockHealth);

      const result = controller.getHealth();

      expect(result).toEqual(mockHealth);
      expect(healthService.getHealth).toHaveBeenCalled();
    });
  });

  describe('getSystemStatus', () => {
    it('시스템 상태를 반환해야 함', () => {
      const mockSystemStatus = {
        status: 'healthy',
        uptime: 3600,
        memory: { used: 512, total: 2048 },
        cpu: { usage: 45 },
      };

      mockHealthService.getSystemStatus.mockReturnValue(mockSystemStatus);

      const result = controller.getSystemStatus();

      expect(result).toEqual(mockSystemStatus);
      expect(healthService.getSystemStatus).toHaveBeenCalled();
    });
  });

  describe('getCameraStatus', () => {
    it('카메라 상태를 반환해야 함', () => {
      const mockCameraStatus = {
        totalCameras: 10,
        activeCameras: 8,
        inactiveCameras: 2,
        errorCameras: 0,
      };

      mockHealthService.getCameraStatus.mockReturnValue(mockCameraStatus);

      const result = controller.getCameraStatus();

      expect(result).toEqual(mockCameraStatus);
      expect(healthService.getCameraStatus).toHaveBeenCalled();
    });
  });

  describe('testCamera', () => {
    it('카메라 테스트 결과를 반환해야 함', () => {
      const mockTestResult = {
        message: 'Camera test successful',
        timestamp: new Date().toISOString(),
      };

      mockHealthService.testCamera.mockReturnValue(mockTestResult);

      const result = controller.testCamera();

      expect(result).toEqual(mockTestResult);
      expect(healthService.testCamera).toHaveBeenCalled();
    });
  });

  describe('getCameraMetrics', () => {
    it('카메라 메트릭을 반환해야 함', () => {
      const mockMetrics = {
        totalRequests: 1000,
        averageResponseTime: 150,
        errorRate: 0.02,
      };

      mockHealthService.getCameraMetrics.mockReturnValue(mockMetrics);

      const result = controller.getCameraMetrics();

      expect(result).toEqual(mockMetrics);
      expect(healthService.getCameraMetrics).toHaveBeenCalled();
    });
  });
});
