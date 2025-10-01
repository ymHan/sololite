import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { HealthService } from '../services/health.service';
import { BullMQService } from '../services/bullmq.service';

describe('HealthController', () => {
  let controller: HealthController;
  let healthService: HealthService;
  let bullMQService: BullMQService;

  const mockHealthService = {
    getHealth: jest.fn(),
    getServicesHealth: jest.fn(),
  };

  const mockBullMQService = {
    getQueueStatus: jest.fn(),
    getJobStatus: jest.fn(),
    getChannelStatus: jest.fn(),
    getReservationStatus: jest.fn(),
    testQueue: jest.fn(),
    testJob: jest.fn(),
    testChannel: jest.fn(),
    testReservation: jest.fn(),
    getSystemMetrics: jest.fn(),
    getHealthHistory: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: HealthService,
          useValue: mockHealthService,
        },
        {
          provide: BullMQService,
          useValue: mockBullMQService,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    healthService = module.get<HealthService>(HealthService);
    bullMQService = module.get<BullMQService>(BullMQService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getHealth', () => {
    it('전체 헬스 체크를 반환해야 함', async () => {
      const mockHealthStatus = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        service: 'bullmq-service',
        version: '1.0.0',
      };

      mockHealthService.getHealth.mockResolvedValue(mockHealthStatus);

      const result = await controller.getHealth();

      expect(result).toEqual(mockHealthStatus);
      expect(healthService.getHealth).toHaveBeenCalled();
    });
  });

  describe('getServicesHealth', () => {
    it('서비스별 헬스 체크를 반환해야 함', async () => {
      const mockServicesHealth = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        services: [
          { name: 'bullmq', status: 'healthy', uptime: '2 days' },
          { name: 'redis', status: 'healthy', uptime: '2 days' },
        ],
      };

      mockHealthService.getServicesHealth.mockResolvedValue(mockServicesHealth);

      const result = await controller.getServicesHealth();

      expect(result).toEqual(mockServicesHealth);
      expect(healthService.getServicesHealth).toHaveBeenCalled();
    });
  });

  describe('getQueueHealth', () => {
    it('큐 상태를 반환해야 함', async () => {
      const queueName = 'recording';
      const mockQueueStatus = {
        name: queueName,
        waiting: 5,
        active: 2,
        completed: 100,
        failed: 3,
      };

      mockBullMQService.getQueueStatus.mockResolvedValue(mockQueueStatus);

      const result = await controller.getQueueHealth(queueName);

      expect(result).toEqual(mockQueueStatus);
      expect(bullMQService.getQueueStatus).toHaveBeenCalledWith(queueName);
    });

    it('큐 상태 조회 실패 시 에러를 반환해야 함', async () => {
      const queueName = 'recording';

      mockBullMQService.getQueueStatus.mockRejectedValue(new Error('Queue not found'));

      const result = await controller.getQueueHealth(queueName);

      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Queue not found');
    });
  });

  describe('getJobHealth', () => {
    it('작업 상태를 반환해야 함', async () => {
      const jobId = 'job123';
      const mockJobStatus = {
        id: jobId,
        status: 'completed',
        progress: 100,
      };

      mockBullMQService.getJobStatus.mockResolvedValue(mockJobStatus);

      const result = await controller.getJobHealth(jobId);

      expect(result).toEqual(mockJobStatus);
      expect(bullMQService.getJobStatus).toHaveBeenCalledWith(jobId);
    });

    it('작업 상태 조회 실패 시 에러를 반환해야 함', async () => {
      const jobId = 'job123';

      mockBullMQService.getJobStatus.mockRejectedValue(new Error('Job not found'));

      const result = await controller.getJobHealth(jobId);

      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Job not found');
    });
  });

  describe('getChannelHealth', () => {
    it('채널 상태를 반환해야 함', async () => {
      const channelId = 'channel123';
      const mockChannelStatus = {
        id: channelId,
        isActive: true,
        recordingCount: 10,
      };

      mockBullMQService.getChannelStatus.mockResolvedValue(mockChannelStatus);

      const result = await controller.getChannelHealth(channelId);

      expect(result).toEqual(mockChannelStatus);
      expect(bullMQService.getChannelStatus).toHaveBeenCalledWith(channelId);
    });
  });

  describe('getReservationHealth', () => {
    it('예약 상태를 반환해야 함', async () => {
      const reservationId = 'res123';
      const mockReservationStatus = {
        id: reservationId,
        status: 'active',
        scheduledTime: new Date(),
      };

      mockBullMQService.getReservationStatus.mockResolvedValue(mockReservationStatus);

      const result = await controller.getReservationHealth(reservationId);

      expect(result).toEqual(mockReservationStatus);
      expect(bullMQService.getReservationStatus).toHaveBeenCalledWith(reservationId);
    });
  });

  describe('testQueue', () => {
    it('큐 테스트를 실행해야 함', async () => {
      const queueName = 'recording';
      const mockTestResult = {
        success: true,
        message: 'Queue test successful',
      };

      mockBullMQService.testQueue.mockResolvedValue(mockTestResult);

      const result = await controller.testQueue(queueName);

      expect(result).toEqual(mockTestResult);
      expect(bullMQService.testQueue).toHaveBeenCalledWith(queueName);
    });

    it('큐 테스트 실패 시 에러를 반환해야 함', async () => {
      const queueName = 'recording';

      mockBullMQService.testQueue.mockRejectedValue(new Error('Queue test failed'));

      const result = await controller.testQueue(queueName);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Queue test failed');
    });
  });

  describe('getSystemMetrics', () => {
    it('시스템 메트릭을 반환해야 함', async () => {
      const mockMetrics = {
        cpu: { usage: 45, cores: 4 },
        memory: { usage: 60, total: 8192 },
        queues: {
          total: 3,
          active: 2,
        },
      };

      mockBullMQService.getSystemMetrics.mockResolvedValue(mockMetrics);

      const result = await controller.getSystemMetrics();

      expect(result).toEqual(mockMetrics);
      expect(bullMQService.getSystemMetrics).toHaveBeenCalled();
    });

    it('메트릭 조회 실패 시 에러를 반환해야 함', async () => {
      mockBullMQService.getSystemMetrics.mockRejectedValue(new Error('Metrics error'));

      const result = await controller.getSystemMetrics();

      expect(result.error).toBe('Metrics error');
    });
  });

  describe('getHealthHistory', () => {
    it('헬스 히스토리를 반환해야 함', async () => {
      const startDate = '2025-01-01';
      const endDate = '2025-01-31';
      const mockHistory = [
        { timestamp: '2025-01-01T00:00:00Z', status: 'healthy' },
        { timestamp: '2025-01-02T00:00:00Z', status: 'healthy' },
      ];

      mockBullMQService.getHealthHistory.mockResolvedValue(mockHistory);

      const result = await controller.getHealthHistory(startDate, endDate);

      expect(result).toEqual(mockHistory);
      expect(bullMQService.getHealthHistory).toHaveBeenCalledWith(startDate, endDate);
    });

    it('히스토리 조회 실패 시 에러를 반환해야 함', async () => {
      mockBullMQService.getHealthHistory.mockRejectedValue(new Error('History error'));

      const result = await controller.getHealthHistory();

      expect(result.error).toBe('History error');
    });
  });
});
