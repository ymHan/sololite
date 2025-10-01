import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { HealthService } from '../services/health.service';

describe('HealthController', () => {
  let controller: HealthController;
  let healthService: HealthService;

  const mockHealthService = {
    getHealth: jest.fn(),
    getServicesHealth: jest.fn(),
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
    it('헬스 체크 응답을 반환해야 함', async () => {
      const mockHealth = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        service: 'wza-monitor-service',
        version: '1.0.0',
      };

      mockHealthService.getHealth.mockResolvedValue(mockHealth);

      const result = await controller.getHealth();

      expect(result).toEqual(mockHealth);
      expect(healthService.getHealth).toHaveBeenCalled();
    });
  });

  describe('getServicesHealth', () => {
    it('서비스별 헬스 상태를 반환해야 함', async () => {
      const mockServicesHealth = {
        status: 'healthy',
        services: [
          { name: 'wowza', status: 'healthy' },
          { name: 'database', status: 'healthy' },
        ],
      };

      mockHealthService.getServicesHealth.mockResolvedValue(mockServicesHealth);

      const result = await controller.getServicesHealth();

      expect(result).toEqual(mockServicesHealth);
      expect(healthService.getServicesHealth).toHaveBeenCalled();
    });
  });
});
