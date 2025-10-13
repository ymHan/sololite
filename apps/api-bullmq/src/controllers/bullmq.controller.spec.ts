import { Test, TestingModule } from '@nestjs/testing';
import { BullMQController } from './bullmq.controller';
import { BullMQService } from '../services/bullmq.service';
import { QueueManagerService } from '../services/queue-manager.service';
import { ReservationStatus } from '@libs/entities/bullmq-service';

describe('BullMQController', () => {
  let controller: BullMQController;
  let service: BullMQService;
  let queueManagerService: QueueManagerService;

  const mockBullMQService = {
    createChannel: jest.fn(),
    listChannels: jest.fn(),
    createReservation: jest.fn(),
    listReservations: jest.fn(),
    updateReservationStatus: jest.fn(),
    cancelReservation: jest.fn(),
    getQueueSettings: jest.fn(),
    updateQueueSettings: jest.fn(),
    getQueueStatistics: jest.fn(),
  };

  const mockQueueManagerService = {
    addJob: jest.fn(),
    getJobStatus: jest.fn(),
    removeJob: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BullMQController],
      providers: [
        {
          provide: BullMQService,
          useValue: mockBullMQService,
        },
        {
          provide: QueueManagerService,
          useValue: mockQueueManagerService,
        },
      ],
    }).compile();

    controller = module.get<BullMQController>(BullMQController);
    service = module.get<BullMQService>(BullMQService);
    queueManagerService = module.get<QueueManagerService>(QueueManagerService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createChannel', () => {
    it('should create a new recording channel', async () => {
      const createChannelDto = {
        partnerId: 'partner123',
        channelKey: 'channel-key-123',
        name: 'Test Channel',
      };

      const expectedResponse = {
        id: 'channel123',
        ...createChannelDto,
        status: 'ACTIVE',
        createdAt: new Date(),
      };

      mockBullMQService.createChannel.mockResolvedValue(expectedResponse);

      const result = await controller.createChannel(createChannelDto);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(expectedResponse);
      expect(mockBullMQService.createChannel).toHaveBeenCalledWith(createChannelDto);
    });
  });

  describe('listChannels', () => {
    it('should return paginated list of channels', async () => {
      const listChannelsDto = { partnerId: 'partner123', page: '1', limit: '10' };
      const expectedResponse = {
        channels: [
          { id: 'channel1', name: 'Channel 1', status: 'ACTIVE' },
          { id: 'channel2', name: 'Channel 2', status: 'ACTIVE' },
        ],
        total: 2,
      };

      mockBullMQService.listChannels.mockResolvedValue(expectedResponse);

      const result = await controller.listChannels(listChannelsDto);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(mockBullMQService.listChannels).toHaveBeenCalled();
    });
  });

  describe('createReservation', () => {
    it('should create a new recording reservation', async () => {
      const createReservationDto = {
        partnerId: 'partner123',
        channelKey: 'channel-key-123',
        startTime: new Date().toISOString(),
        endTime: new Date().toISOString(),
        overlayRequired: false,
      };

      const expectedResponse = {
        id: 'reservation123',
        ...createReservationDto,
        status: 'SCHEDULED',
        createdAt: new Date(),
      };

      mockBullMQService.createReservation.mockResolvedValue(expectedResponse);

      const result = await controller.createReservation(createReservationDto);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(expectedResponse);
      expect(mockBullMQService.createReservation).toHaveBeenCalledWith(
        expect.objectContaining({
          partnerId: createReservationDto.partnerId,
          channelKey: createReservationDto.channelKey,
        })
      );
    });
  });

  describe('listReservations', () => {
    it('should return paginated list of reservations', async () => {
      const listReservationsDto = { partnerId: 'partner123', page: '1', limit: '10' };
      const expectedResponse = {
        reservations: [
          { id: 'reservation1', status: 'SCHEDULED' },
          { id: 'reservation2', status: 'SCHEDULED' },
        ],
        total: 2,
      };

      mockBullMQService.listReservations.mockResolvedValue(expectedResponse);

      const result = await controller.listReservations(listReservationsDto);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(mockBullMQService.listReservations).toHaveBeenCalled();
    });
  });

  describe('updateReservationStatus', () => {
    it('should update reservation status', async () => {
      const reservationId = 'reservation123';
      const updateStatusDto = { status: ReservationStatus.COMPLETED };
      const expectedResponse = {
        id: reservationId,
        ...updateStatusDto,
        updatedAt: new Date(),
      };

      mockBullMQService.updateReservationStatus.mockResolvedValue(expectedResponse);

      const result = await controller.updateReservationStatus(reservationId, updateStatusDto);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(expectedResponse);
      expect(mockBullMQService.updateReservationStatus).toHaveBeenCalledWith(reservationId, updateStatusDto.status, undefined);
    });
  });

  describe('cancelReservation', () => {
    it('should cancel reservation', async () => {
      const reservationId = 'reservation123';
      const expectedResponse = { message: 'Reservation cancelled successfully' };

      mockBullMQService.cancelReservation.mockResolvedValue(expectedResponse);

      const result = await controller.cancelReservation(reservationId, { reason: 'Test cancellation', cancelledBy: 'test-user' });

      expect(result.success).toBe(true);
      expect(mockBullMQService.cancelReservation).toHaveBeenCalledWith(
        reservationId,
        expect.objectContaining({
          reason: 'Test cancellation',
          cancelledBy: 'test-user',
        })
      );
    });
  });

  describe('getQueueSettings', () => {
    it('should return queue settings', async () => {
      const queueName = 'test-queue';
      const expectedResponse = {
        queueName,
        concurrency: 5,
        retryAttempts: 3,
        retryDelay: 1000,
      };

      mockBullMQService.getQueueSettings.mockResolvedValue(expectedResponse);

      const result = await controller.getQueueSettings(queueName);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(expectedResponse);
      expect(mockBullMQService.getQueueSettings).toHaveBeenCalledWith(queueName);
    });
  });

  describe('updateQueueSettings', () => {
    it('should update queue settings', async () => {
      const queueName = 'test-queue';
      const updateSettingsDto = {
        concurrency: 10,
        retryAttempts: 5,
        retryDelay: 2000,
      };

      const expectedResponse = {
        queueName,
        ...updateSettingsDto,
        updatedAt: new Date(),
      };

      mockBullMQService.updateQueueSettings.mockResolvedValue(expectedResponse);

      const result = await controller.updateQueueSettings(queueName, updateSettingsDto);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(expectedResponse);
      expect(mockBullMQService.updateQueueSettings).toHaveBeenCalledWith(queueName, updateSettingsDto);
    });
  });

  describe('getQueueStatistics', () => {
    it('should return queue statistics', async () => {
      const queueName = 'test-queue';
      const expectedResponse = {
        waiting: 5,
        active: 2,
        completed: 100,
        failed: 3,
        delayed: 1,
      };

      mockBullMQService.getQueueStatistics.mockResolvedValue(expectedResponse);

      const result = await controller.getQueueStatistics(queueName, {});

      expect(result.success).toBe(true);
      expect(result.data).toEqual(expectedResponse);
      expect(mockBullMQService.getQueueStatistics).toHaveBeenCalled();
    });
  });
});
