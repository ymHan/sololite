import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { NodeSelectionService } from './node-selection.service';
import { ClientGrpc } from '@nestjs/microservices';

describe('NodeSelectionService', () => {
  let service: NodeSelectionService;
  let configService: jest.Mocked<ConfigService>;
  let clientGrpc: jest.Mocked<ClientGrpc>;

  const mockWzaMonitorClient = {
    getBestNode: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NodeSelectionService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(),
          },
        },
        {
          provide: 'wza-monitor',
          useValue: {
            getService: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<NodeSelectionService>(NodeSelectionService);
    configService = module.get(ConfigService);
    clientGrpc = module.get('wza-monitor');

    // Mock the gRPC client
    clientGrpc.getService.mockReturnValue(mockWzaMonitorClient);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('onModuleInit', () => {
    it('should initialize wzaMonitorClient', () => {
      service.onModuleInit();
      expect(clientGrpc.getService).toHaveBeenCalledWith('WzaMonitor');
    });
  });

  describe('selectBestNode', () => {
    const mockRequest = {
      partnerId: 'test-partner',
      app: 'live',
      protocol: 'rtmp',
      maxAgeSec: 30,
    };

    const mockNodeResponse = {
      node: {
        node_id: 'node-1',
        node_name: 'test-node',
        ingest_domain: 'ingest.example.com',
        playback_domain: 'playback.example.com',
        rtmp_port: 1935,
        hls_port_http: 80,
        hls_port_https: 443,
        drain_mode: false,
        maintenance_until: null,
        max_sessions: 1000,
        max_egress_mbps: 1000,
        router_score: 85,
        live_streams: 10,
        collected_at_iso: new Date().toISOString(),
      },
    };

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should return best node from gRPC service', async () => {
      mockWzaMonitorClient.getBestNode.mockResolvedValue(mockNodeResponse);

      const result = await service.selectBestNode(mockRequest);

      expect(result).toEqual(mockNodeResponse.node);
      expect(mockWzaMonitorClient.getBestNode).toHaveBeenCalledWith({
        partner_id: 'test-partner',
        app: 'live',
        protocol: 'rtmp',
        max_age_sec: 30,
      });
    });

    it('should handle gRPC service errors', async () => {
      const error = new Error('gRPC service error');
      mockWzaMonitorClient.getBestNode.mockRejectedValue(error);

      await expect(service.selectBestNode(mockRequest)).rejects.toThrow('gRPC service error');
    });

    it('should handle missing node response', async () => {
      mockWzaMonitorClient.getBestNode.mockResolvedValue({});

      await expect(service.selectBestNode(mockRequest)).rejects.toThrow('No node returned from gRPC service');
    });
  });
});
