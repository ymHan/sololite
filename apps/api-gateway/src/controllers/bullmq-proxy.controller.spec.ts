import { Test, TestingModule } from '@nestjs/testing';
import { BullMQProxyController } from '../controllers/bullmq-proxy.controller';
import { ServiceRegistryService } from '../services/service-registry.service';

describe('BullMQProxyController', () => {
  let controller: BullMQProxyController;
  let serviceRegistry: ServiceRegistryService;

  const mockServiceRegistry = {
    getService: jest.fn(),
    checkServiceHealth: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BullMQProxyController],
      providers: [
        {
          provide: ServiceRegistryService,
          useValue: mockServiceRegistry,
        },
      ],
    }).compile();

    controller = module.get<BullMQProxyController>(BullMQProxyController);
    serviceRegistry = module.get<ServiceRegistryService>(ServiceRegistryService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('createChannel', () => {
    it('should create a channel', async () => {
      const createChannelDto = { partnerId: 'partner1', channelKey: 'ch1', name: 'Channel 1' };
      const expectedResult = { id: '1', ...createChannelDto };
      
      mockServiceRegistry.getService.mockReturnValue({ url: 'http://bullmq-service', status: 'healthy' });
      mockServiceRegistry.checkServiceHealth.mockResolvedValue(true);
      
      // Mock fetch
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(expectedResult),
      });

      const result = await controller.createChannel(createChannelDto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('getChannels', () => {
    it('should return channels', async () => {
      const expectedResult = [{ id: '1', name: 'Channel 1' }];
      
      mockServiceRegistry.getService.mockReturnValue({ url: 'http://bullmq-service', status: 'healthy' });
      mockServiceRegistry.checkServiceHealth.mockResolvedValue(true);
      
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(expectedResult),
      });

      const result = await controller.getChannels('partner1');
      expect(result).toEqual(expectedResult);
    });
  });

  describe('createReservation', () => {
    it('should create a reservation', async () => {
      const createReservationDto = { channelId: 'ch1', startTime: '2024-01-01', endTime: '2024-01-02' };
      const expectedResult = { id: '1', ...createReservationDto };
      
      mockServiceRegistry.getService.mockReturnValue({ url: 'http://bullmq-service', status: 'healthy' });
      mockServiceRegistry.checkServiceHealth.mockResolvedValue(true);
      
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(expectedResult),
      });

      const result = await controller.createReservation(createReservationDto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('getReservations', () => {
    it('should return reservations', async () => {
      const expectedResult = [{ id: '1', channelId: 'ch1' }];
      
      mockServiceRegistry.getService.mockReturnValue({ url: 'http://bullmq-service', status: 'healthy' });
      mockServiceRegistry.checkServiceHealth.mockResolvedValue(true);
      
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(expectedResult),
      });

      const result = await controller.getReservations('ch1', 'WAITING');
      expect(result).toEqual(expectedResult);
    });
  });

  describe('getQueueStats', () => {
    it('should return queue stats', async () => {
      const queueName = 'test-queue';
      const expectedResult = { waiting: 5, active: 2, completed: 10 };
      
      mockServiceRegistry.getService.mockReturnValue({ url: 'http://bullmq-service', status: 'healthy' });
      mockServiceRegistry.checkServiceHealth.mockResolvedValue(true);
      
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(expectedResult),
      });

      const result = await controller.getQueueStats(queueName);
      expect(result).toEqual(expectedResult);
    });
  });
});
