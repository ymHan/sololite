import { Test, TestingModule } from '@nestjs/testing';
import { QueueManagerService } from '../services/queue-manager.service';
import { BullMQService } from '../services/bullmq.service';
import { ConfigService } from '@nestjs/config';

describe('QueueManagerService', () => {
  let service: QueueManagerService;
  let bullmqService: BullMQService;
  let configService: ConfigService;

  const mockBullMQService = {
    addRecordingJob: jest.fn(),
    addProcessingJob: jest.fn(),
    addCleanupJob: jest.fn(),
    getQueueStats: jest.fn(),
    getAllQueueStats: jest.fn(),
    removeJob: jest.fn(),
    pauseQueue: jest.fn(),
    resumeQueue: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      if (key === 'REDIS_HOST') return 'localhost';
      if (key === 'REDIS_PORT') return 6379;
      if (key === 'REDIS_PASSWORD') return '';
      return null;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QueueManagerService,
        { provide: BullMQService, useValue: mockBullMQService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<QueueManagerService>(QueueManagerService);
    bullmqService = module.get<BullMQService>(BullMQService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('addRecordingJob', () => {
    it('should add a recording job successfully', async () => {
      const jobData = {
        reservationId: 'reservation123',
        partnerId: 'partner1',
        channelKey: 'channel1',
        startTime: new Date('2024-01-01T10:00:00Z'),
        endTime: new Date('2024-01-01T11:00:00Z'),
        overlayRequired: true,
      };

      const mockJob = { id: 'job123', data: jobData };
      mockBullMQService.addRecordingJob.mockResolvedValue(mockJob);

      const result = await service.addRecordingJob(jobData);

      expect(result).toEqual(mockJob);
      expect(bullmqService.addRecordingJob).toHaveBeenCalledWith(jobData);
    });

    it('should handle errors when adding recording job', async () => {
      const jobData = {
        reservationId: 'reservation123',
        partnerId: 'partner1',
        channelKey: 'channel1',
        startTime: new Date('2024-01-01T10:00:00Z'),
        endTime: new Date('2024-01-01T11:00:00Z'),
        overlayRequired: true,
      };

      mockBullMQService.addRecordingJob.mockRejectedValue(new Error('Queue not found'));

      await expect(service.addRecordingJob(jobData)).rejects.toThrow('Queue not found');
    });
  });

  describe('addProcessingJob', () => {
    it('should add a processing job successfully', async () => {
      const jobData = {
        reservationId: 'reservation123',
        processingType: 'transcode',
        inputPath: '/input/video.mp4',
        outputPath: '/output/video.mp4',
        options: { quality: 'high' },
      };

      const mockJob = { id: 'job123', data: jobData };
      mockBullMQService.addProcessingJob.mockResolvedValue(mockJob);

      const result = await service.addProcessingJob(jobData);

      expect(result).toEqual(mockJob);
      expect(bullmqService.addProcessingJob).toHaveBeenCalledWith(jobData);
    });
  });

  describe('addCleanupJob', () => {
    it('should add a cleanup job successfully', async () => {
      const jobData = {
        reservationId: 'reservation123',
        cleanupType: 'delete_files',
        filePaths: ['/temp/file1.mp4', '/temp/file2.mp4'],
        options: { recursive: true },
      };

      const mockJob = { id: 'job123', data: jobData };
      mockBullMQService.addCleanupJob.mockResolvedValue(mockJob);

      const result = await service.addCleanupJob(jobData);

      expect(result).toEqual(mockJob);
      expect(bullmqService.addCleanupJob).toHaveBeenCalledWith(jobData);
    });
  });

  describe('getQueueStats', () => {
    it('should return queue statistics', async () => {
      const queueName = 'recording-queue';
      const mockStats = {
        waiting: 5,
        active: 2,
        completed: 10,
        failed: 1,
        delayed: 0,
      };

      mockBullMQService.getQueueStats.mockResolvedValue(mockStats);

      const result = await service.getQueueStats(queueName);

      expect(result).toEqual(mockStats);
      expect(bullmqService.getQueueStats).toHaveBeenCalledWith(queueName);
    });

    it('should handle errors when getting queue stats', async () => {
      const queueName = 'nonexistent-queue';

      mockBullMQService.getQueueStats.mockRejectedValue(new Error('Queue not found'));

      await expect(service.getQueueStats(queueName)).rejects.toThrow('Queue not found');
    });
  });

  describe('getAllQueueStats', () => {
    it('should return all queue statistics', async () => {
      const mockStats = {
        'recording-queue': { waiting: 5, active: 2, completed: 10 },
        'processing-queue': { waiting: 3, active: 1, completed: 5 },
      };

      mockBullMQService.getAllQueueStats.mockResolvedValue(mockStats);

      const result = await service.getAllQueueStats();

      expect(result).toEqual(mockStats);
      expect(bullmqService.getAllQueueStats).toHaveBeenCalled();
    });
  });

  describe('removeJob', () => {
    it('should remove a job successfully', async () => {
      const queueName = 'recording-queue';
      const jobId = 'job123';

      mockBullMQService.removeJob.mockResolvedValue(undefined);

      await service.removeJob(queueName, jobId);

      expect(bullmqService.removeJob).toHaveBeenCalledWith(queueName, jobId);
    });

    it('should handle errors when removing job', async () => {
      const queueName = 'recording-queue';
      const jobId = 'nonexistent-job';

      mockBullMQService.removeJob.mockRejectedValue(new Error('Job not found'));

      await expect(service.removeJob(queueName, jobId)).rejects.toThrow('Job not found');
    });
  });

  describe('pauseQueue', () => {
    it('should pause a queue successfully', async () => {
      const queueName = 'recording-queue';

      mockBullMQService.pauseQueue.mockResolvedValue(undefined);

      await service.pauseQueue(queueName);

      expect(bullmqService.pauseQueue).toHaveBeenCalledWith(queueName);
    });
  });

  describe('resumeQueue', () => {
    it('should resume a queue successfully', async () => {
      const queueName = 'recording-queue';

      mockBullMQService.resumeQueue.mockResolvedValue(undefined);

      await service.resumeQueue(queueName);

      expect(bullmqService.resumeQueue).toHaveBeenCalledWith(queueName);
    });
  });
});