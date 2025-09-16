import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ReservationService } from './reservation.service';
import { QueueService } from './queue.service';
import {
  RecordingReservation,
  ReservationLog,
  ReservationStatus,
} from '@libs/entities/bullmq-service';

describe('ReservationService', () => {
  let service: ReservationService;
  let reservationRepository: Repository<RecordingReservation>;
  let logRepository: Repository<ReservationLog>;
  let queueService: QueueService;

  const mockReservationRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
    softDelete: jest.fn(),
  };

  const mockLogRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
  };

  const mockQueueService = {
    addRecordingJob: jest.fn(),
    updateJobStatus: jest.fn(),
    removeJob: jest.fn(),
    getQueueStats: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReservationService,
        {
          provide: getRepositoryToken(RecordingReservation),
          useValue: mockReservationRepository,
        },
        {
          provide: getRepositoryToken(ReservationLog),
          useValue: mockLogRepository,
        },
        {
          provide: QueueService,
          useValue: mockQueueService,
        },
      ],
    }).compile();

    service = module.get<ReservationService>(ReservationService);
    reservationRepository = module.get<Repository<RecordingReservation>>(
      getRepositoryToken(RecordingReservation),
    );
    logRepository = module.get<Repository<ReservationLog>>(getRepositoryToken(ReservationLog));
    queueService = module.get<QueueService>(QueueService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a reservation successfully', async () => {
      const futureTime = new Date(Date.now() + 60000).toISOString(); // 1 minute from now
      const createReservationDto = {
        partnerId: 'partner-1',
        channelKey: 'channel-1',
        startTime: futureTime,
        endTime: new Date(Date.now() + 120000).toISOString(), // 2 minutes from now
        overlayRequired: true,
      };

      const mockReservation = {
        id: 'reservation-1',
        ...createReservationDto,
        startTime: new Date(createReservationDto.startTime),
        endTime: new Date(createReservationDto.endTime),
        status: ReservationStatus.WAITING,
      };

      mockReservationRepository.create.mockReturnValue(mockReservation);
      mockReservationRepository.save.mockResolvedValue(mockReservation);
      mockQueueService.addRecordingJob.mockResolvedValue({ id: 'job-1' });
      mockLogRepository.create.mockReturnValue({});
      mockLogRepository.save.mockResolvedValue({});

      const result = await service.create(createReservationDto);

      expect(result).toEqual(mockReservation);
      expect(mockReservationRepository.create).toHaveBeenCalledWith({
        ...createReservationDto,
        startTime: new Date(createReservationDto.startTime),
        endTime: new Date(createReservationDto.endTime),
        status: ReservationStatus.WAITING,
      });
      expect(mockQueueService.addRecordingJob).toHaveBeenCalledWith(mockReservation);
    });

    it('should throw BadRequestException when start time is after end time', async () => {
      const createReservationDto = {
        partnerId: 'partner-1',
        channelKey: 'channel-1',
        startTime: '2024-01-01T11:00:00Z',
        endTime: '2024-01-01T10:00:00Z',
        overlayRequired: true,
      };

      await expect(service.create(createReservationDto)).rejects.toThrow(BadRequestException);
      expect(mockReservationRepository.create).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when start time is in the past', async () => {
      const pastTime = new Date(Date.now() - 1000).toISOString();
      const createReservationDto = {
        partnerId: 'partner-1',
        channelKey: 'channel-1',
        startTime: pastTime,
        endTime: '2024-01-01T11:00:00Z',
        overlayRequired: true,
      };

      await expect(service.create(createReservationDto)).rejects.toThrow(BadRequestException);
      expect(mockReservationRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return reservation when found', async () => {
      const mockReservation = {
        id: 'reservation-1',
        partnerId: 'partner-1',
        channelKey: 'channel-1',
        status: ReservationStatus.WAITING,
        deletedAt: null,
      };

      mockReservationRepository.findOne.mockResolvedValue(mockReservation);

      const result = await service.findById('reservation-1');

      expect(result).toEqual(mockReservation);
      expect(mockReservationRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'reservation-1', deletedAt: null },
        relations: ['channel', 'logs'],
      });
    });

    it('should throw NotFoundException when reservation not found', async () => {
      mockReservationRepository.findOne.mockResolvedValue(null);

      await expect(service.findById('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update reservation successfully', async () => {
      const existingReservation = {
        id: 'reservation-1',
        status: ReservationStatus.WAITING,
        jobId: 'job-1',
      };

      const updateData = {
        status: ReservationStatus.PROCESSING,
        updatedBy: 'user-1',
      };

      const updatedReservation = {
        ...existingReservation,
        ...updateData,
      };

      mockReservationRepository.findOne.mockResolvedValue(existingReservation);
      mockQueueService.updateJobStatus.mockResolvedValue({});
      mockReservationRepository.save.mockResolvedValue(updatedReservation);
      mockLogRepository.create.mockReturnValue({});
      mockLogRepository.save.mockResolvedValue({});

      const result = await service.update('reservation-1', updateData);

      expect(result).toEqual(updatedReservation);
      expect(mockQueueService.updateJobStatus).toHaveBeenCalledWith(
        'job-1',
        ReservationStatus.PROCESSING,
      );
    });
  });

  describe('cancel', () => {
    it('should cancel reservation successfully', async () => {
      const existingReservation = {
        id: 'reservation-1',
        status: ReservationStatus.WAITING,
        jobId: 'job-1',
      };

      mockReservationRepository.findOne.mockResolvedValue(existingReservation);
      mockQueueService.removeJob.mockResolvedValue({});
      mockReservationRepository.save.mockResolvedValue({
        ...existingReservation,
        status: ReservationStatus.CANCELLED,
      });
      mockLogRepository.create.mockReturnValue({});
      mockLogRepository.save.mockResolvedValue({});

      const result = await service.cancel('reservation-1', 'User cancelled', 'user-1');

      expect(result.status).toBe(ReservationStatus.CANCELLED);
      expect(mockQueueService.removeJob).toHaveBeenCalledWith('job-1');
    });

    it('should throw BadRequestException when reservation is already cancelled', async () => {
      const existingReservation = {
        id: 'reservation-1',
        status: ReservationStatus.CANCELLED,
      };

      mockReservationRepository.findOne.mockResolvedValue(existingReservation);

      await expect(service.cancel('reservation-1')).rejects.toThrow(BadRequestException);
    });
  });

  describe('getQueueStatus', () => {
    it('should return queue status', async () => {
      const mockStats = [
        { status: ReservationStatus.WAITING, count: '5' },
        { status: ReservationStatus.PROCESSING, count: '2' },
      ];

      const mockQueueStats = {
        waiting: 5,
        processing: 2,
        completed: 10,
      };

      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(mockStats),
      };

      mockReservationRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueueService.getQueueStats.mockResolvedValue(mockQueueStats);

      const result = await service.getQueueStatus();

      expect(result).toEqual({
        reservations: mockStats,
        queue: mockQueueStats,
        timestamp: expect.any(String),
      });
    });
  });
});
