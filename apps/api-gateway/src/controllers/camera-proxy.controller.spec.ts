import { Test, TestingModule } from '@nestjs/testing';
import { CameraProxyController } from '../controllers/camera-proxy.controller';
import { GatewayService } from '../services/gateway.service';

describe('CameraProxyController', () => {
  let controller: CameraProxyController;
  let gatewayService: GatewayService;

  const mockGatewayService = {
    proxyRequest: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CameraProxyController],
      providers: [
        {
          provide: GatewayService,
          useValue: mockGatewayService,
        },
      ],
    }).compile();

    controller = module.get<CameraProxyController>(CameraProxyController);
    gatewayService = module.get<GatewayService>(GatewayService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getHealth', () => {
    it('should return health status', async () => {
      const expectedResult = { status: 'healthy' };
      mockGatewayService.proxyRequest.mockResolvedValue(expectedResult);

      const result = await controller.getHealth();
      expect(result).toEqual(expectedResult);
      expect(gatewayService.proxyRequest).toHaveBeenCalledWith('camera', '/camera/health', 'GET');
    });
  });

  describe('createModel', () => {
    it('should create a camera model', async () => {
      const createModelDto = { vendor: 'Test Vendor', modelCode: 'TC001' };
      const expectedResult = { id: '1', ...createModelDto };
      mockGatewayService.proxyRequest.mockResolvedValue(expectedResult);

      const result = await controller.createModel(createModelDto);
      expect(result).toEqual(expectedResult);
      expect(gatewayService.proxyRequest).toHaveBeenCalledWith('camera', '/camera/models', 'POST', createModelDto);
    });
  });

  describe('listModels', () => {
    it('should return a list of camera models', async () => {
      const expectedResult = [{ id: '1', vendor: 'Test Vendor' }];
      mockGatewayService.proxyRequest.mockResolvedValue(expectedResult);

      const result = await controller.listModels(1, 10);
      expect(result).toEqual(expectedResult);
      expect(gatewayService.proxyRequest).toHaveBeenCalledWith('camera', '/camera/models/list', 'GET', undefined, expect.any(Object));
    });
  });

  describe('getModel', () => {
    it('should return a camera model', async () => {
      const modelId = '123';
      const expectedResult = { id: modelId, vendor: 'Test Vendor' };
      mockGatewayService.proxyRequest.mockResolvedValue(expectedResult);

      const result = await controller.getModel(modelId);
      expect(result).toEqual(expectedResult);
      expect(gatewayService.proxyRequest).toHaveBeenCalledWith('camera', `/camera/models/${modelId}`, 'GET');
    });
  });

  describe('createDevice', () => {
    it('should create a camera device', async () => {
      const createDeviceDto = { name: 'Test Camera', cameraKey: 'TC001' };
      const expectedResult = { id: '1', ...createDeviceDto };
      mockGatewayService.proxyRequest.mockResolvedValue(expectedResult);

      const result = await controller.createDevice(createDeviceDto);
      expect(result).toEqual(expectedResult);
      expect(gatewayService.proxyRequest).toHaveBeenCalledWith('camera', '/camera/devices', 'POST', createDeviceDto);
    });
  });

  describe('getDevice', () => {
    it('should return a camera device', async () => {
      const deviceId = '123';
      const expectedResult = { id: deviceId, name: 'Test Camera' };
      mockGatewayService.proxyRequest.mockResolvedValue(expectedResult);

      const result = await controller.getDevice(deviceId);
      expect(result).toEqual(expectedResult);
      expect(gatewayService.proxyRequest).toHaveBeenCalledWith('camera', `/camera/devices/${deviceId}`, 'GET');
    });
  });
});
