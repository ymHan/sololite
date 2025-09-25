import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from '../controllers/health.controller';
import { BullMQService } from '../services/bullmq.service';

describe('HealthController', () => {
  let controller: HealthController;
  let bullMQService: BullMQService;

  const mockBullMQService = {
    getSystemStatus: jest.fn(),
    getQueueStatus: jest.fn(),
    getJobStatus: jest.fn(),
    getChannelStatus: jest.fn(),
    getReservationStatus: jest.fn(),
    testQueue: jest.fn(),
    testJob: jest.fn(),
    testChannel: jest.fn(),
    testReservation: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: BullMQService,
          useValue: mockBullMQService,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    bullMQService = module.get<BullMQService>(BullMQService);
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
          bullMQ: 'healthy',
          redis: 'healthy',
          queueManager: 'healthy',
        },
      };

      mockBullMQService.getSystemStatus.mockResolvedValue(mockHealthStatus);

      const result = await controller.getHealth();

      expect(result).toEqual(mockHealthStatus);
      expect(mockBullMQService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle health check failure', async () => {
      mockBullMQService.getSystemStatus.mockRejectedValue(new Error('Health check failed'));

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
            name: 'bullmq',
            status: 'healthy',
            uptime: 3600,
            lastChecked: new Date(),
            endpoints: ['/health', '/queues', '/jobs'],
          },
          {
            name: 'redis',
            status: 'healthy',
            uptime: 3600,
            lastChecked: new Date(),
            endpoints: ['/health', '/info'],
          },
        ],
        total: 2,
        healthy: 2,
        unhealthy: 0,
      };

      mockBullMQService.getSystemStatus.mockResolvedValue(mockServicesHealth);

      const result = await controller.getServicesHealth();

      expect(result).toEqual(mockServicesHealth);
      expect(mockBullMQService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle services health check failure', async () => {
      mockBullMQService.getSystemStatus.mockRejectedValue(new Error('Services health check failed'));

      const result = await controller.getServicesHealth();

      expect(result).toHaveProperty('services');
      expect(result).toHaveProperty('error');
      expect(result.services).toEqual([]);
      expect(result.error).toBe('Services health check failed');
    });
  });

  describe('getQueueHealth', () => {
    it('should return queue health status', async () => {
      const queueName = 'test-queue';
      const mockQueueHealth = {
        name: queueName,
        status: 'healthy',
        uptime: 3600,
        lastChecked: new Date(),
        health: 'healthy',
        metrics: {
          waiting: 10,
          active: 5,
          completed: 100,
          failed: 2,
          delayed: 0,
        },
      };

      mockBullMQService.getQueueStatus.mockResolvedValue(mockQueueHealth);

      const result = await controller.getQueueHealth(queueName);

      expect(result).toEqual(mockQueueHealth);
      expect(mockBullMQService.getQueueStatus).toHaveBeenCalledWith(queueName);
    });

    it('should handle queue health check failure', async () => {
      const queueName = 'test-queue';

      mockBullMQService.getQueueStatus.mockRejectedValue(new Error('Queue health check failed'));

      const result = await controller.getQueueHealth(queueName);

      expect(result).toHaveProperty('name');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.name).toBe(queueName);
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Queue health check failed');
    });
  });

  describe('getJobHealth', () => {
    it('should return job health status', async () => {
      const jobId = 'job123';
      const mockJobHealth = {
        id: jobId,
        status: 'healthy',
        uptime: 3600,
        lastChecked: new Date(),
        health: 'healthy',
        metrics: {
          progress: 75,
          attempts: 1,
          delay: 0,
          processedOn: new Date(),
        },
      };

      mockBullMQService.getJobStatus.mockResolvedValue(mockJobHealth);

      const result = await controller.getJobHealth(jobId);

      expect(result).toEqual(mockJobHealth);
      expect(mockBullMQService.getJobStatus).toHaveBeenCalledWith(jobId);
    });

    it('should handle job health check failure', async () => {
      const jobId = 'job123';

      mockBullMQService.getJobStatus.mockRejectedValue(new Error('Job health check failed'));

      const result = await controller.getJobHealth(jobId);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.id).toBe(jobId);
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Job health check failed');
    });
  });

  describe('getChannelHealth', () => {
    it('should return channel health status', async () => {
      const channelId = 'channel123';
      const mockChannelHealth = {
        id: channelId,
        status: 'healthy',
        uptime: 3600,
        lastChecked: new Date(),
        health: 'healthy',
        metrics: {
          activeJobs: 5,
          completedJobs: 100,
          failedJobs: 2,
          throughput: 10,
        },
      };

      mockBullMQService.getChannelStatus.mockResolvedValue(mockChannelHealth);

      const result = await controller.getChannelHealth(channelId);

      expect(result).toEqual(mockChannelHealth);
      expect(mockBullMQService.getChannelStatus).toHaveBeenCalledWith(channelId);
    });

    it('should handle channel health check failure', async () => {
      const channelId = 'channel123';

      mockBullMQService.getChannelStatus.mockRejectedValue(new Error('Channel health check failed'));

      const result = await controller.getChannelHealth(channelId);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.id).toBe(channelId);
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Channel health check failed');
    });
  });

  describe('getReservationHealth', () => {
    it('should return reservation health status', async () => {
      const reservationId = 'reservation123';
      const mockReservationHealth = {
        id: reservationId,
        status: 'healthy',
        uptime: 3600,
        lastChecked: new Date(),
        health: 'healthy',
        metrics: {
          startTime: new Date(),
          endTime: new Date(),
          duration: 3600,
          utilization: 0.8,
        },
      };

      mockBullMQService.getReservationStatus.mockResolvedValue(mockReservationHealth);

      const result = await controller.getReservationHealth(reservationId);

      expect(result).toEqual(mockReservationHealth);
      expect(mockBullMQService.getReservationStatus).toHaveBeenCalledWith(reservationId);
    });

    it('should handle reservation health check failure', async () => {
      const reservationId = 'reservation123';

      mockBullMQService.getReservationStatus.mockRejectedValue(new Error('Reservation health check failed'));

      const result = await controller.getReservationHealth(reservationId);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.id).toBe(reservationId);
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Reservation health check failed');
    });
  });

  describe('testQueue', () => {
    it('should test queue connection', async () => {
      const queueName = 'test-queue';
      const mockTestResult = {
        success: true,
        message: 'Queue test successful',
        responseTime: 150,
        timestamp: new Date(),
      };

      mockBullMQService.testQueue.mockResolvedValue(mockTestResult);

      const result = await controller.testQueue(queueName);

      expect(result).toEqual(mockTestResult);
      expect(mockBullMQService.testQueue).toHaveBeenCalledWith(queueName);
    });

    it('should handle queue test failure', async () => {
      const queueName = 'test-queue';

      mockBullMQService.testQueue.mockRejectedValue(new Error('Queue test failed'));

      const result = await controller.testQueue(queueName);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Queue test failed');
    });
  });

  describe('testJob', () => {
    it('should test job execution', async () => {
      const jobId = 'job123';
      const mockTestResult = {
        success: true,
        message: 'Job test successful',
        responseTime: 100,
        timestamp: new Date(),
      };

      mockBullMQService.testJob.mockResolvedValue(mockTestResult);

      const result = await controller.testJob(jobId);

      expect(result).toEqual(mockTestResult);
      expect(mockBullMQService.testJob).toHaveBeenCalledWith(jobId);
    });

    it('should handle job test failure', async () => {
      const jobId = 'job123';

      mockBullMQService.testJob.mockRejectedValue(new Error('Job test failed'));

      const result = await controller.testJob(jobId);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Job test failed');
    });
  });

  describe('testChannel', () => {
    it('should test channel connection', async () => {
      const channelId = 'channel123';
      const mockTestResult = {
        success: true,
        message: 'Channel test successful',
        responseTime: 120,
        timestamp: new Date(),
      };

      mockBullMQService.testChannel.mockResolvedValue(mockTestResult);

      const result = await controller.testChannel(channelId);

      expect(result).toEqual(mockTestResult);
      expect(mockBullMQService.testChannel).toHaveBeenCalledWith(channelId);
    });

    it('should handle channel test failure', async () => {
      const channelId = 'channel123';

      mockBullMQService.testChannel.mockRejectedValue(new Error('Channel test failed'));

      const result = await controller.testChannel(channelId);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Channel test failed');
    });
  });

  describe('testReservation', () => {
    it('should test reservation connection', async () => {
      const reservationId = 'reservation123';
      const mockTestResult = {
        success: true,
        message: 'Reservation test successful',
        responseTime: 110,
        timestamp: new Date(),
      };

      mockBullMQService.testReservation.mockResolvedValue(mockTestResult);

      const result = await controller.testReservation(reservationId);

      expect(result).toEqual(mockTestResult);
      expect(mockBullMQService.testReservation).toHaveBeenCalledWith(reservationId);
    });

    it('should handle reservation test failure', async () => {
      const reservationId = 'reservation123';

      mockBullMQService.testReservation.mockRejectedValue(new Error('Reservation test failed'));

      const result = await controller.testReservation(reservationId);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Reservation test failed');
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
        queues: { total: 10, active: 8, inactive: 2 },
        jobs: { total: 1000, completed: 950, failed: 50 },
        channels: { total: 20, active: 15, inactive: 5 },
        reservations: { total: 50, active: 40, completed: 10 },
      };

      mockBullMQService.getSystemStatus.mockResolvedValue(mockSystemMetrics);

      const result = await controller.getSystemMetrics();

      expect(result).toEqual(mockSystemMetrics);
      expect(mockBullMQService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle metrics retrieval failure', async () => {
      mockBullMQService.getSystemStatus.mockRejectedValue(new Error('Metrics retrieval failed'));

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

      mockBullMQService.getSystemStatus.mockResolvedValue(mockHealthHistory);

      const result = await controller.getHealthHistory(timeRange);

      expect(result).toEqual(mockHealthHistory);
      expect(mockBullMQService.getSystemStatus).toHaveBeenCalled();
    });

    it('should handle health history retrieval failure', async () => {
      const timeRange = {
        startTime: new Date(Date.now() - 86400000),
        endTime: new Date(),
      };

      mockBullMQService.getSystemStatus.mockRejectedValue(new Error('Health history retrieval failed'));

      const result = await controller.getHealthHistory(timeRange);

      expect(result).toHaveProperty('error');
      expect(result.error).toBe('Health history retrieval failed');
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      mockBullMQService.getSystemStatus.mockRejectedValue(new Error('Service error'));

      const result = await controller.getHealth();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('error');
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Service error');
    });

    it('should handle validation errors gracefully', async () => {
      const queueName = '';

      await expect(controller.getQueueHealth(queueName)).rejects.toThrow();
    });

    it('should handle timeout errors gracefully', async () => {
      mockBullMQService.getSystemStatus.mockRejectedValue(new Error('Request timeout'));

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

      mockBullMQService.getSystemStatus.mockResolvedValue(mockHealthStatus);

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

      mockBullMQService.getSystemStatus.mockResolvedValue(mockHealthStatus);

      const start = Date.now();
      
      for (let i = 0; i < 100; i++) {
        await controller.getHealth();
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
