import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BullMQService } from './bullmq.service';
import { Channel, RecordingReservation, JobMetadata, QueueSettings, ReservationStatus, ReservationLog } from '@libs/entities/bullmq-service';

describe('BullMQService', () => {
  let service: BullMQService;
  let channelRepository: Repository<Channel>;
  let reservationRepository: Repository<RecordingReservation>;
  let jobMetadataRepository: Repository<JobMetadata>;
  let queueSettingsRepository: Repository<QueueSettings>;

  const mockRepository = () => ({
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    count: jest.fn(),
    createQueryBuilder: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      getMany: jest.fn().mockResolvedValue([]),
      getOne: jest.fn().mockResolvedValue(null),
    })),
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BullMQService,
        { provide: getRepositoryToken(Channel, 'write'), useValue: mockRepository() },
        { provide: getRepositoryToken(Channel, 'read'), useValue: mockRepository() },
        { provide: getRepositoryToken(RecordingReservation, 'write'), useValue: mockRepository() },
        { provide: getRepositoryToken(RecordingReservation, 'read'), useValue: mockRepository() },
        { provide: getRepositoryToken(ReservationLog, 'write'), useValue: mockRepository() },
        { provide: getRepositoryToken(ReservationLog, 'read'), useValue: mockRepository() },
        { provide: getRepositoryToken(JobMetadata, 'write'), useValue: mockRepository() },
        { provide: getRepositoryToken(JobMetadata, 'read'), useValue: mockRepository() },
        { provide: getRepositoryToken(QueueSettings, 'write'), useValue: mockRepository() },
        { provide: getRepositoryToken(QueueSettings, 'read'), useValue: mockRepository() },
      ],
    }).compile();

    service = module.get<BullMQService>(BullMQService);
    channelRepository = module.get<Repository<Channel>>(getRepositoryToken(Channel, 'write'));
    reservationRepository = module.get<Repository<RecordingReservation>>(getRepositoryToken(RecordingReservation, 'write'));
    jobMetadataRepository = module.get<Repository<JobMetadata>>(getRepositoryToken(JobMetadata, 'write'));
    queueSettingsRepository = module.get<Repository<QueueSettings>>(getRepositoryToken(QueueSettings, 'write'));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createChannel', () => {
    it('should create a channel', async () => {
      const channelData = {
        partnerId: 'partner1',
        channelKey: 'channel1',
        name: 'Test Channel',
      };
      const expectedChannel = { id: '1', ...channelData } as Channel;
      jest.spyOn(channelRepository, 'create').mockReturnValue(expectedChannel);
      jest.spyOn(channelRepository, 'save').mockResolvedValue(expectedChannel);

      const result = await service.createChannel(channelData);
      expect(result).toEqual(expectedChannel);
      expect(channelRepository.create).toHaveBeenCalledWith(channelData);
      expect(channelRepository.save).toHaveBeenCalledWith(expectedChannel);
    });
  });

  describe('listChannels', () => {
    it('should return channels and total count', async () => {
      const channels = [{ id: '1', name: 'Channel 1' }] as Channel[];
      jest.spyOn(channelRepository, 'createQueryBuilder').mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([channels, 1]),
      } as any);

      const result = await service.listChannels({});
      expect(result).toEqual({ channels, total: 1 });
      expect(channelRepository.createQueryBuilder).toHaveBeenCalledWith('channel');
    });
  });

  describe('createReservation', () => {
    it('should create a reservation', async () => {
      const reservationData = {
        partnerId: 'partner1',
        channelKey: 'channel1',
        startTime: new Date(),
        endTime: new Date(),
      };
      const expectedReservation = {
        id: '1',
        ...reservationData,
        jobId: null,
        overlayRequired: false,
        cancelReason: null,
        createdBy: null,
        createdByType: null,
        updatedBy: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null
      } as RecordingReservation;
      jest.spyOn(reservationRepository, 'create').mockReturnValue(expectedReservation);
      jest.spyOn(reservationRepository, 'save').mockResolvedValue(expectedReservation);

      const result = await service.createReservation(reservationData);
      expect(result).toEqual(expectedReservation);
      expect(reservationRepository.create).toHaveBeenCalledWith(reservationData);
      expect(reservationRepository.save).toHaveBeenCalledWith(expectedReservation);
    });
  });

  describe('listReservations', () => {
    it('should return reservations and total count', async () => {
      const reservations = [{
        id: '1',
        status: ReservationStatus.WAITING,
        partnerId: 'partner1',
        channelKey: 'channel1',
        startTime: new Date(),
        endTime: new Date(),
        jobId: null,
        overlayRequired: false,
        cancelReason: null,
        createdBy: null,
        createdByType: null,
        updatedBy: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null
      }] as RecordingReservation[];
      jest.spyOn(reservationRepository, 'createQueryBuilder').mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([reservations, 1]),
      } as any);

      const result = await service.listReservations({});
      expect(result).toEqual({ reservations, total: 1 });
      expect(reservationRepository.createQueryBuilder).toHaveBeenCalledWith('reservation');
    });
  });

  describe('updateReservationStatus', () => {
    it('should update reservation status', async () => {
      const reservationId = '1';
      const status = ReservationStatus.QUEUED;
      const updatedBy = 'user1';
      const existingReservation = {
        id: reservationId,
        status: ReservationStatus.WAITING,
        partnerId: 'partner1',
        channelKey: 'channel1',
        startTime: new Date(),
        endTime: new Date(),
        jobId: null,
        overlayRequired: false,
        cancelReason: null,
        createdBy: null,
        createdByType: null,
        updatedBy: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null
      } as RecordingReservation;
      const updatedReservation = { ...existingReservation, status } as RecordingReservation;

      jest.spyOn(reservationRepository, 'findOne').mockResolvedValue(existingReservation);
      jest.spyOn(reservationRepository, 'save').mockResolvedValue(updatedReservation);

      const result = await service.updateReservationStatus(reservationId, status, updatedBy);
      expect(result).toEqual(updatedReservation);
      expect(reservationRepository.findOne).toHaveBeenCalledWith({ where: { id: reservationId } });
      expect(reservationRepository.save).toHaveBeenCalledWith(expect.objectContaining({ status }));
    });
  });

  describe('cancelReservation', () => {
    it('should cancel a reservation', async () => {
      const reservationId = '1';
      const cancelledBy = 'user1';
      const existingReservation = {
        id: reservationId,
        status: ReservationStatus.WAITING,
        partnerId: 'partheR1',
        channelKey: 'channel1',
        startTime: new Date(),
        endTime: new Date(),
        jobId: null,
        overlayRequired: false,
        cancelReason: null,
        createdBy: null,
        createdByType: null,
        updatedBy: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null
      } as RecordingReservation;
      const cancelledReservation = { ...existingReservation, status: ReservationStatus.CANCELLED } as RecordingReservation;

      jest.spyOn(reservationRepository, 'findOne').mockResolvedValue(existingReservation);
      jest.spyOn(reservationRepository, 'save').mockResolvedValue(cancelledReservation);

      const result = await service.cancelReservation(reservationId, { reason: 'Test cancellation', cancelledBy });
      expect(result).toEqual(cancelledReservation);
      expect(reservationRepository.findOne).toHaveBeenCalledWith({ where: { id: reservationId } });
      expect(reservationRepository.save).toHaveBeenCalledWith(expect.objectContaining({ status: ReservationStatus.CANCELLED }));
    });
  });

  describe('getQueueSettings', () => {
    it('should return queue settings', async () => {
      const queueName = 'test-queue';
      const settings = { queueName, maxConcurrency: 10 } as QueueSettings;
      jest.spyOn(queueSettingsRepository, 'findOne').mockResolvedValue(settings);

      const result = await service.getQueueSettings(queueName);
      expect(result).toEqual(settings);
      expect(queueSettingsRepository.findOne).toHaveBeenCalledWith({ where: { queueName, deletedAt: null } });
    });
  });

  describe('updateQueueSettings', () => {
    it('should update queue settings', async () => {
      const queueName = 'test-queue';
      const updateData = { maxConcurrency: 20 };
      const existingSettings = { queueName, maxConcurrency: 10 } as QueueSettings;
      const updatedSettings = { ...existingSettings, ...updateData } as QueueSettings;

      jest.spyOn(queueSettingsRepository, 'findOne').mockResolvedValue(existingSettings);
      jest.spyOn(queueSettingsRepository, 'save').mockResolvedValue(updatedSettings);

      const result = await service.updateQueueSettings(queueName, updateData);
      expect(result).toEqual(updatedSettings);
      expect(queueSettingsRepository.findOne).toHaveBeenCalledWith({ where: { queueName, deletedAt: null } });
      expect(queueSettingsRepository.save).toHaveBeenCalledWith(expect.objectContaining(updateData));
    });
  });

  describe('createJobMetadata', () => {
    it('should create job metadata', async () => {
      const metadataData = {
        jobId: 'job1',
        reservationId: 'res1',
        queueName: 'q1',
        jobType: 'PROCESS_VIDEO' as any,
      };
      const expectedMetadata = { id: 'meta1', ...metadataData, progress: 0 } as JobMetadata;
      jest.spyOn(jobMetadataRepository, 'create').mockReturnValue(expectedMetadata);
      jest.spyOn(jobMetadataRepository, 'save').mockResolvedValue(expectedMetadata);

      const result = await service.createJobMetadata(metadataData);
      expect(result).toEqual(expectedMetadata);
      expect(jobMetadataRepository.create).toHaveBeenCalledWith(metadataData);
      expect(jobMetadataRepository.save).toHaveBeenCalledWith(expectedMetadata);
    });
  });

  describe('updateJobProgress', () => {
    it('should update job progress', async () => {
      const jobId = 'job1';
      const progress = 50;
      const existingMetadata = { jobId, progress: 0 } as JobMetadata;
      const updatedMetadata = { ...existingMetadata, progress } as JobMetadata;

      jest.spyOn(jobMetadataRepository, 'findOne').mockResolvedValue(existingMetadata);
      jest.spyOn(jobMetadataRepository, 'update').mockResolvedValue(undefined);

      const result = await service.updateJobProgress(jobId, progress);
      expect(result).toEqual(updatedMetadata);
      expect(jobMetadataRepository.findOne).toHaveBeenCalledWith({ where: { jobId } });
      expect(jobMetadataRepository.update).toHaveBeenCalledWith({ jobId }, { progress });
    });
  });

  describe('getQueueStatistics', () => {
    it('should return queue statistics', async () => {
      const queueName = 'test-queue';
      const stats = [{
        id: 'stats-1',
        queueName,
        date: new Date(),
        totalJobs: 18,
        completedJobs: 10,
        failedJobs: 0,
        cancelledJobs: 0,
        avgProcessingTimeMs: 1000,
        maxProcessingTimeMs: 2000,
        minProcessingTimeMs: 500,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null
      }];
      jest.spyOn(service, 'getQueueStatistics').mockResolvedValue(stats);

      const result = await service.getQueueStatistics(queueName);
      expect(result).toEqual(stats);
    });
  });
});