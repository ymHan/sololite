import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { BestNodeService } from './services/best-node.services';

describe('BestNodeService', () => {
  let service: BestNodeService;
  let mockDataSource: jest.Mocked<DataSource>;

  beforeEach(async () => {
    const mockQuery = jest.fn();
    mockDataSource = {
      query: mockQuery,
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BestNodeService,
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<BestNodeService>(BestNodeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('pickBestNode', () => {
    it('should return the best node based on router score', async () => {
      const mockNode = {
        node_id: 1,
        node_name: 'test-node',
        ingest_domain: 'test.example.com',
        ingest_port: 1935,
        hls_port: 8080,
        hls_port_https: 8443,
        router_score: 10.5,
        live_streams: 5,
        egress_mbps: 100,
        collected_at: new Date(),
        drain_mode: false,
        maintenance_until: null,
        max_sessions: 100,
        max_egress_mbps: 1000,
      };

      mockDataSource.query.mockResolvedValue([mockNode]);

      const result = await service.pickBestNode({
        partnerId: 'partner-1',
        _app: 'live',
        _protocol: 'rtmp',
        maxAge: 300,
      });

      expect(result).toEqual(mockNode);
      expect(mockDataSource.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT n.id AS node_id'),
        ['partner-1', 300],
      );
    });

    it('should throw RpcException when no nodes are available', async () => {
      mockDataSource.query.mockResolvedValue([]);

      await expect(
        service.pickBestNode({
          partnerId: 'partner-1',
          _app: 'live',
          _protocol: 'rtmp',
          maxAge: 300,
        }),
      ).rejects.toThrow('ROUTE01: no eligible node');
    });
  });

  describe('getCandidateNodes', () => {
    it('should return multiple candidate nodes', async () => {
      const mockNodes = [
        {
          node_id: 1,
          node_name: 'node-1',
          ingest_domain: 'node1.example.com',
          router_score: 10.5,
        },
        {
          node_id: 2,
          node_name: 'node-2',
          ingest_domain: 'node2.example.com',
          router_score: 15.2,
        },
      ];

      mockDataSource.query.mockResolvedValue(mockNodes);

      const result = await service.getCandidateNodes({
        partnerId: 'partner-1',
        _app: 'live',
        _protocol: 'rtmp',
        maxAge: 300,
        limit: 5,
      });

      expect(result).toEqual(mockNodes);
      expect(mockDataSource.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT n.id AS node_id'),
        ['partner-1', 300, 5],
      );
    });
  });

  describe('getNodeHealth', () => {
    it('should return node health status', async () => {
      const mockHealth = {
        node_id: 1,
        health: 'ok',
        last_check: new Date(),
      };

      mockDataSource.query.mockResolvedValue([mockHealth]);

      const result = await service.getNodeHealth('1');

      expect(result).toEqual(mockHealth);
      expect(mockDataSource.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT n.id AS node_id'),
        ['1'],
      );
    });
  });

  describe('getNodeMetrics', () => {
    it('should return node metrics for specified hours', async () => {
      const mockMetrics = [
        {
          collected_at: new Date(),
          cpu_pct: 25.5,
          mem_pct: 60.2,
          nic_out_mbps: 150.8,
          live_streams: 10,
        },
      ];

      mockDataSource.query.mockResolvedValue(mockMetrics);

      const result = await service.getNodeMetrics('1', 24);

      expect(result).toEqual({
        node_id: '1',
        node_name: 'Unknown',
        metrics: mockMetrics,
      });
      expect(mockDataSource.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT collected_at, cpu_pct'),
        ['1', 24],
      );
    });
  });
});
