import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException } from '@nestjs/common';
import { WzaMonitorService } from './wza-monitor.service';
import {
  WowzaServer,
  Stream,
  Metric,
  Alert,
  ServerHealth,
  StreamHealth,
  MonitoringConfig,
  ServerStatus,
  StreamStatus,
  MetricType,
  AlertLevel,
} from '@libs/entities/wza-monitor-service';

describe('WzaMonitorService', () => {
  let service: WzaMonitorService;

  // Mock repositories
  const mockWowzaServerWriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockWowzaServerReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockStreamWriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockStreamReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockMetricWriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockMetricReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockAlertWriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockAlertReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockServerHealthWriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockServerHealthReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockStreamHealthWriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockStreamHealthReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockMonitoringConfigWriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockMonitoringConfigReadRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WzaMonitorService,
        {
          provide: getRepositoryToken(WowzaServer, 'write'),
          useValue: mockWowzaServerWriteRepository,
        },
        {
          provide: getRepositoryToken(WowzaServer, 'read'),
          useValue: mockWowzaServerReadRepository,
        },
        {
          provide: getRepositoryToken(Stream, 'write'),
          useValue: mockStreamWriteRepository,
        },
        {
          provide: getRepositoryToken(Stream, 'read'),
          useValue: mockStreamReadRepository,
        },
        {
          provide: getRepositoryToken(Metric, 'write'),
          useValue: mockMetricWriteRepository,
        },
        {
          provide: getRepositoryToken(Metric, 'read'),
          useValue: mockMetricReadRepository,
        },
        {
          provide: getRepositoryToken(Alert, 'write'),
          useValue: mockAlertWriteRepository,
        },
        {
          provide: getRepositoryToken(Alert, 'read'),
          useValue: mockAlertReadRepository,
        },
        {
          provide: getRepositoryToken(ServerHealth, 'write'),
          useValue: mockServerHealthWriteRepository,
        },
        {
          provide: getRepositoryToken(ServerHealth, 'read'),
          useValue: mockServerHealthReadRepository,
        },
        {
          provide: getRepositoryToken(StreamHealth, 'write'),
          useValue: mockStreamHealthWriteRepository,
        },
        {
          provide: getRepositoryToken(StreamHealth, 'read'),
          useValue: mockStreamHealthReadRepository,
        },
        {
          provide: getRepositoryToken(MonitoringConfig, 'write'),
          useValue: mockMonitoringConfigWriteRepository,
        },
        {
          provide: getRepositoryToken(MonitoringConfig, 'read'),
          useValue: mockMonitoringConfigReadRepository,
        },
      ],
    }).compile();

    service = module.get<WzaMonitorService>(WzaMonitorService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createWowzaServer', () => {
    it('should create a new Wowza server', async () => {
      const mockServerData = {
        name: 'Test Server',
        host: '192.168.1.100',
        port: 8080,
        username: 'admin',
        password: 'password',
        status: ServerStatus.ACTIVE,
        description: 'Test Wowza Server',
        location: 'Test Location',
      };

      const mockCreatedServer = {
        id: 'server-123',
        ...mockServerData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockWowzaServerWriteRepository.save.mockResolvedValue(mockCreatedServer);

      const result = await service.createWowzaServer(mockServerData);

      expect(result).toEqual(mockCreatedServer);
      expect(mockWowzaServerWriteRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(mockServerData)
      );
    });
  });

  describe('getWowzaServer', () => {
    it('should return Wowza server by id', async () => {
      const mockServerId = 'server-123';
      const mockServer = {
        id: mockServerId,
        name: 'Test Server',
        host: '192.168.1.100',
        port: 8080,
        status: ServerStatus.ACTIVE,
      };

      mockWowzaServerReadRepository.findOne.mockResolvedValue(mockServer);

      const result = await service.getWowzaServer(mockServerId);

      expect(result).toEqual(mockServer);
      expect(mockWowzaServerReadRepository.findOne).toHaveBeenCalledWith({
        where: { id: mockServerId },
      });
    });

    it('should throw NotFoundException when server not found', async () => {
      const mockServerId = 'non-existent';

      mockWowzaServerReadRepository.findOne.mockResolvedValue(null);

      await expect(service.getWowzaServer(mockServerId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getWowzaServers', () => {
    it('should return list of Wowza servers', async () => {
      const mockServers = [
        {
          id: 'server-1',
          name: 'Server 1',
          host: '192.168.1.100',
          port: 8080,
          status: ServerStatus.ACTIVE,
        },
        {
          id: 'server-2',
          name: 'Server 2',
          host: '192.168.1.101',
          port: 8080,
          status: ServerStatus.ACTIVE,
        },
      ];

      mockWowzaServerReadRepository.find.mockResolvedValue(mockServers);

      const result = await service.getWowzaServers();

      expect(result).toEqual(mockServers);
      expect(mockWowzaServerReadRepository.find).toHaveBeenCalledWith({
        order: { createdAt: 'DESC' },
      });
    });
  });

  describe('createStream', () => {
    it('should create a new stream', async () => {
      const mockStreamData = {
        serverId: 'server-123',
        name: 'Test Stream',
        applicationName: 'live',
        streamName: 'test-stream',
        status: StreamStatus.ACTIVE,
        sourceUrl: 'rtmp://source.com/live',
        destinationUrl: 'rtmp://destination.com/live',
        bitrate: 1000,
        framerate: 30,
        resolution: '1920x1080',
        codec: 'h264',
        connections: 0,
        bandwidth: 0,
        isRecording: false,
      };

      const mockCreatedStream = {
        id: 'stream-123',
        ...mockStreamData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockStreamWriteRepository.save.mockResolvedValue(mockCreatedStream);

      const result = await service.createStream(mockStreamData);

      expect(result).toEqual(mockCreatedStream);
      expect(mockStreamWriteRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(mockStreamData)
      );
    });
  });

  describe('getStream', () => {
    it('should return stream by id', async () => {
      const mockStreamId = 'stream-123';
      const mockStream = {
        id: mockStreamId,
        name: 'Test Stream',
        serverId: 'server-123',
        status: StreamStatus.ACTIVE,
      };

      mockStreamReadRepository.findOne.mockResolvedValue(mockStream);

      const result = await service.getStream(mockStreamId);

      expect(result).toEqual(mockStream);
      expect(mockStreamReadRepository.findOne).toHaveBeenCalledWith({
        where: { id: mockStreamId },
      });
    });

    it('should throw NotFoundException when stream not found', async () => {
      const mockStreamId = 'non-existent';

      mockStreamReadRepository.findOne.mockResolvedValue(null);

      await expect(service.getStream(mockStreamId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getStreams', () => {
    it('should return streams by server id', async () => {
      const mockServerId = 'server-123';
      const mockStreams = [
        {
          id: 'stream-1',
          name: 'Stream 1',
          serverId: mockServerId,
          status: StreamStatus.ACTIVE,
        },
        {
          id: 'stream-2',
          name: 'Stream 2',
          serverId: mockServerId,
          status: StreamStatus.ACTIVE,
        },
      ];

      mockStreamReadRepository.find.mockResolvedValue(mockStreams);

      const result = await service.getStreams(mockServerId);

      expect(result).toEqual(mockStreams);
      expect(mockStreamReadRepository.find).toHaveBeenCalledWith({
        where: { serverId: mockServerId },
        order: { createdAt: 'DESC' },
      });
    });
  });

  describe('createMetric', () => {
    it('should create a new metric', async () => {
      const mockMetricData = {
        serverId: 'server-123',
        streamId: 'stream-123',
        type: MetricType.CPU_USAGE,
        value: 75.5,
        unit: 'percent',
        timestamp: new Date(),
      };

      const mockCreatedMetric = {
        id: 'metric-123',
        ...mockMetricData,
        createdAt: new Date(),
      };

      mockMetricWriteRepository.save.mockResolvedValue(mockCreatedMetric);

      const result = await service.createMetric(mockMetricData);

      expect(result).toEqual(mockCreatedMetric);
      expect(mockMetricWriteRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(mockMetricData)
      );
    });
  });

  describe('getMetrics', () => {
    it('should return metrics by server and stream', async () => {
      const mockServerId = 'server-123';
      const mockStreamId = 'stream-123';
      const mockStartDate = new Date('2023-01-01');
      const mockEndDate = new Date('2023-01-02');

      const mockMetrics = [
        {
          id: 'metric-1',
          serverId: mockServerId,
          streamId: mockStreamId,
          type: MetricType.CPU_USAGE,
          value: 75.5,
          unit: 'percent',
          timestamp: new Date('2023-01-01T10:00:00Z'),
        },
        {
          id: 'metric-2',
          serverId: mockServerId,
          streamId: mockStreamId,
          type: MetricType.MEMORY_USAGE,
          value: 60.2,
          unit: 'percent',
          timestamp: new Date('2023-01-01T11:00:00Z'),
        },
      ];

      mockMetricReadRepository.find.mockResolvedValue(mockMetrics);

      const result = await service.getMetrics(mockServerId, mockStreamId, mockStartDate, mockEndDate);

      expect(result).toEqual(mockMetrics);
      expect(mockMetricReadRepository.find).toHaveBeenCalledWith({
        where: {
          serverId: mockServerId,
          streamId: mockStreamId,
          timestamp: expect.any(Object),
        },
        order: { timestamp: 'ASC' },
      });
    });
  });

  describe('createAlert', () => {
    it('should create a new alert', async () => {
      const mockAlertData = {
        serverId: 'server-123',
        streamId: 'stream-123',
        level: AlertLevel.WARNING,
        title: 'High CPU Usage',
        message: 'CPU usage is above threshold',
        metricType: MetricType.CPU_USAGE,
        thresholdValue: 80.0,
        actualValue: 85.5,
        isResolved: false,
      };

      const mockCreatedAlert = {
        id: 'alert-123',
        ...mockAlertData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockAlertWriteRepository.save.mockResolvedValue(mockCreatedAlert);

      const result = await service.createAlert(mockAlertData);

      expect(result).toEqual(mockCreatedAlert);
      expect(mockAlertWriteRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(mockAlertData)
      );
    });
  });

  describe('getAlerts', () => {
    it('should return alerts by server and stream', async () => {
      const mockServerId = 'server-123';
      const mockStreamId = 'stream-123';
      const mockIsResolved = false;

      const mockAlerts = [
        {
          id: 'alert-1',
          serverId: mockServerId,
          streamId: mockStreamId,
          level: AlertLevel.WARNING,
          title: 'High CPU Usage',
          message: 'CPU usage is above threshold',
          isResolved: false,
        },
        {
          id: 'alert-2',
          serverId: mockServerId,
          streamId: mockStreamId,
          level: AlertLevel.ERROR,
          title: 'Connection Failed',
          message: 'Stream connection failed',
          isResolved: false,
        },
      ];

      mockAlertReadRepository.find.mockResolvedValue(mockAlerts);

      const result = await service.getAlerts(mockServerId, mockStreamId, mockIsResolved);

      expect(result).toEqual(mockAlerts);
      expect(mockAlertReadRepository.find).toHaveBeenCalledWith({
        where: {
          serverId: mockServerId,
          streamId: mockStreamId,
          isResolved: mockIsResolved,
        },
        order: { createdAt: 'DESC' },
      });
    });
  });

  describe('createServerHealth', () => {
    it('should create server health record', async () => {
      const mockHealthData = {
        serverId: 'server-123',
        status: 'healthy',
        cpuUsage: 45.5,
        memoryUsage: 60.2,
        diskUsage: 30.1,
        networkIn: 1000000,
        networkOut: 2000000,
        activeConnections: 25,
        responseTime: 150,
        lastCheck: new Date(),
      };

      const mockCreatedHealth = {
        id: 'health-123',
        ...mockHealthData,
        createdAt: new Date(),
      };

      mockServerHealthWriteRepository.save.mockResolvedValue(mockCreatedHealth);

      const result = await service.createServerHealth(mockHealthData);

      expect(result).toEqual(mockCreatedHealth);
      expect(mockServerHealthWriteRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(mockHealthData)
      );
    });
  });

  describe('getServerHealth', () => {
    it('should return latest server health', async () => {
      const mockServerId = 'server-123';
      const mockHealth = {
        id: 'health-123',
        serverId: mockServerId,
        status: 'healthy',
        cpuUsage: 45.5,
        memoryUsage: 60.2,
        lastCheck: new Date(),
      };

      mockServerHealthReadRepository.findOne.mockResolvedValue(mockHealth);

      const result = await service.getServerHealth(mockServerId);

      expect(result).toEqual(mockHealth);
      expect(mockServerHealthReadRepository.findOne).toHaveBeenCalledWith({
        where: { serverId: mockServerId },
        order: { lastCheck: 'DESC' },
      });
    });
  });

  describe('createMonitoringConfig', () => {
    it('should create monitoring configuration', async () => {
      const mockConfigData = {
        serverId: 'server-123',
        checkInterval: 60,
        cpuThreshold: 80.0,
        memoryThreshold: 85.0,
        diskThreshold: 90.0,
        bandwidthThreshold: 1000000000,
        latencyThreshold: 200,
        enableAlerts: true,
        alertEmail: 'admin@example.com',
        alertWebhook: 'https://webhook.example.com/alerts',
      };

      const mockCreatedConfig = {
        id: 'config-123',
        ...mockConfigData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockMonitoringConfigWriteRepository.save.mockResolvedValue(mockCreatedConfig);

      const result = await service.createMonitoringConfig(mockConfigData);

      expect(result).toEqual(mockCreatedConfig);
      expect(mockMonitoringConfigWriteRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(mockConfigData)
      );
    });
  });

  describe('getMonitoringConfig', () => {
    it('should return monitoring configuration', async () => {
      const mockServerId = 'server-123';
      const mockConfig = {
        id: 'config-123',
        serverId: mockServerId,
        checkInterval: 60,
        cpuThreshold: 80.0,
        memoryThreshold: 85.0,
        enableAlerts: true,
      };

      mockMonitoringConfigReadRepository.findOne.mockResolvedValue(mockConfig);

      const result = await service.getMonitoringConfig(mockServerId);

      expect(result).toEqual(mockConfig);
      expect(mockMonitoringConfigReadRepository.findOne).toHaveBeenCalledWith({
        where: { serverId: mockServerId },
      });
    });
  });
});
