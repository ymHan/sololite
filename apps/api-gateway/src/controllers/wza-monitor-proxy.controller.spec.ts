import { Test, TestingModule } from '@nestjs/testing';
import { WzaMonitorProxyController } from '../controllers/wza-monitor-proxy.controller';
import { GatewayService } from '../services/gateway.service';

describe('WzaMonitorProxyController', () => {
  let controller: WzaMonitorProxyController;
  let gatewayService: GatewayService;

  const mockGatewayService = {
    proxyRequest: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WzaMonitorProxyController],
      providers: [
        {
          provide: GatewayService,
          useValue: mockGatewayService,
        },
      ],
    }).compile();

    controller = module.get<WzaMonitorProxyController>(WzaMonitorProxyController);
    gatewayService = module.get<GatewayService>(GatewayService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getSystemStatus', () => {
    it('should proxy system status request', async () => {
      const expectedResponse = {
        status: 'healthy',
        uptime: 3600,
        cpu: { usage: 45, cores: 4 },
        memory: { usage: 60, total: 8192 },
      };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.getSystemStatus({});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('GET', '/wza-monitor/system-status', '');
    });
  });

  describe('getCameraStatus', () => {
    it('should proxy camera status request', async () => {
      const expectedResponse = {
        cameras: [
          { id: 'camera1', status: 'online', fps: 30 },
          { id: 'camera2', status: 'offline', fps: 0 },
        ],
        total: 2,
        online: 1,
        offline: 1,
      };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.getCameraStatus({});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('GET', '/wza-monitor/camera-status', '');
    });
  });

  describe('getNetworkStatus', () => {
    it('should proxy network status request', async () => {
      const expectedResponse = {
        interfaces: [
          { name: 'eth0', status: 'up', speed: '1000' },
          { name: 'wlan0', status: 'down', speed: '0' },
        ],
        latency: 5,
        packetLoss: 0,
      };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.getNetworkStatus({});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('GET', '/wza-monitor/network-status', '');
    });
  });

  describe('getStorageStatus', () => {
    it('should proxy storage status request', async () => {
      const expectedResponse = {
        disks: [
          { name: 'sda1', usage: 30, total: 1000, free: 700 },
          { name: 'sdb1', usage: 80, total: 500, free: 100 },
        ],
        total: 1500,
        used: 800,
        free: 700,
      };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.getStorageStatus({});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('GET', '/wza-monitor/storage-status', '');
    });
  });

  describe('getPerformanceMetrics', () => {
    it('should proxy performance metrics request', async () => {
      const expectedResponse = {
        cpu: { usage: 45, load: [1.2, 1.5, 1.8] },
        memory: { usage: 60, available: 3276 },
        disk: { read: 100, write: 200 },
        network: { rx: 1024, tx: 2048 },
        timestamp: new Date(),
      };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.getPerformanceMetrics({});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('GET', '/wza-monitor/performance-metrics', '');
    });
  });

  describe('getAlerts', () => {
    it('should proxy alerts request', async () => {
      const expectedResponse = {
        alerts: [
          { id: 'alert1', level: 'warning', message: 'High CPU usage' },
          { id: 'alert2', level: 'error', message: 'Disk space low' },
        ],
        total: 2,
        critical: 1,
        warning: 1,
      };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.getAlerts({});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('GET', '/wza-monitor/alerts', '');
    });
  });

  describe('acknowledgeAlert', () => {
    it('should proxy alert acknowledgment request', async () => {
      const alertId = 'alert123';
      const expectedResponse = { message: 'Alert acknowledged successfully' };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.acknowledgeAlert(alertId, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('POST', `/wza-monitor/alerts/${alertId}/acknowledge`, '');
    });
  });

  describe('getLogs', () => {
    it('should proxy logs request', async () => {
      const getLogsDto = { level: 'error', limit: 100 };
      const expectedResponse = {
        logs: [
          { level: 'error', message: 'Database connection failed', timestamp: new Date() },
          { level: 'warning', message: 'High memory usage', timestamp: new Date() },
        ],
        total: 2,
      };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.getLogs(getLogsDto, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('GET', '/wza-monitor/logs', getLogsDto);
    });
  });
});
