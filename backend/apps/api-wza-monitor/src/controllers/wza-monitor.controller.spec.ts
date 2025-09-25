import { Test, TestingModule } from '@nestjs/testing';
import { WzaMonitorController } from '../controllers/wza-monitor.controller';
import { WzaMonitorService } from '../services/wza-monitor.service';

describe('WzaMonitorController', () => {
  let controller: WzaMonitorController;
  let service: WzaMonitorService;

  const mockWzaMonitorService = {
    getSystemStatus: jest.fn(),
    getCameraStatus: jest.fn(),
    getNetworkStatus: jest.fn(),
    getStorageStatus: jest.fn(),
    getPerformanceMetrics: jest.fn(),
    getAlerts: jest.fn(),
    acknowledgeAlert: jest.fn(),
    getLogs: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WzaMonitorController],
      providers: [
        {
          provide: WzaMonitorService,
          useValue: mockWzaMonitorService,
        },
      ],
    }).compile();

    controller = module.get<WzaMonitorController>(WzaMonitorController);
    service = module.get<WzaMonitorService>(WzaMonitorService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getSystemStatus', () => {
    it('should return system status', async () => {
      const expectedResponse = {
        status: 'healthy',
        uptime: 3600,
        cpu: { usage: 45, cores: 4 },
        memory: { usage: 60, total: 8192 },
        disk: { usage: 30, total: 1000 },
        timestamp: new Date(),
      };

      mockWzaMonitorService.getSystemStatus.mockResolvedValue(expectedResponse);

      const result = await controller.getSystemStatus();

      expect(result).toEqual(expectedResponse);
      expect(mockWzaMonitorService.getSystemStatus).toHaveBeenCalled();
    });
  });

  describe('getCameraStatus', () => {
    it('should return camera status', async () => {
      const expectedResponse = {
        cameras: [
          { id: 'camera1', status: 'online', fps: 30, resolution: '1920x1080' },
          { id: 'camera2', status: 'offline', fps: 0, resolution: '0x0' },
        ],
        total: 2,
        online: 1,
        offline: 1,
      };

      mockWzaMonitorService.getCameraStatus.mockResolvedValue(expectedResponse);

      const result = await controller.getCameraStatus();

      expect(result).toEqual(expectedResponse);
      expect(mockWzaMonitorService.getCameraStatus).toHaveBeenCalled();
    });
  });

  describe('getNetworkStatus', () => {
    it('should return network status', async () => {
      const expectedResponse = {
        interfaces: [
          { name: 'eth0', status: 'up', speed: '1000', bytesIn: 1024, bytesOut: 2048 },
          { name: 'wlan0', status: 'down', speed: '0', bytesIn: 0, bytesOut: 0 },
        ],
        latency: 5,
        packetLoss: 0,
      };

      mockWzaMonitorService.getNetworkStatus.mockResolvedValue(expectedResponse);

      const result = await controller.getNetworkStatus();

      expect(result).toEqual(expectedResponse);
      expect(mockWzaMonitorService.getNetworkStatus).toHaveBeenCalled();
    });
  });

  describe('getStorageStatus', () => {
    it('should return storage status', async () => {
      const expectedResponse = {
        disks: [
          { name: 'sda1', usage: 30, total: 1000, free: 700 },
          { name: 'sdb1', usage: 80, total: 500, free: 100 },
        ],
        total: 1500,
        used: 800,
        free: 700,
      };

      mockWzaMonitorService.getStorageStatus.mockResolvedValue(expectedResponse);

      const result = await controller.getStorageStatus();

      expect(result).toEqual(expectedResponse);
      expect(mockWzaMonitorService.getStorageStatus).toHaveBeenCalled();
    });
  });

  describe('getPerformanceMetrics', () => {
    it('should return performance metrics', async () => {
      const expectedResponse = {
        cpu: { usage: 45, load: [1.2, 1.5, 1.8] },
        memory: { usage: 60, available: 3276 },
        disk: { read: 100, write: 200 },
        network: { rx: 1024, tx: 2048 },
        timestamp: new Date(),
      };

      mockWzaMonitorService.getPerformanceMetrics.mockResolvedValue(expectedResponse);

      const result = await controller.getPerformanceMetrics();

      expect(result).toEqual(expectedResponse);
      expect(mockWzaMonitorService.getPerformanceMetrics).toHaveBeenCalled();
    });
  });

  describe('getAlerts', () => {
    it('should return system alerts', async () => {
      const expectedResponse = {
        alerts: [
          { id: 'alert1', level: 'warning', message: 'High CPU usage', timestamp: new Date() },
          { id: 'alert2', level: 'error', message: 'Disk space low', timestamp: new Date() },
        ],
        total: 2,
        critical: 1,
        warning: 1,
      };

      mockWzaMonitorService.getAlerts.mockResolvedValue(expectedResponse);

      const result = await controller.getAlerts();

      expect(result).toEqual(expectedResponse);
      expect(mockWzaMonitorService.getAlerts).toHaveBeenCalled();
    });
  });

  describe('acknowledgeAlert', () => {
    it('should acknowledge alert', async () => {
      const alertId = 'alert123';
      const expectedResponse = { message: 'Alert acknowledged successfully' };

      mockWzaMonitorService.acknowledgeAlert.mockResolvedValue(expectedResponse);

      const result = await controller.acknowledgeAlert(alertId);

      expect(result).toEqual(expectedResponse);
      expect(mockWzaMonitorService.acknowledgeAlert).toHaveBeenCalledWith(alertId);
    });
  });

  describe('getLogs', () => {
    it('should return system logs', async () => {
      const getLogsDto = { level: 'error', limit: 100 };
      const expectedResponse = {
        logs: [
          { level: 'error', message: 'Database connection failed', timestamp: new Date() },
          { level: 'warning', message: 'High memory usage', timestamp: new Date() },
        ],
        total: 2,
      };

      mockWzaMonitorService.getLogs.mockResolvedValue(expectedResponse);

      const result = await controller.getLogs(getLogsDto);

      expect(result).toEqual(expectedResponse);
      expect(mockWzaMonitorService.getLogs).toHaveBeenCalledWith(getLogsDto);
    });
  });
});
