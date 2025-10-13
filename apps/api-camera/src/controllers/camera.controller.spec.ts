import { Test, TestingModule } from '@nestjs/testing';
import { CameraController } from '../controllers/camera.controller';
import { CameraService } from '../services/camera.service';

describe('CameraController', () => {
  let controller: CameraController;
  let service: CameraService;

  const mockCameraService = {
    extractCameraInfo: jest.fn(),
    controlPtz: jest.fn(),
    createModel: jest.fn(),
    listModels: jest.fn(),
    getModel: jest.fn(),
    updateModel: jest.fn(),
    deleteModel: jest.fn(),
    createDevice: jest.fn(),
    listDevices: jest.fn(),
    getDevice: jest.fn(),
    updateDevice: jest.fn(),
    updateDeviceStatus: jest.fn(),
    deleteDevice: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CameraController],
      providers: [
        {
          provide: CameraService,
          useValue: mockCameraService,
        },
      ],
    }).compile();

    controller = module.get<CameraController>(CameraController);
    service = module.get<CameraService>(CameraService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('healthCheck', () => {
    it('should return health status', async () => {
      const result = await controller.healthCheck();
      
      expect(result).toEqual({
        success: true,
        message: 'Camera Service is healthy',
        timestamp: expect.any(String),
        service: 'camera-service',
      });
    });
  });

  describe('createModel', () => {
    it('should create a new camera model', async () => {
      const createModelDto = {
        vendor: 'Test Vendor',
        modelCode: 'TC001',
        name: 'Test Camera Model',
        description: 'Test Description',
      };

      const mockModel = {
        id: 'model123',
        ...createModelDto,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockCameraService.createModel.mockResolvedValue(mockModel);

      const result = await controller.createModel(createModelDto);

      expect(result.success).toBe(true);
      expect(mockCameraService.createModel).toHaveBeenCalledWith(createModelDto);
    });
  });

  describe('listModels', () => {
    it('should return paginated list of models', async () => {
      const mockResult = {
        models: [
          { id: '1', vendor: 'Vendor 1', modelCode: 'M001' },
          { id: '2', vendor: 'Vendor 2', modelCode: 'M002' },
        ],
        total: 2,
        page: 1,
        limit: 10,
      };

      mockCameraService.listModels.mockResolvedValue(mockResult);

      const result = await controller.listModels('1', '10', 'test');

      expect(result.success).toBe(true);
      expect(mockCameraService.listModels).toHaveBeenCalled();
    });
  });

  describe('getModel', () => {
    it('should return model by id', async () => {
      const modelId = 'model123';
      const mockModel = {
        id: modelId,
        vendor: 'Test Vendor',
        modelCode: 'TC001',
      };

      mockCameraService.getModel.mockResolvedValue(mockModel);

      const result = await controller.getModel(modelId);

      expect(result.success).toBe(true);
      expect(mockCameraService.getModel).toHaveBeenCalledWith(modelId);
    });
  });

  describe('updateModel', () => {
    it('should update model', async () => {
      const modelId = 'model123';
      const updateModelDto = {
        vendor: 'Updated Vendor',
        name: 'Updated Model Name',
        description: 'Updated Description',
      };

      const mockModel = {
        id: modelId,
        ...updateModelDto,
        updatedAt: new Date(),
      };

      mockCameraService.updateModel.mockResolvedValue(mockModel);

      const result = await controller.updateModel(modelId, updateModelDto);

      expect(result.success).toBe(true);
      expect(mockCameraService.updateModel).toHaveBeenCalledWith(modelId, updateModelDto);
    });
  });

  describe('deleteModel', () => {
    it('should delete model', async () => {
      const modelId = 'model123';

      mockCameraService.deleteModel.mockResolvedValue({ success: true });

      const result = await controller.deleteModel(modelId);

      expect(result.success).toBe(true);
      expect(mockCameraService.deleteModel).toHaveBeenCalledWith(modelId);
    });
  });

  describe('createDevice', () => {
    it('should create a new camera device', async () => {
      const createDeviceDto = {
        name: 'Test Camera',
        modelId: 'model123',
        location: 'Test Location',
        ipAddress: '192.168.1.100',
        port: 554,
        username: 'admin',
        password: 'password',
      };

      const mockDevice = {
        id: 'device123',
        ...createDeviceDto,
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockCameraService.createDevice.mockResolvedValue(mockDevice);

      const result = await controller.createDevice(createDeviceDto);

      expect(result.success).toBe(true);
      expect(mockCameraService.createDevice).toHaveBeenCalledWith(createDeviceDto);
    });
  });

  describe('listDevices', () => {
    it('should return paginated list of devices', async () => {
      const mockResult = {
        devices: [
          { id: '1', name: 'Device 1', status: 'ACTIVE' },
          { id: '2', name: 'Device 2', status: 'ACTIVE' },
        ],
        total: 2,
        page: 1,
        limit: 10,
      };

      mockCameraService.listDevices.mockResolvedValue(mockResult);

      const result = await controller.listDevices('1', '10', 'test', 'ACTIVE');

      expect(result.success).toBe(true);
      expect(mockCameraService.listDevices).toHaveBeenCalledWith(1, 10, 'test', 'ACTIVE', undefined);
    });
  });

  describe('getDevice', () => {
    it('should return device by id', async () => {
      const deviceId = 'device123';
      const mockDevice = {
        id: deviceId,
        name: 'Test Device',
        status: 'ACTIVE',
      };

      mockCameraService.getDevice.mockResolvedValue(mockDevice);

      const result = await controller.getDevice(deviceId);

      expect(result.success).toBe(true);
      expect(mockCameraService.getDevice).toHaveBeenCalledWith(deviceId);
    });
  });

  describe('updateDevice', () => {
    it('should update device', async () => {
      const deviceId = 'device123';
      const updateDeviceDto = {
        name: 'Updated Device Name',
        location: 'Updated Location',
      };

      const mockDevice = {
        id: deviceId,
        ...updateDeviceDto,
        updatedAt: new Date(),
      };

      mockCameraService.updateDevice.mockResolvedValue(mockDevice);

      const result = await controller.updateDevice(deviceId, updateDeviceDto);

      expect(result.success).toBe(true);
      expect(mockCameraService.updateDevice).toHaveBeenCalledWith(deviceId, updateDeviceDto);
    });
  });

  describe('updateDeviceStatus', () => {
    it('should update device status', async () => {
      const deviceId = 'device123';
      const status = 'INACTIVE';

      const mockDevice = {
        id: deviceId,
        status,
        updatedAt: new Date(),
      };

      mockCameraService.updateDeviceStatus.mockResolvedValue(mockDevice);

      const result = await controller.updateDeviceStatus(deviceId, { status });

      expect(result.success).toBe(true);
      expect(mockCameraService.updateDeviceStatus).toHaveBeenCalledWith(deviceId, status, undefined);
    });
  });

  describe('deleteDevice', () => {
    it('should delete device', async () => {
      const deviceId = 'device123';

      mockCameraService.deleteDevice.mockResolvedValue({ success: true });

      const result = await controller.deleteDevice(deviceId);

      expect(result.success).toBe(true);
      expect(mockCameraService.deleteDevice).toHaveBeenCalledWith(deviceId);
    });
  });
});