import { Test, TestingModule } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { ReservationStatus } from '@libs/entities/bullmq-service';
import { QueueService } from './queue.service';

describe('QueueService', () => {
  let service: QueueService;
  let recordingQueue: Queue;

  const mockQueue = {
    add: jest.fn(),
    getJob: jest.fn(),
    remove: jest.fn(),
    getJobs: jest.fn(),
    getWaiting: jest.fn(),
    getActive: jest.fn(),
    getCompleted: jest.fn(),
    getFailed: jest.fn(),
    getDelayed: jest.fn(),
    pause: jest.fn(),
    resume: jest.fn(),
    clean: jest.fn(),
    getJobCounts: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QueueService,
        {
          provide: getQueueToken('recording'),
          useValue: mockQueue,
        },
      ],
    }).compile();

    service = module.get<QueueService>(QueueService);
    recordingQueue = module.get<Queue>(getQueueToken('recording'));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('addRecordingJob', () => {
    it('should add recording job successfully', async () => {
      const reservation = {
        id: 'reservation-1',
        partnerId: 'partner-1',
        channelKey: 'channel-1',
        startTime: new Date('2024-01-01T10:00:00Z'),
        endTime: new Date('2024-01-01T11:00:00Z'),
        overlayRequired: true,
        jobId: null,
        status: 'waiting' as any,
        cancelReason: null,
        createdBy: null,
        createdByType: null,
        updatedBy: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
        channel: null,
        logs: [],
      } as any;

      const mockJob = {
        id: 'job-1',
        data: reservation,
      };

      mockQueue.add.mockResolvedValue(mockJob);

      const result = await service.addRecordingJob(reservation);

      expect(result).toEqual(mockJob);
      expect(mockQueue.add).toHaveBeenCalledWith(
        'process-recording',
        {
          reservationId: reservation.id,
          partnerId: reservation.partnerId,
          channelKey: reservation.channelKey,
          startTime: reservation.startTime,
          endTime: reservation.endTime,
          overlayRequired: reservation.overlayRequired,
        },
        expect.objectContaining({
          delay: expect.any(Number),
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          removeOnComplete: 10,
          removeOnFail: 5,
        }),
      );
    });
  });

  describe('updateJobStatus', () => {
    it('should update job status successfully', async () => {
      const jobId = 'job-1';
      const status = ReservationStatus.PROCESSING;

      mockQueue.getJob.mockResolvedValue({
        id: jobId,
        updateProgress: jest.fn(),
      });

      await service.updateJobStatus(jobId, status);

      expect(mockQueue.getJob).toHaveBeenCalledWith(jobId);
    });

    it('should handle job not found', async () => {
      const jobId = 'non-existent-job';
      const status = ReservationStatus.PROCESSING;

      mockQueue.getJob.mockResolvedValue(null);

      await expect(service.updateJobStatus(jobId, status)).rejects.toThrow('Job not found');
    });
  });

  describe('removeJob', () => {
    it('should remove job successfully', async () => {
      const jobId = 'job-1';

      mockQueue.remove.mockResolvedValue(true);

      const result = await service.removeJob(jobId);

      expect(result).toBe(true);
      expect(mockQueue.remove).toHaveBeenCalledWith(jobId);
    });
  });

  describe('getJobById', () => {
    it('should return job when found', async () => {
      const jobId = 'job-1';
      const mockJob = {
        id: jobId,
        progress: 50,
        data: { reservationId: 'reservation-1' },
      };

      mockQueue.getJob.mockResolvedValue(mockJob);

      const result = await service.getJobById(jobId);

      expect(result).toEqual(mockJob);
    });

    it('should return null when job not found', async () => {
      const jobId = 'non-existent-job';

      mockQueue.getJob.mockResolvedValue(null);

      const result = await service.getJobById(jobId);

      expect(result).toBeNull();
    });
  });

  describe('getQueueStats', () => {
    it('should return queue statistics', async () => {
      const mockJobCounts = {
        waiting: 5,
        active: 2,
        completed: 10,
        failed: 1,
        delayed: 0,
      };

      mockQueue.getJobCounts.mockResolvedValue(mockJobCounts);

      const result = await service.getQueueStats();

      expect(result).toEqual(mockJobCounts);
      expect(mockQueue.getJobCounts).toHaveBeenCalled();
    });
  });

  describe('pauseQueue', () => {
    it('should pause queue successfully', async () => {
      mockQueue.pause.mockResolvedValue(undefined);

      await service.pauseQueue();

      expect(mockQueue.pause).toHaveBeenCalled();
    });
  });

  describe('resumeQueue', () => {
    it('should resume queue successfully', async () => {
      mockQueue.resume.mockResolvedValue(undefined);

      await service.resumeQueue();

      expect(mockQueue.resume).toHaveBeenCalled();
    });
  });

  describe('clearQueue', () => {
    it('should clear queue', async () => {
      mockQueue.clean.mockResolvedValue([]);

      await service.clearQueue();

      expect(mockQueue.clean).toHaveBeenCalled();
    });
  });
});
