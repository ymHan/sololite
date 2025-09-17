import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException, ConflictException } from '@nestjs/common';

import { DeviceService } from './device.service';
import { Device } from '@libs/entities/camera-service';
import { CreateDeviceDto, UpdateDeviceDto } from '../dto/device.dto';

describe('DeviceService', () => {
  let service: DeviceService;
  let repository: Repository<Device>;

  const mockRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeviceService,
        {
          provide: getRepositoryToken(Device),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<DeviceService>(DeviceService);
    repository = module.get<Repository<Device>>(getRepositoryToken(Device));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new device successfully', async () => {
      const createDeviceDto: CreateDeviceDto = {
        modelCode: 'CAM-001',
        serialNumber: 'SN123456789',
        partnerId: 'partner-123',
        location: 'Building A, Floor 1',
        firmwareVersion: '1.0.0',
        status: 'active',
        tags: ['entrance', 'high-traffic'],
      };

      const mockDevice = {
        id: 'uuid-123',
        modelCode: 'CAM-001',
        serialNumber: 'SN123456789',
        partnerId: 'partner-123',
        location: 'Building A, Floor 1',
        firmwareVersion: '1.0.0',
        status: 'active',
        tags: ['entrance', 'high-traffic'],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockReturnValue(mockDevice);
      mockRepository.save.mockResolvedValue(mockDevice);

      const result = await service.create(createDeviceDto);

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { serialNumber: 'SN123456789', deletedAt: null },
      });
      expect(mockRepository.create).toHaveBeenCalledWith(createDeviceDto);
      expect(mockRepository.save).toHaveBeenCalledWith(mockDevice);
      expect(result).toEqual(mockDevice);
    });

    it('should throw ConflictException if serial number already exists', async () => {
      const createDeviceDto: CreateDeviceDto = {
        modelCode: 'CAM-001',
        serialNumber: 'EXISTING-SN',
        partnerId: 'partner-123',
        location: 'Building A, Floor 1',
        firmwareVersion: '1.0.0',
        status: 'active',
        tags: ['entrance'],
      };

      mockRepository.findOne.mockResolvedValue({ id: 'existing-id' });

      await expect(service.create(createDeviceDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findOne', () => {
    it('should return device if found', async () => {
      const mockDevice = {
        id: 'uuid-123',
        modelCode: 'CAM-001',
        serialNumber: 'SN123456789',
        partnerId: 'partner-123',
        location: 'Building A, Floor 1',
        status: 'active',
      };

      mockRepository.findOne.mockResolvedValue(mockDevice);

      const result = await service.findOne('uuid-123');

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'uuid-123', deletedAt: null },
        relations: ['model'],
      });
      expect(result).toEqual(mockDevice);
    });

    it('should throw NotFoundException if device not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findBySerialNumber', () => {
    it('should return device if found by serial number', async () => {
      const mockDevice = {
        id: 'uuid-123',
        modelCode: 'CAM-001',
        serialNumber: 'SN123456789',
        partnerId: 'partner-123',
      };

      mockRepository.findOne.mockResolvedValue(mockDevice);

      const result = await service.findBySerialNumber('SN123456789');

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { serialNumber: 'SN123456789', deletedAt: null },
        relations: ['model'],
      });
      expect(result).toEqual(mockDevice);
    });

    it('should return null if device not found by serial number', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.findBySerialNumber('NON-EXISTENT');

      expect(result).toBeNull();
    });
  });

  describe('findByPartner', () => {
    it('should return devices for partner', async () => {
      const mockDevices = [
        {
          id: 'uuid-123',
          modelCode: 'CAM-001',
          serialNumber: 'SN123456789',
          partnerId: 'partner-123',
        },
        {
          id: 'uuid-456',
          modelCode: 'CAM-002',
          serialNumber: 'SN987654321',
          partnerId: 'partner-123',
        },
      ];

      mockRepository.find.mockResolvedValue(mockDevices);

      const result = await service.findByPartner('partner-123');

      expect(mockRepository.find).toHaveBeenCalledWith({
        where: { partnerId: 'partner-123', deletedAt: null },
        relations: ['model'],
        order: { createdAt: 'DESC' },
      });
      expect(result).toEqual(mockDevices);
    });
  });

  describe('findByModel', () => {
    it('should return devices for model', async () => {
      const mockDevices = [
        {
          id: 'uuid-123',
          modelCode: 'CAM-001',
          serialNumber: 'SN123456789',
        },
        {
          id: 'uuid-456',
          modelCode: 'CAM-001',
          serialNumber: 'SN987654321',
        },
      ];

      mockRepository.find.mockResolvedValue(mockDevices);

      const result = await service.findByModel('CAM-001');

      expect(mockRepository.find).toHaveBeenCalledWith({
        where: { modelCode: 'CAM-001', deletedAt: null },
        relations: ['model'],
        order: { createdAt: 'DESC' },
      });
      expect(result).toEqual(mockDevices);
    });
  });

  describe('update', () => {
    it('should update device successfully', async () => {
      const updateDeviceDto: UpdateDeviceDto = {
        location: 'Building B, Floor 2',
        firmwareVersion: '1.1.0',
        tags: ['updated', 'new-location'],
      };

      const mockDevice = {
        id: 'uuid-123',
        modelCode: 'CAM-001',
        serialNumber: 'SN123456789',
        partnerId: 'partner-123',
        location: 'Building A, Floor 1',
        firmwareVersion: '1.0.0',
        status: 'active',
        tags: ['entrance'],
      };

      const updatedDevice = {
        ...mockDevice,
        location: 'Building B, Floor 2',
        firmwareVersion: '1.1.0',
        tags: ['updated', 'new-location'],
      };

      mockRepository.findOne.mockResolvedValue(mockDevice);
      mockRepository.save.mockResolvedValue(updatedDevice);

      const result = await service.update('uuid-123', updateDeviceDto);

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'uuid-123', deletedAt: null },
        relations: ['model'],
      });
      expect(mockRepository.save).toHaveBeenCalledWith(updatedDevice);
      expect(result).toEqual(updatedDevice);
    });

    it('should throw ConflictException if serial number already exists', async () => {
      const updateDeviceDto: UpdateDeviceDto = {
        serialNumber: 'EXISTING-SN',
      };

      const mockDevice = {
        id: 'uuid-123',
        modelCode: 'CAM-001',
        serialNumber: 'SN123456789',
        partnerId: 'partner-123',
      };

      mockRepository.findOne
        .mockResolvedValueOnce(mockDevice)
        .mockResolvedValueOnce({ id: 'existing-id' });

      await expect(service.update('uuid-123', updateDeviceDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('remove', () => {
    it('should soft delete device successfully', async () => {
      const mockDevice = {
        id: 'uuid-123',
        modelCode: 'CAM-001',
        serialNumber: 'SN123456789',
        partnerId: 'partner-123',
        deletedAt: null,
      };

      mockRepository.findOne.mockResolvedValue(mockDevice);
      mockRepository.save.mockResolvedValue({
        ...mockDevice,
        deletedAt: new Date(),
      });

      await service.remove('uuid-123');

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'uuid-123', deletedAt: null },
        relations: ['model'],
      });
      expect(mockRepository.save).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return devices with pagination', async () => {
      const mockDevices = [
        {
          id: 'uuid-123',
          modelCode: 'CAM-001',
          serialNumber: 'SN123456789',
        },
        {
          id: 'uuid-456',
          modelCode: 'CAM-002',
          serialNumber: 'SN987654321',
        },
      ];

      mockRepository.find.mockResolvedValue(mockDevices);

      const result = await service.findAll({
        page: 1,
        pageSize: 10,
        partner_id: 'partner-123',
      });

      expect(mockRepository.find).toHaveBeenCalledWith({
        where: { partnerId: 'partner-123', deletedAt: null },
        relations: ['model'],
        skip: 0,
        take: 10,
        order: { createdAt: 'DESC' },
      });
      expect(result).toEqual(mockDevices);
    });
  });

  describe('search', () => {
    it('should search devices by query', async () => {
      const mockDevices = [
        {
          id: 'uuid-123',
          modelCode: 'CAM-001',
          serialNumber: 'SN123456789',
          location: 'Building A',
        },
      ];

      mockRepository.find.mockResolvedValue(mockDevices);

      const result = await service.search({
        query: 'Building A',
        page: 1,
        pageSize: 10,
      });

      expect(result).toEqual(mockDevices);
    });
  });

  describe('count', () => {
    it('should return device count', async () => {
      mockRepository.count.mockResolvedValue(42);

      const result = await service.count({ partner_id: 'partner-123' });

      expect(mockRepository.count).toHaveBeenCalledWith({
        where: { partnerId: 'partner-123', deletedAt: null },
      });
      expect(result).toBe(42);
    });
  });

  describe('findByStatus', () => {
    it('should return devices by status', async () => {
      const mockDevices = [
        {
          id: 'uuid-123',
          modelCode: 'CAM-001',
          serialNumber: 'SN123456789',
          status: 'active',
        },
      ];

      mockRepository.find.mockResolvedValue(mockDevices);

      const result = await service.findByStatus('active');

      expect(mockRepository.find).toHaveBeenCalledWith({
        where: { status: 'active', deletedAt: null },
        relations: ['model'],
        order: { createdAt: 'DESC' },
      });
      expect(result).toEqual(mockDevices);
    });
  });

  describe('findByLocation', () => {
    it('should return devices by location', async () => {
      const mockDevices = [
        {
          id: 'uuid-123',
          modelCode: 'CAM-001',
          serialNumber: 'SN123456789',
          location: 'Building A, Floor 1',
        },
      ];

      mockRepository.find.mockResolvedValue(mockDevices);

      const result = await service.findByLocation('Building A');

      expect(mockRepository.find).toHaveBeenCalledWith({
        where: { 
          location: { $like: '%Building A%' } as any,
          deletedAt: null 
        },
        relations: ['model'],
        order: { createdAt: 'DESC' },
      });
      expect(result).toEqual(mockDevices);
    });
  });
});
