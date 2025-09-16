import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { ChannelService } from './channel.service';
import { Channel } from '@libs/entities/bullmq-service';

describe('ChannelService', () => {
  let service: ChannelService;
  let channelRepository: Repository<Channel>;

  const mockChannelRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    createQueryBuilder: jest.fn(),
    softDelete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChannelService,
        {
          provide: getRepositoryToken(Channel),
          useValue: mockChannelRepository,
        },
      ],
    }).compile();

    service = module.get<ChannelService>(ChannelService);
    channelRepository = module.get<Repository<Channel>>(getRepositoryToken(Channel));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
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

      mockChannelRepository.findOne.mockResolvedValue(null);
      mockChannelRepository.create.mockReturnValue(mockChannel);
      mockChannelRepository.save.mockResolvedValue(mockChannel);

      const result = await service.create(createChannelDto);

      expect(result).toEqual(mockChannel);
      expect(mockChannelRepository.create).toHaveBeenCalledWith(createChannelDto);
      expect(mockChannelRepository.save).toHaveBeenCalledWith(mockChannel);
    });

    it('should throw ConflictException when channel key already exists', async () => {
      const createChannelDto = {
        partnerId: 'partner-1',
        channelKey: 'channel-1',
        name: 'Test Channel',
      };

      const existingChannel = {
        id: 'existing-channel',
        channelKey: 'channel-1',
        deletedAt: null,
      };

      mockChannelRepository.findOne.mockResolvedValue(existingChannel);

      await expect(service.create(createChannelDto)).rejects.toThrow(ConflictException);
      expect(mockChannelRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return all channels when no partnerId filter', async () => {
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

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(mockChannels),
      };

      mockChannelRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.findAll();

      expect(result).toEqual(mockChannels);
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('channel.deletedAt IS NULL');
    });

    it('should return filtered channels when partnerId is provided', async () => {
      const partnerId = 'partner-1';
      const mockChannels = [
        {
          id: 'channel-1',
          partnerId: 'partner-1',
          channelKey: 'channel-1',
          name: 'Channel 1',
        },
      ];

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(mockChannels),
      };

      mockChannelRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.findAll(partnerId);

      expect(result).toEqual(mockChannels);
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('channel.partnerId = :partnerId', {
        partnerId,
      });
    });
  });

  describe('findByKey', () => {
    it('should return channel when found', async () => {
      const mockChannel = {
        id: 'channel-1',
        channelKey: 'channel-1',
        name: 'Test Channel',
        deletedAt: null,
      };

      mockChannelRepository.findOne.mockResolvedValue(mockChannel);

      const result = await service.findByKey('channel-1');

      expect(result).toEqual(mockChannel);
      expect(mockChannelRepository.findOne).toHaveBeenCalledWith({
        where: { channelKey: 'channel-1', deletedAt: null },
        relations: ['reservations'],
      });
    });

    it('should throw NotFoundException when channel not found', async () => {
      mockChannelRepository.findOne.mockResolvedValue(null);

      await expect(service.findByKey('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update channel successfully', async () => {
      const existingChannel = {
        id: 'channel-1',
        channelKey: 'channel-1',
        name: 'Old Name',
      };

      const updateData = {
        name: 'New Name',
        isActive: false,
      };

      const updatedChannel = {
        ...existingChannel,
        ...updateData,
      };

      mockChannelRepository.findOne.mockResolvedValue(existingChannel);
      mockChannelRepository.save.mockResolvedValue(updatedChannel);

      const result = await service.update('channel-1', updateData);

      expect(result).toEqual(updatedChannel);
      expect(mockChannelRepository.save).toHaveBeenCalledWith({
        ...existingChannel,
        ...updateData,
      });
    });
  });

  describe('delete', () => {
    it('should soft delete channel successfully', async () => {
      const existingChannel = {
        id: 'channel-1',
        channelKey: 'channel-1',
      };

      mockChannelRepository.findOne.mockResolvedValue(existingChannel);
      mockChannelRepository.softDelete.mockResolvedValue({ affected: 1 });

      await service.delete('channel-1');

      expect(mockChannelRepository.softDelete).toHaveBeenCalledWith('channel-1');
    });
  });

  describe('getChannelStats', () => {
    it('should return channel statistics', async () => {
      const mockStats = {
        channel: {
          id: 'channel-1',
          channelKey: 'channel-1',
        },
        stats: {
          total: 0,
          completed: 0,
          failed: 0,
          active: 0,
        },
      };

      const mockQueryBuilder = {
        leftJoin: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue(mockStats),
      };

      mockChannelRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.getChannelStats('channel-1');

      expect(result).toEqual(mockStats);
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('channel.channelKey = :channelKey', {
        channelKey: 'channel-1',
      });
    });
  });
});
