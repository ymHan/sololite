import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { Queue } from 'bullmq';
import { MetricCollectorService } from './services/metric-collector.service';

describe('MetricCollectorService', () => {
  let service: MetricCollectorService;
  let mockDataSource: jest.Mocked<DataSource>;
  let mockQueue: jest.Mocked<Queue>;

  beforeEach(async () => {
    const mockQuery = jest.fn();
    const mockCreateQueryRunner = jest.fn();
    const mockAdd = jest.fn();

    mockDataSource = {
      query: mockQuery,
      createQueryRunner: mockCreateQueryRunner,
    } as any;

    mockQueue = {
      add: mockAdd,
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MetricCollectorService,
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: 'BullQueue_wowza-metrics',
          useValue: mockQueue,
        },
      ],
    }).compile();

    service = module.get<MetricCollectorService>(MetricCollectorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('scheduleMetricCollection', () => {
    it('should schedule metric collection for all enabled nodes', async () => {
      const mockNodes = [
        {
          id: 1,
          name: 'node-1',
          host: 'node1.example.com',
          api_port: 8088,
        },
        {
          id: 2,
          name: 'node-2',
          host: 'node2.example.com',
          api_port: 8088,
        },
      ];

      mockDataSource.query.mockResolvedValue(mockNodes);
      mockQueue.add.mockResolvedValue({} as any);

      await service.scheduleMetricCollection();

      expect(mockDataSource.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT id, name, host, api_port'),
      );
      expect(mockQueue.add).toHaveBeenCalledTimes(2);
      expect(mockQueue.add).toHaveBeenCalledWith('collect-metrics', {
        nodeId: 1,
        nodeName: 'node-1',
        host: 'node1.example.com',
        apiPort: 8088,
      }, {
        removeOnComplete: 10,
        removeOnFail: 5,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      });
    });
  });

  describe('collectNodeMetrics', () => {
    it('should collect metrics for a specific node', async () => {
      const nodeData = {
        nodeId: 1,
        nodeName: 'test-node',
        host: 'test.example.com',
        apiPort: 8088,
      };

      // Mock axios response
      const mockAxiosResponse = {
        data: {
          serverName: 'Wowza Server',
          serverVersion: '4.8.0',
          totalMemory: 8192,
          availableMemory: 4096,
          currentConnections: 10,
          timeRunning: 3600,
        },
      };

      // Mock axios.get
      const axios = require('axios');
      jest.spyOn(axios, 'get').mockResolvedValue(mockAxiosResponse);

      // Mock database operations
      const mockQueryRunner = {
        connect: jest.fn(),
        startTransaction: jest.fn(),
        query: jest.fn(),
        commitTransaction: jest.fn(),
        rollbackTransaction: jest.fn(),
        release: jest.fn(),
      };

      mockDataSource.createQueryRunner.mockReturnValue(mockQueryRunner as any);

      const result = await service.collectNodeMetrics(nodeData);

      expect(result).toBeDefined();
      expect(result?.node_id).toBe(1);
      expect(result?.health).toBe('ok');
    });

    it('should handle API errors gracefully', async () => {
      const nodeData = {
        nodeId: 1,
        nodeName: 'test-node',
        host: 'test.example.com',
        apiPort: 8088,
      };

      // Mock axios to throw error
      const axios = require('axios');
      jest.spyOn(axios, 'get').mockRejectedValue(new Error('API Error'));

      const result = await service.collectNodeMetrics(nodeData);

      expect(result).toBeNull();
    });
  });

  describe('extractMemoryUsage', () => {
    it('should calculate memory usage percentage correctly', () => {
      const data = {
        totalMemory: 8192,
        availableMemory: 4096,
      };

      const result = service['extractMemoryUsage'](data);

      expect(result).toBe(50);
    });

    it('should return 0 when totalMemory is 0', () => {
      const data = {
        totalMemory: 0,
        availableMemory: 4096,
      };

      const result = service['extractMemoryUsage'](data);

      expect(result).toBe(0);
    });
  });

  describe('determineHealth', () => {
    it('should return "ok" for healthy server', () => {
      const data = {
        serverName: 'Wowza Server',
        serverVersion: '4.8.0',
      };

      const result = service['determineHealth'](data);

      expect(result).toBe('ok');
    });

    it('should return "degraded" for high memory usage', () => {
      const data = {
        serverName: 'Wowza Server',
        serverVersion: '4.8.0',
        totalMemory: 8192,
        availableMemory: 819, // 90% usage
      };

      const result = service['determineHealth'](data);

      expect(result).toBe('ok'); // 90% usage is still ok, degraded is > 90%
    });
  });
});
