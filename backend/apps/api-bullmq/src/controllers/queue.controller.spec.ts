import { Test, TestingModule } from '@nestjs/testing';
import { QueueController } from './queue.controller';
import { ReservationService } from '../services/reservation.service';
import { ChannelService } from '../services/channel.service';
import { ReservationStatus } from '@libs/entities/bullmq-service';

describe('QueueController', () => {
  let controller: QueueController;
  let reservationService: ReservationService;
  let channelService: ChannelService;

  const mockReservationService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    cancel: jest.fn(),
    getLogs: jest.fn(),
    getQueueStatus: jest.fn(),
  };

  const mockChannelService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findByKey: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    getChannelStats: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QueueController],
      providers: [
        {
          provide: ReservationService,
          useValue: mockReservationService,
        },
        {
          provide: ChannelService,
          useValue: mockChannelService,
        },
      ],
    }).compile();

    controller = module.get<QueueController>(QueueController);
    reservationService = module.get<ReservationService>(ReservationService);
    channelService = module.get<ChannelService>(ChannelService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createChannel', () => {
    it('should create a channel successfully', async () => {
      const createChannelDto = {
        partnerId: 'partner-1',
        channelKey: 'channel-1',
        name: 'Test Channel',
        isActive: true,
      };

      const mockChannel = {
        id: 'channel-1',
        ...createChannelDto,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockChannelService.create.mockResolvedValue(mockChannel);

      const result = await controller.createChannel(createChannelDto);

      expect(result).toEqual({
        success: true,
        data: mockChannel,
        message: '채널이 성공적으로 생성되었습니다.',
      });
      expect(mockChannelService.create).toHaveBeenCalledWith(createChannelDto);
    });
  });

  describe('getChannels', () => {
    it('should return channels list', async () => {
      const mockChannels = [
        {
          id: 'channel-1',
          partnerId: 'partner-1',
          channelKey: 'channel-1',
          name: 'Channel 1',
        },
        {
          id: 'channel-2',
          partnerId: 'partner-2',
          channelKey: 'channel-2',
          name: 'Channel 2',
        },
      ];

      mockChannelService.findAll.mockResolvedValue(mockChannels);

      const result = await controller.getChannels('partner-1', '0', '10');

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockChannels);
      expect(mockChannelService.findAll).toHaveBeenCalledWith('partner-1');
    });
  });

  describe('getChannel', () => {
    it('should return channel details', async () => {
      const mockChannel = {
        id: 'channel-1',
        channelKey: 'channel-1',
        name: 'Test Channel',
        partnerId: 'partner-1',
      };

      mockChannelService.findByKey.mockResolvedValue(mockChannel);

      const result = await controller.getChannel('channel-1');

      expect(result).toEqual({
        success: true,
        data: mockChannel,
        message: '채널 정보를 성공적으로 조회했습니다.',
      });
      expect(mockChannelService.findByKey).toHaveBeenCalledWith('channel-1');
    });
  });

  describe('createReservation', () => {
    it('should create a reservation successfully', async () => {
      const createReservationDto = {
        partnerId: 'partner-1',
        channelKey: 'channel-1',
        startTime: '2024-01-01T10:00:00Z',
        endTime: '2024-01-01T11:00:00Z',
        overlayRequired: true,
      };

      const mockReservation = {
        id: 'reservation-1',
        ...createReservationDto,
        startTime: new Date(createReservationDto.startTime),
        endTime: new Date(createReservationDto.endTime),
        status: ReservationStatus.WAITING,
      };

      mockReservationService.create.mockResolvedValue(mockReservation);

      const result = await controller.createReservation(createReservationDto);

      expect(result).toEqual({
        success: true,
        data: mockReservation,
        message: '녹화 예약이 성공적으로 생성되었습니다.',
      });
      expect(mockReservationService.create).toHaveBeenCalledWith(createReservationDto);
    });
  });

  describe('getReservations', () => {
    it('should return reservations list', async () => {
      const mockReservations = [
        {
          id: 'reservation-1',
          partnerId: 'partner-1',
          channelKey: 'channel-1',
          status: ReservationStatus.WAITING,
        },
        {
          id: 'reservation-2',
          partnerId: 'partner-1',
          channelKey: 'channel-2',
          status: ReservationStatus.PROCESSING,
        },
      ];

      mockReservationService.findAll.mockResolvedValue(mockReservations);

      const result = await controller.getReservations(
        'partner-1',
        ReservationStatus.WAITING,
        'channel-1',
        '0',
        '10',
      );

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockReservations);
      expect(mockReservationService.findAll).toHaveBeenCalledWith({
        partnerId: 'partner-1',
        status: ReservationStatus.WAITING,
        channelKey: 'channel-1',
      });
    });
  });

  describe('getReservation', () => {
    it('should return reservation details', async () => {
      const mockReservation = {
        id: 'reservation-1',
        partnerId: 'partner-1',
        channelKey: 'channel-1',
        status: ReservationStatus.WAITING,
      };

      mockReservationService.findById.mockResolvedValue(mockReservation);

      const result = await controller.getReservation('reservation-1');

      expect(result).toEqual({
        success: true,
        data: mockReservation,
        message: '예약 정보를 성공적으로 조회했습니다.',
      });
      expect(mockReservationService.findById).toHaveBeenCalledWith('reservation-1');
    });
  });

  describe('updateReservation', () => {
    it('should update reservation successfully', async () => {
      const updateData = {
        status: ReservationStatus.PROCESSING,
        updatedBy: 'user-1',
      };

      const mockUpdatedReservation = {
        id: 'reservation-1',
        status: ReservationStatus.PROCESSING,
        updatedBy: 'user-1',
      };

      mockReservationService.update.mockResolvedValue(mockUpdatedReservation);

      const result = await controller.updateReservation('reservation-1', updateData);

      expect(result).toEqual({
        success: true,
        data: mockUpdatedReservation,
        message: '예약이 성공적으로 수정되었습니다.',
      });
      expect(mockReservationService.update).toHaveBeenCalledWith('reservation-1', updateData);
    });
  });

  describe('cancelReservation', () => {
    it('should cancel reservation successfully', async () => {
      const cancelData = {
        reason: 'User requested cancellation',
        updatedBy: 'user-1',
      };

      const mockCancelledReservation = {
        id: 'reservation-1',
        status: ReservationStatus.CANCELLED,
        cancelReason: 'User requested cancellation',
      };

      mockReservationService.cancel.mockResolvedValue(mockCancelledReservation);

      const result = await controller.cancelReservation(
        'reservation-1',
        cancelData.reason,
        cancelData.updatedBy,
      );

      expect(result).toEqual({
        success: true,
        data: mockCancelledReservation,
        message: '예약이 성공적으로 취소되었습니다.',
      });
      expect(mockReservationService.cancel).toHaveBeenCalledWith(
        'reservation-1',
        cancelData.reason,
        cancelData.updatedBy,
      );
    });
  });

  describe('getReservationLogs', () => {
    it('should return reservation logs', async () => {
      const mockLogs = [
        {
          id: 'log-1',
          reservationId: 'reservation-1',
          status: ReservationStatus.WAITING,
          message: 'Reservation created',
        },
        {
          id: 'log-2',
          reservationId: 'reservation-1',
          status: ReservationStatus.PROCESSING,
          message: 'Recording started',
        },
      ];

      mockReservationService.getLogs.mockResolvedValue(mockLogs);

      const result = await controller.getReservationLogs('reservation-1');

      expect(result).toEqual({
        success: true,
        data: mockLogs,
        message: '예약 로그를 성공적으로 조회했습니다.',
      });
      expect(mockReservationService.getLogs).toHaveBeenCalledWith('reservation-1');
    });
  });

  describe('getQueueStatus', () => {
    it('should return queue status', async () => {
      const mockQueueStatus = {
        reservations: [
          { status: ReservationStatus.WAITING, count: '5' },
          { status: ReservationStatus.PROCESSING, count: '2' },
        ],
        queue: {
          waiting: 5,
          processing: 2,
          completed: 10,
        },
        timestamp: '2024-01-01T10:00:00Z',
      };

      mockReservationService.getQueueStatus.mockResolvedValue(mockQueueStatus);

      const result = await controller.getQueueStatus();

      expect(result).toEqual({
        success: true,
        data: mockQueueStatus,
        message: '큐 상태를 성공적으로 조회했습니다.',
      });
      expect(mockReservationService.getQueueStatus).toHaveBeenCalled();
    });
  });
});
