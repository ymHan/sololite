import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { BullMQService } from './bullmq.service';
import {
  Channel,
  RecordingReservation,
  ReservationLog,
  QueueSettings,
  QueueStatistics,
  JobMetadata,
  ReservationStatus,
  JobType,
} from '@libs/entities/bullmq-service';

describe('BullMQService', () => {
  let service: BullMQService;

  // Mock repositories
  const mockChannelWriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockChannelReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockRecordingReservationWriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockRecordingReservationReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockReservationLogWriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockReservationLogReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockQueueSettingsWriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
  };

  const mockQueueSettingsReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockQueueStatisticsWriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
  };

  const mockQueueStatisticsReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockJobMetadataWriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
  };

  const mockJobMetadataReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BullMQService,
        {
          provide: getRepositoryToken(Channel, 'write'),
          useValue: mockChannelWriteRepository,
        },
        {
          provide: getRepositoryToken(Channel, 'read'),
          useValue: mockChannelReadRepository,
        },
        {
          provide: getRepositoryToken(RecordingReservation, 'write'),
          useValue: mockRecordingReservationWriteRepository,
        },
        {
          provide: getRepositoryToken(RecordingReservation, 'read'),
          useValue: mockRecordingReservationReadRepository,
        },
        {
          provide: getRepositoryToken(ReservationLog, 'write'),
          useValue: mockReservationLogWriteRepository,
        },
        {
          provide: getRepositoryToken(ReservationLog, 'read'),
          useValue: mockReservationLogReadRepository,
        },
        {
          provide: getRepositoryToken(QueueSettings, 'write'),
          useValue: mockQueueSettingsWriteRepository,
        },
        {
          provide: getRepositoryToken(QueueSettings, 'read'),
          useValue: mockQueueSettingsReadRepository,
        },
        {
          provide: getRepositoryToken(QueueStatistics, 'write'),
          useValue: mockQueueStatisticsWriteRepository,
        },
        {
          provide: getRepositoryToken(QueueStatistics, 'read'),
          useValue: mockQueueStatisticsReadRepository,
        },
        {
          provide: getRepositoryToken(JobMetadata, 'write'),
          useValue: mockJobMetadataWriteRepository,
        },
        {
          provide: getRepositoryToken(JobMetadata, 'read'),
          useValue: mockJobMetadataReadRepository,
        },
      ],
    }).compile();

    service = module.get<BullMQService>(BullMQService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createChannel', () => {
    it('should create a new channel', async () => {
      const mockChannelData = {
        partnerId: 'partner-123',
        channelName: 'Test Channel',
        description: 'Test Channel Description',
        isActive: true,
      };

      const mockCreatedChannel = {
        id: 'channel-123',
        ...mockChannelData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockChannelWriteRepository.save.mockResolvedValue(mockCreatedChannel);

      const result = await service.createChannel(mockChannelData);

      expect(result).toEqual(mockCreatedChannel);
      expect(mockChannelWriteRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(mockChannelData)
      );
    });
  });

  describe('getChannel', () => {
    it('should return channel by id', async () => {
      const mockChannelId = 'channel-123';
      const mockChannel = {
        id: mockChannelId,
        partnerId: 'partner-123',
        channelName: 'Test Channel',
        isActive: true,
      };

      mockChannelReadRepository.findOne.mockResolvedValue(mockChannel);

      const result = await service.getChannel(mockChannelId);

      expect(result).toEqual(mockChannel);
      expect(mockChannelReadRepository.findOne).toHaveBeenCalledWith({
        where: { id: mockChannelId },
      });
    });

    it('should throw NotFoundException when channel not found', async () => {
      const mockChannelId = 'non-existent';

      mockChannelReadRepository.findOne.mockResolvedValue(null);

      await expect(service.getChannel(mockChannelId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getChannels', () => {
    it('should return channels by partner id', async () => {
      const mockPartnerId = 'partner-123';
      const mockChannels = [
        {
          id: 'channel-1',
          partnerId: mockPartnerId,
          channelName: 'Channel 1',
          isActive: true,
        },
        {
          id: 'channel-2',
          partnerId: mockPartnerId,
          channelName: 'Channel 2',
          isActive: true,
        },
      ];

      mockChannelReadRepository.find.mockResolvedValue(mockChannels);

      const result = await service.getChannels(mockPartnerId);

      expect(result).toEqual(mockChannels);
      expect(mockChannelReadRepository.find).toHaveBeenCalledWith({
        where: { partnerId: mockPartnerId },
        order: { createdAt: 'DESC' },
      });
    });
  });

  describe('createRecordingReservation', () => {
    it('should create a new recording reservation', async () => {
      const mockReservationData = {
        channelId: 'channel-123',
        partnerId: 'partner-123',
        startTime: new Date('2023-12-01T10:00:00Z'),
        endTime: new Date('2023-12-01T12:00:00Z'),
        status: ReservationStatus.PENDING,
        priority: 1,
        metadata: { description: 'Test Recording' },
      };

      const mockCreatedReservation = {
        id: 'reservation-123',
        ...mockReservationData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Mock no overlapping reservations
      mockRecordingReservationReadRepository.find.mockResolvedValue([]);
      mockRecordingReservationWriteRepository.save.mockResolvedValue(mockCreatedReservation);

      const result = await service.createRecordingReservation(mockReservationData);

      expect(result).toEqual(mockCreatedReservation);
      expect(mockRecordingReservationWriteRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(mockReservationData)
      );
    });

    it('should throw BadRequestException for overlapping reservations', async () => {
      const mockReservationData = {
        channelId: 'channel-123',
        partnerId: 'partner-123',
        startTime: new Date('2023-12-01T10:00:00Z'),
        endTime: new Date('2023-12-01T12:00:00Z'),
        status: ReservationStatus.PENDING,
        priority: 1,
        metadata: { description: 'Test Recording' },
      };

      const mockOverlappingReservation = {
        id: 'existing-reservation',
        channelId: 'channel-123',
        startTime: new Date('2023-12-01T11:00:00Z'),
        endTime: new Date('2023-12-01T13:00:00Z'),
        status: ReservationStatus.PENDING,
      };

      mockRecordingReservationReadRepository.find.mockResolvedValue([mockOverlappingReservation]);

      await expect(service.createRecordingReservation(mockReservationData)).rejects.toThrow(BadRequestException);
    });
  });

  describe('getRecordingReservation', () => {
    it('should return recording reservation by id', async () => {
      const mockReservationId = 'reservation-123';
      const mockReservation = {
        id: mockReservationId,
        channelId: 'channel-123',
        partnerId: 'partner-123',
        startTime: new Date(),
        endTime: new Date(),
        status: ReservationStatus.PENDING,
      };

      mockRecordingReservationReadRepository.findOne.mockResolvedValue(mockReservation);

      const result = await service.getRecordingReservation(mockReservationId);

      expect(result).toEqual(mockReservation);
      expect(mockRecordingReservationReadRepository.findOne).toHaveBeenCalledWith({
        where: { id: mockReservationId },
      });
    });

    it('should throw NotFoundException when reservation not found', async () => {
      const mockReservationId = 'non-existent';

      mockRecordingReservationReadRepository.findOne.mockResolvedValue(null);

      await expect(service.getRecordingReservation(mockReservationId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getRecordingReservations', () => {
    it('should return reservations by channel id', async () => {
      const mockChannelId = 'channel-123';
      const mockReservations = [
        {
          id: 'reservation-1',
          channelId: mockChannelId,
          startTime: new Date('2023-12-01T10:00:00Z'),
          endTime: new Date('2023-12-01T12:00:00Z'),
          status: ReservationStatus.PENDING,
        },
        {
          id: 'reservation-2',
          channelId: mockChannelId,
          startTime: new Date('2023-12-01T14:00:00Z'),
          endTime: new Date('2023-12-01T16:00:00Z'),
          status: ReservationStatus.CONFIRMED,
        },
      ];

      mockRecordingReservationReadRepository.find.mockResolvedValue(mockReservations);

      const result = await service.getRecordingReservations(mockChannelId);

      expect(result).toEqual(mockReservations);
      expect(mockRecordingReservationReadRepository.find).toHaveBeenCalledWith({
        where: { channelId: mockChannelId },
        order: { startTime: 'ASC' },
      });
    });
  });

  describe('updateReservationStatus', () => {
    it('should update reservation status', async () => {
      const mockReservationId = 'reservation-123';
      const mockNewStatus = ReservationStatus.CONFIRMED;
      const mockUpdatedReservation = {
        id: mockReservationId,
        status: mockNewStatus,
        updatedAt: new Date(),
      };

      mockRecordingReservationWriteRepository.update.mockResolvedValue({ affected: 1 });
      mockRecordingReservationReadRepository.findOne.mockResolvedValue(mockUpdatedReservation);

      const result = await service.updateReservationStatus(mockReservationId, mockNewStatus);

      expect(result).toEqual(mockUpdatedReservation);
      expect(mockRecordingReservationWriteRepository.update).toHaveBeenCalledWith(
        mockReservationId,
        { status: mockNewStatus, updatedAt: expect.any(Date) }
      );
    });

    it('should throw NotFoundException when reservation not found for update', async () => {
      const mockReservationId = 'non-existent';
      const mockNewStatus = ReservationStatus.CONFIRMED;

      mockRecordingReservationWriteRepository.update.mockResolvedValue({ affected: 0 });

      await expect(service.updateReservationStatus(mockReservationId, mockNewStatus)).rejects.toThrow(NotFoundException);
    });
  });

  describe('createJobMetadata', () => {
    it('should create job metadata', async () => {
      const mockJobData = {
        jobId: 'job-123',
        jobType: JobType.RECORDING,
        channelId: 'channel-123',
        reservationId: 'reservation-123',
        status: 'pending',
        progress: 0,
        metadata: { description: 'Test Job' },
      };

      const mockCreatedJob = {
        id: 'job-metadata-123',
        ...mockJobData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockJobMetadataWriteRepository.save.mockResolvedValue(mockCreatedJob);

      const result = await service.createJobMetadata(mockJobData);

      expect(result).toEqual(mockCreatedJob);
      expect(mockJobMetadataWriteRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(mockJobData)
      );
    });
  });

  describe('getJobMetadata', () => {
    it('should return job metadata by job id', async () => {
      const mockJobId = 'job-123';
      const mockJobMetadata = {
        id: 'job-metadata-123',
        jobId: mockJobId,
        jobType: JobType.RECORDING,
        channelId: 'channel-123',
        status: 'running',
        progress: 50,
      };

      mockJobMetadataReadRepository.findOne.mockResolvedValue(mockJobMetadata);

      const result = await service.getJobMetadata(mockJobId);

      expect(result).toEqual(mockJobMetadata);
      expect(mockJobMetadataReadRepository.findOne).toHaveBeenCalledWith({
        where: { jobId: mockJobId },
      });
    });

    it('should throw NotFoundException when job metadata not found', async () => {
      const mockJobId = 'non-existent';

      mockJobMetadataReadRepository.findOne.mockResolvedValue(null);

      await expect(service.getJobMetadata(mockJobId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateJobProgress', () => {
    it('should update job progress', async () => {
      const mockJobId = 'job-123';
      const mockProgress = 75;
      const mockStatus = 'processing';
      const mockUpdatedJob = {
        id: 'job-metadata-123',
        jobId: mockJobId,
        progress: mockProgress,
        status: mockStatus,
        updatedAt: new Date(),
      };

      mockJobMetadataWriteRepository.update.mockResolvedValue({ affected: 1 });
      mockJobMetadataReadRepository.findOne.mockResolvedValue(mockUpdatedJob);

      const result = await service.updateJobProgress(mockJobId, mockProgress, mockStatus);

      expect(result).toEqual(mockUpdatedJob);
      expect(mockJobMetadataWriteRepository.update).toHaveBeenCalledWith(
        { jobId: mockJobId },
        { progress: mockProgress, status: mockStatus, updatedAt: expect.any(Date) }
      );
    });
  });

  describe('createQueueSettings', () => {
    it('should create queue settings', async () => {
      const mockSettingsData = {
        queueName: 'recording-queue',
        maxConcurrency: 5,
        maxAttempts: 3,
        delay: 1000,
        removeOnComplete: 10,
        removeOnFail: 5,
        isActive: true,
      };

      const mockCreatedSettings = {
        id: 'settings-123',
        ...mockSettingsData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockQueueSettingsWriteRepository.save.mockResolvedValue(mockCreatedSettings);

      const result = await service.createQueueSettings(mockSettingsData);

      expect(result).toEqual(mockCreatedSettings);
      expect(mockQueueSettingsWriteRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(mockSettingsData)
      );
    });
  });

  describe('getQueueSettings', () => {
    it('should return queue settings by queue name', async () => {
      const mockQueueName = 'recording-queue';
      const mockSettings = {
        id: 'settings-123',
        queueName: mockQueueName,
        maxConcurrency: 5,
        maxAttempts: 3,
        isActive: true,
      };

      mockQueueSettingsReadRepository.findOne.mockResolvedValue(mockSettings);

      const result = await service.getQueueSettings(mockQueueName);

      expect(result).toEqual(mockSettings);
      expect(mockQueueSettingsReadRepository.findOne).toHaveBeenCalledWith({
        where: { queueName: mockQueueName },
      });
    });
  });

  describe('createQueueStatistics', () => {
    it('should create queue statistics', async () => {
      const mockStatsData = {
        queueName: 'recording-queue',
        totalJobs: 100,
        completedJobs: 80,
        failedJobs: 10,
        waitingJobs: 5,
        activeJobs: 5,
        averageProcessingTime: 120000,
        lastUpdated: new Date(),
      };

      const mockCreatedStats = {
        id: 'stats-123',
        ...mockStatsData,
        createdAt: new Date(),
      };

      mockQueueStatisticsWriteRepository.save.mockResolvedValue(mockCreatedStats);

      const result = await service.createQueueStatistics(mockStatsData);

      expect(result).toEqual(mockCreatedStats);
      expect(mockQueueStatisticsWriteRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(mockStatsData)
      );
    });
  });

  describe('getQueueStatistics', () => {
    it('should return queue statistics by queue name', async () => {
      const mockQueueName = 'recording-queue';
      const mockStats = {
        id: 'stats-123',
        queueName: mockQueueName,
        totalJobs: 100,
        completedJobs: 80,
        failedJobs: 10,
        waitingJobs: 5,
        activeJobs: 5,
        averageProcessingTime: 120000,
      };

      mockQueueStatisticsReadRepository.findOne.mockResolvedValue(mockStats);

      const result = await service.getQueueStatistics(mockQueueName);

      expect(result).toEqual(mockStats);
      expect(mockQueueStatisticsReadRepository.findOne).toHaveBeenCalledWith({
        where: { queueName: mockQueueName },
        order: { lastUpdated: 'DESC' },
      });
    });
  });

  describe('logReservationAction', () => {
    it('should log reservation action', async () => {
      const mockLogData = {
        reservationId: 'reservation-123',
        action: 'created',
        userId: 'user-123',
        details: { reason: 'Test creation' },
        timestamp: new Date(),
      };

      const mockCreatedLog = {
        id: 'log-123',
        ...mockLogData,
        createdAt: new Date(),
      };

      mockReservationLogWriteRepository.save.mockResolvedValue(mockCreatedLog);

      const result = await service.logReservationAction(mockLogData);

      expect(result).toEqual(mockCreatedLog);
      expect(mockReservationLogWriteRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(mockLogData)
      );
    });
  });

  describe('getReservationLogs', () => {
    it('should return reservation logs by reservation id', async () => {
      const mockReservationId = 'reservation-123';
      const mockLogs = [
        {
          id: 'log-1',
          reservationId: mockReservationId,
          action: 'created',
          userId: 'user-123',
          timestamp: new Date('2023-12-01T10:00:00Z'),
        },
        {
          id: 'log-2',
          reservationId: mockReservationId,
          action: 'updated',
          userId: 'user-123',
          timestamp: new Date('2023-12-01T11:00:00Z'),
        },
      ];

      mockReservationLogReadRepository.find.mockResolvedValue(mockLogs);

      const result = await service.getReservationLogs(mockReservationId);

      expect(result).toEqual(mockLogs);
      expect(mockReservationLogReadRepository.find).toHaveBeenCalledWith({
        where: { reservationId: mockReservationId },
        order: { timestamp: 'DESC' },
      });
    });
  });
});
