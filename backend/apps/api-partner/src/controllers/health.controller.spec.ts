import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { HealthService } from '../services/health.service';

describe('HealthController', () => {
  let controller: HealthController;
  let healthService: HealthService;

  const mockHealthService = {
    getHealth: jest.fn(),
    getSystemStatus: jest.fn(),
    getPartnerStatus: jest.fn(),
    getPartnerMetrics: jest.fn(),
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
    it('should return health status', async () => {
      const mockHealth = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        service: 'partner-service',
      };

      mockHealthService.getHealth.mockReturnValue(mockHealth);

      const result = await controller.getHealth();

      expect(result).toEqual(mockHealth);
      expect(mockHealthService.getHealth).toHaveBeenCalled();
    });

    it('should handle health check errors', async () => {
      mockHealthService.getHealth.mockImplementation(() => {
        throw new Error('Health check failed');
      });

      expect(() => controller.getHealth()).toThrow('Health check failed');
    });
  });

  describe('getSystemStatus', () => {
    it('should return system status', async () => {
      const mockSystemStatus = {
        status: 'healthy',
        uptime: 3600,
        version: '1.0.0',
        timestamp: new Date().toISOString(),
      };

      mockHealthService.getSystemStatus.mockReturnValue(mockSystemStatus);

      const result = await controller.getSystemStatus();

      expect(result).toEqual(mockSystemStatus);
      expect(mockHealthService.getSystemStatus).toHaveBeenCalled();
    });
  });

  describe('getPartnerStatus', () => {
    it('should return partner status', async () => {
      const mockPartnerStatus = {
        status: 'healthy',
        totalPartners: 10,
        activePartners: 8,
        timestamp: new Date().toISOString(),
      };

      mockHealthService.getPartnerStatus.mockReturnValue(mockPartnerStatus);

      const result = await controller.getPartnerStatus();

      expect(result).toEqual(mockPartnerStatus);
      expect(mockHealthService.getPartnerStatus).toHaveBeenCalled();
    });
  });

  describe('getPartnerMetrics', () => {
    it('should return partner metrics', async () => {
      const mockMetrics = {
        totalRequests: 1000,
        averageResponseTime: 150,
        errorRate: 0.02,
      };

      mockHealthService.getPartnerMetrics.mockReturnValue(mockMetrics);

      const result = await controller.getPartnerMetrics();

      expect(result).toEqual(mockMetrics);
      expect(mockHealthService.getPartnerMetrics).toHaveBeenCalled();
    });
  });
});