import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException, ConflictException } from '@nestjs/common';

import { StreamProfileService } from './stream-profile.service';
import { StreamProfile } from '@libs/entities/camera-service';
import { CreateStreamProfileDto, UpdateStreamProfileDto } from '../dto/stream-profile.dto';

describe('StreamProfileService', () => {
  let service: StreamProfileService;
  let repository: Repository<StreamProfile>;

  const mockRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StreamProfileService,
        {
          provide: getRepositoryToken(StreamProfile),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<StreamProfileService>(StreamProfileService);
    repository = module.get<Repository<StreamProfile>>(getRepositoryToken(StreamProfile));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new stream profile successfully', async () => {
      const createStreamProfileDto: CreateStreamProfileDto = {
        device_id: 'device-123',
        role: 'main',
        resolution: '1920x1080',
        frameRate: 30,
        bitrate: 4000,
        codec: 'H.264',
        quality: 'high',
      };

      const mockStreamProfile = {
        id: 'uuid-123',
        deviceId: 'device-123',
        role: 'main',
        resolution: '1920x1080',
        frameRate: 30,
        bitrate: 4000,
        codec: 'H.264',
        quality: 'high',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockReturnValue(mockStreamProfile);
      mockRepository.save.mockResolvedValue(mockStreamProfile);

      const result = await service.create(createStreamProfileDto);

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { 
          deviceId: 'device-123', 
          role: 'main', 
          deletedAt: null 
        },
      });
      expect(mockRepository.create).toHaveBeenCalledWith(createStreamProfileDto);
      expect(mockRepository.save).toHaveBeenCalledWith(mockStreamProfile);
      expect(result).toEqual(mockStreamProfile);
    });

    it('should throw ConflictException if stream profile already exists for device and role', async () => {
      const createStreamProfileDto: CreateStreamProfileDto = {
        device_id: 'device-123',
        role: 'main',
        resolution: '1920x1080',
        frameRate: 30,
        bitrate: 4000,
        codec: 'H.264',
        quality: 'high',
      };

      mockRepository.findOne.mockResolvedValue({ id: 'existing-id' });

      await expect(service.create(createStreamProfileDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findOne', () => {
    it('should return stream profile if found', async () => {
      const mockStreamProfile = {
        id: 'uuid-123',
        deviceId: 'device-123',
        role: 'main',
        resolution: '1920x1080',
        frameRate: 30,
        bitrate: 4000,
        codec: 'H.264',
        quality: 'high',
      };

      mockRepository.findOne.mockResolvedValue(mockStreamProfile);

      const result = await service.findOne('uuid-123');

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'uuid-123', deletedAt: null },
        relations: ['device'],
      });
      expect(result).toEqual(mockStreamProfile);
    });

    it('should throw NotFoundException if stream profile not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByDevice', () => {
    it('should return stream profiles for device', async () => {
      const mockStreamProfiles = [
        {
          id: 'uuid-123',
          deviceId: 'device-123',
          role: 'main',
          resolution: '1920x1080',
          frameRate: 30,
          bitrate: 4000,
          codec: 'H.264',
          quality: 'high',
        },
        {
          id: 'uuid-456',
          deviceId: 'device-123',
          role: 'sub1',
          resolution: '640x480',
          frameRate: 15,
          bitrate: 1000,
          codec: 'H.264',
          quality: 'medium',
        },
      ];

      mockRepository.find.mockResolvedValue(mockStreamProfiles);

      const result = await service.findByDevice('device-123');

      expect(mockRepository.find).toHaveBeenCalledWith({
        where: { deviceId: 'device-123', deletedAt: null },
        relations: ['device'],
        order: { role: 'ASC' },
      });
      expect(result).toEqual(mockStreamProfiles);
    });
  });

  describe('findByDeviceAndRole', () => {
    it('should return stream profile for device and role', async () => {
      const mockStreamProfile = {
        id: 'uuid-123',
        deviceId: 'device-123',
        role: 'main',
        resolution: '1920x1080',
        frameRate: 30,
        bitrate: 4000,
        codec: 'H.264',
        quality: 'high',
      };

      mockRepository.findOne.mockResolvedValue(mockStreamProfile);

      const result = await service.findByDeviceAndRole('device-123', 'main');

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { 
          deviceId: 'device-123', 
          role: 'main', 
          deletedAt: null 
        },
        relations: ['device'],
      });
      expect(result).toEqual(mockStreamProfile);
    });

    it('should return null if stream profile not found for device and role', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.findByDeviceAndRole('device-123', 'main');

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('should update stream profile successfully', async () => {
      const updateStreamProfileDto: UpdateStreamProfileDto = {
        resolution: '3840x2160',
        frameRate: 60,
        bitrate: 8000,
        quality: 'ultra',
      };

      const mockStreamProfile = {
        id: 'uuid-123',
        deviceId: 'device-123',
        role: 'main',
        resolution: '1920x1080',
        frameRate: 30,
        bitrate: 4000,
        codec: 'H.264',
        quality: 'high',
      };

      const updatedStreamProfile = {
        ...mockStreamProfile,
        resolution: '3840x2160',
        frameRate: 60,
        bitrate: 8000,
        quality: 'ultra',
      };

      mockRepository.findOne.mockResolvedValue(mockStreamProfile);
      mockRepository.save.mockResolvedValue(updatedStreamProfile);

      const result = await service.update('uuid-123', updateStreamProfileDto);

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'uuid-123', deletedAt: null },
        relations: ['device'],
      });
      expect(mockRepository.save).toHaveBeenCalledWith(updatedStreamProfile);
      expect(result).toEqual(updatedStreamProfile);
    });
  });

  describe('remove', () => {
    it('should soft delete stream profile successfully', async () => {
      const mockStreamProfile = {
        id: 'uuid-123',
        deviceId: 'device-123',
        role: 'main',
        resolution: '1920x1080',
        frameRate: 30,
        bitrate: 4000,
        codec: 'H.264',
        quality: 'high',
        deletedAt: null,
      };

      mockRepository.findOne.mockResolvedValue(mockStreamProfile);
      mockRepository.save.mockResolvedValue({
        ...mockStreamProfile,
        deletedAt: new Date(),
      });

      await service.remove('uuid-123');

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'uuid-123', deletedAt: null },
        relations: ['device'],
      });
      expect(mockRepository.save).toHaveBeenCalled();
    });
  });

  describe('getMainProfile', () => {
    it('should return main stream profile for device', async () => {
      const mockStreamProfile = {
        id: 'uuid-123',
        deviceId: 'device-123',
        role: 'main',
        resolution: '1920x1080',
        frameRate: 30,
        bitrate: 4000,
        codec: 'H.264',
        quality: 'high',
      };

      jest.spyOn(service, 'findByDeviceAndRole').mockResolvedValue(mockStreamProfile);

      const result = await service.getMainProfile('device-123');

      expect(service.findByDeviceAndRole).toHaveBeenCalledWith('device-123', 'main');
      expect(result).toEqual(mockStreamProfile);
    });

    it('should return null if no main profile found', async () => {
      jest.spyOn(service, 'findByDeviceAndRole').mockResolvedValue(null);

      const result = await service.getMainProfile('device-123');

      expect(result).toBeNull();
    });
  });

  describe('getSubProfiles', () => {
    it('should return sub stream profiles for device', async () => {
      const mockStreamProfiles = [
        {
          id: 'uuid-456',
          deviceId: 'device-123',
          role: 'sub1',
          resolution: '640x480',
          frameRate: 15,
          bitrate: 1000,
          codec: 'H.264',
          quality: 'medium',
        },
        {
          id: 'uuid-789',
          deviceId: 'device-123',
          role: 'sub2',
          resolution: '320x240',
          frameRate: 10,
          bitrate: 500,
          codec: 'H.264',
          quality: 'low',
        },
      ];

      mockRepository.find.mockResolvedValue(mockStreamProfiles);

      const result = await service.getSubProfiles('device-123');

      expect(mockRepository.find).toHaveBeenCalledWith({
        where: { 
          deviceId: 'device-123', 
          role: 'sub1', 
          deletedAt: null 
        },
        relations: ['device'],
        order: { role: 'ASC' },
      });
      expect(result).toEqual(mockStreamProfiles);
    });
  });

  describe('findAll', () => {
    it('should return stream profiles with pagination', async () => {
      const mockStreamProfiles = [
        {
          id: 'uuid-123',
          deviceId: 'device-123',
          role: 'main',
          resolution: '1920x1080',
          frameRate: 30,
          bitrate: 4000,
          codec: 'H.264',
          quality: 'high',
        },
      ];

      mockRepository.find.mockResolvedValue(mockStreamProfiles);

      const result = await service.findAll({
        device_id: 'device-123',
        page: 1,
        pageSize: 10,
      });

      expect(mockRepository.find).toHaveBeenCalledWith({
        where: { deviceId: 'device-123', deletedAt: null },
        relations: ['device'],
        skip: 0,
        take: 10,
        order: { role: 'ASC' },
      });
      expect(result).toEqual(mockStreamProfiles);
    });
  });
});
