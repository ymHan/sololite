import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CameraService } from './camera.service';
import {
  Device,
  Model,
  NetworkInterface,
  StreamProfile,
  PublishTarget,
  ModelCapabilities,
  Firmware,
  HealthCheck,
  AuditLog,
  DeviceStatusHistory,
} from '@libs/entities/camera-service';

describe('CameraService', () => {
  let service: CameraService;
  let deviceRepository: Repository<Device>;
  let modelRepository: Repository<Model>;

  const mockDeviceRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    softDelete: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockModelRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    softDelete: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CameraService,
        {
          provide: getRepositoryToken(Device, 'write'),
          useValue: mockDeviceRepository,
        },
        {
          provide: getRepositoryToken(Device, 'read'),
          useValue: mockDeviceRepository,
        },
        {
          provide: getRepositoryToken(Model, 'write'),
          useValue: mockModelRepository,
        },
        {
          provide: getRepositoryToken(Model, 'read'),
          useValue: mockModelRepository,
        },
        // Add other required repositories as mocks
        {
          provide: getRepositoryToken(NetworkInterface, 'write'),
          useValue: { findOne: jest.fn(), create: jest.fn(), save: jest.fn() },
        },
        {
          provide: getRepositoryToken(NetworkInterface, 'read'),
          useValue: { findOne: jest.fn(), createQueryBuilder: jest.fn() },
        },
        {
          provide: getRepositoryToken(StreamProfile, 'write'),
          useValue: { findOne: jest.fn(), create: jest.fn(), save: jest.fn() },
        },
        {
          provide: getRepositoryToken(StreamProfile, 'read'),
          useValue: { findOne: jest.fn(), createQueryBuilder: jest.fn() },
        },
        {
          provide: getRepositoryToken(PublishTarget, 'write'),
          useValue: { findOne: jest.fn(), create: jest.fn(), save: jest.fn() },
        },
        {
          provide: getRepositoryToken(PublishTarget, 'read'),
          useValue: { findOne: jest.fn(), createQueryBuilder: jest.fn() },
        },
        {
          provide: getRepositoryToken(ModelCapabilities, 'write'),
          useValue: { findOne: jest.fn(), create: jest.fn(), save: jest.fn() },
        },
        {
          provide: getRepositoryToken(ModelCapabilities, 'read'),
          useValue: { findOne: jest.fn(), createQueryBuilder: jest.fn() },
        },
        {
          provide: getRepositoryToken(Firmware, 'write'),
          useValue: { findOne: jest.fn(), create: jest.fn(), save: jest.fn() },
        },
        {
          provide: getRepositoryToken(Firmware, 'read'),
          useValue: { findOne: jest.fn(), createQueryBuilder: jest.fn() },
        },
        {
          provide: getRepositoryToken(HealthCheck, 'write'),
          useValue: { findOne: jest.fn(), create: jest.fn(), save: jest.fn() },
        },
        {
          provide: getRepositoryToken(HealthCheck, 'read'),
          useValue: { findOne: jest.fn(), createQueryBuilder: jest.fn() },
        },
        {
          provide: getRepositoryToken(AuditLog, 'write'),
          useValue: { findOne: jest.fn(), create: jest.fn(), save: jest.fn() },
        },
        {
          provide: getRepositoryToken(AuditLog, 'read'),
          useValue: { findOne: jest.fn(), createQueryBuilder: jest.fn() },
        },
        {
          provide: getRepositoryToken(DeviceStatusHistory, 'write'),
          useValue: { findOne: jest.fn(), create: jest.fn(), save: jest.fn() },
        },
        {
          provide: getRepositoryToken(DeviceStatusHistory, 'read'),
          useValue: { findOne: jest.fn(), createQueryBuilder: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<CameraService>(CameraService);
    deviceRepository = module.get<Repository<Device>>(getRepositoryToken(Device, 'write'));
    modelRepository = module.get<Repository<Model>>(getRepositoryToken(Model, 'write'));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createDevice', () => {
    it('should create and save a device', async () => {
      const deviceData = {
        name: 'Test Camera',
        cameraKey: 'test-camera-1',
        locationLabel: 'Test Location',
      };
      const newDevice = { id: '1', ...deviceData, createdAt: new Date(), updatedAt: new Date() };
      mockDeviceRepository.create.mockReturnValue(newDevice);
      mockDeviceRepository.save.mockResolvedValue(newDevice);

      const result = await service.createDevice(deviceData);
      expect(result).toEqual(newDevice);
      expect(mockDeviceRepository.create).toHaveBeenCalledWith(deviceData);
      expect(mockDeviceRepository.save).toHaveBeenCalledWith(newDevice);
    });
  });

  describe('getDevice', () => {
    it('should return a device if found', async () => {
      const device = { id: '1', name: 'Test Camera', cameraKey: 'test-camera-1' };
      mockDeviceRepository.findOne.mockResolvedValue(device);

      const result = await service.getDevice('1');
      expect(result).toEqual(device);
      expect(mockDeviceRepository.findOne).toHaveBeenCalledWith({
        where: { id: '1' },
        relations: ['model'],
      });
    });

    it('should throw NotFoundException if device not found', async () => {
      mockDeviceRepository.findOne.mockResolvedValue(null);

      await expect(service.getDevice('2')).rejects.toThrow("Device with ID '2' not found");
    });
  });

  describe('listDevices', () => {
    it('should return a list of devices and total count', async () => {
      const devices = [{ id: '1', name: 'Test Camera' }];
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([devices, 1]),
      };
      mockDeviceRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.listDevices(1, 10);
      expect(result.devices).toEqual(devices);
      expect(result.total).toBe(1);
      expect(mockDeviceRepository.createQueryBuilder).toHaveBeenCalledWith('device');
    });
  });

  describe('updateDevice', () => {
    it('should update a device', async () => {
      const updateData = { name: 'Updated Camera' };
      const existingDevice = { id: '1', name: 'Test Camera', cameraKey: 'test-camera-1' };
      const updatedDevice = { ...existingDevice, name: 'Updated Camera' };

      mockDeviceRepository.findOne.mockResolvedValue(existingDevice);
      mockDeviceRepository.save.mockResolvedValue(updatedDevice);

      const result = await service.updateDevice('1', updateData);
      expect(result).toEqual(updatedDevice);
      expect(mockDeviceRepository.findOne).toHaveBeenCalledWith({
        where: { id: '1' },
        relations: ['model'],
      });
      expect(mockDeviceRepository.save).toHaveBeenCalledWith({ ...existingDevice, ...updateData });
    });
  });

  describe('deleteDevice', () => {
    it('should soft delete a device', async () => {
      const device = { id: '1', name: 'Test Camera' };
      mockDeviceRepository.findOne.mockResolvedValue(device);
      mockDeviceRepository.softDelete.mockResolvedValue({ affected: 1 });

      await service.deleteDevice('1');
      expect(mockDeviceRepository.findOne).toHaveBeenCalledWith({
        where: { id: '1' },
        relations: ['model'],
      });
      expect(mockDeviceRepository.softDelete).toHaveBeenCalledWith('1');
    });
  });
});