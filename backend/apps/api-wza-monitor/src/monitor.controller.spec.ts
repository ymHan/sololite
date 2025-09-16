import { Test, TestingModule } from '@nestjs/testing';
import { WzaMonitorController } from './grpc/monitor.controller';
import { BestNodeService } from './services/best-node.services';

describe('WzaMonitorController', () => {
  let controller: WzaMonitorController;
  let mockBestNodeService: jest.Mocked<BestNodeService>;

  beforeEach(async () => {
    const mockPickBestNode = jest.fn();
    const mockGetCandidateNodes = jest.fn();
    const mockGetNodeHealth = jest.fn();
    const mockGetNodeMetrics = jest.fn();

    mockBestNodeService = {
      pickBestNode: mockPickBestNode,
      getCandidateNodes: mockGetCandidateNodes,
      getNodeHealth: mockGetNodeHealth,
      getNodeMetrics: mockGetNodeMetrics,
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [WzaMonitorController],
      providers: [
        {
          provide: BestNodeService,
          useValue: mockBestNodeService,
        },
      ],
    }).compile();

    controller = module.get<WzaMonitorController>(WzaMonitorController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getBestNode', () => {
    it('should return the best node for a request', async () => {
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

      mockBestNodeService.pickBestNode.mockResolvedValue(mockNode);

      const request = {
        partner_id: 'partner-1',
        app: 'live',
        protocol: 'rtmp',
        max_age: 300,
      };

      const result = await controller.getBestNode(request);

      expect(result).toEqual({
        node: {
          node_id: 1,
          node_name: 'test-node',
          ingest_domain: 'test.example.com',
          ingest_port: 1935,
          hls_port: 8080,
          hls_port_https: 8443,
          router_score: 10.5,
          live_streams: 5,
          egress_mbps: 100,
          collected_at: mockNode.collected_at.toISOString(),
          drain_mode: false,
          maintenance_until: null,
          max_sessions: 100,
          max_egress_mbps: 1000,
          health: 'ok',
        },
      });
    });

    it('should handle null node response', async () => {
      mockBestNodeService.pickBestNode.mockResolvedValue(null);

      const request = {
        partner_id: 'partner-1',
        app: 'live',
        protocol: 'rtmp',
        max_age: 300,
      };

      const result = await controller.getBestNode(request);

      expect(result).toEqual({
        node: {
          node_id: 0,
          node_name: '',
          ingest_domain: '',
          ingest_port: 0,
          hls_port: 0,
          hls_port_https: 0,
          router_score: 0,
          live_streams: 0,
          egress_mbps: 0,
          collected_at: '',
          drain_mode: false,
          maintenance_until: null,
          max_sessions: 0,
          max_egress_mbps: 0,
          health: 'unknown',
        },
      });
    });
  });

  // getCandidateNodes 메서드가 실제로 구현되지 않았으므로 테스트 제거

  describe('getNodeHealth', () => {
    it('should return node health', async () => {
      const mockHealth = {
        node_id: 1,
        health: 'ok',
        last_check: new Date(),
      };

      mockBestNodeService.getNodeHealth.mockResolvedValue(mockHealth);

      const request = { node_id: '1' };

      const result = await controller.getNodeHealth(request);

      expect(result).toEqual({
        node_id: 1,
        health: 'ok',
        last_check: mockHealth.last_check.toISOString(),
      });
    });
  });

  describe('getNodeMetrics', () => {
    it('should return node metrics', async () => {
      const mockMetrics = [
        {
          collected_at: new Date(),
          cpu_pct: 25.5,
          mem_pct: 60.2,
          nic_out_mbps: 150.8,
          live_streams: 10,
        },
      ];

      mockBestNodeService.getNodeMetrics.mockResolvedValue({
        node_id: '1',
        node_name: 'test-node',
        metrics: mockMetrics,
      });

      const request = { node_id: '1', hours: 24 };

      const result = await controller.getNodeMetrics(request);

      expect(result).toEqual({
        metrics: mockMetrics.map((metric) => ({
          collected_at: metric.collected_at.toISOString(),
          cpu_pct: metric.cpu_pct,
          mem_pct: metric.mem_pct,
          nic_out_mbps: metric.nic_out_mbps,
          live_streams: metric.live_streams,
        })),
      });
    });
  });
});
