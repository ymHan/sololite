import { Test, TestingModule } from '@nestjs/testing';
import { MetricCollectorProcessor } from './processors/metric-collector.processor';
import { MetricCollectorService } from './services/metric-collector.service';
import { RouterScoreService } from './services/router-score.service';
import { Job } from 'bullmq';

describe('MetricCollectorProcessor', () => {
  let processor: MetricCollectorProcessor;
  let mockMetricCollectorService: jest.Mocked<MetricCollectorService>;
  let mockRouterScoreService: jest.Mocked<RouterScoreService>;

  beforeEach(async () => {
    const mockCollectNodeMetrics = jest.fn();
    const mockRecalculateRouterScores = jest.fn();

    mockMetricCollectorService = {
      collectNodeMetrics: mockCollectNodeMetrics,
    } as any;

    mockRouterScoreService = {
      recalculateRouterScores: mockRecalculateRouterScores,
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MetricCollectorProcessor,
        {
          provide: MetricCollectorService,
          useValue: mockMetricCollectorService,
        },
        {
          provide: RouterScoreService,
          useValue: mockRouterScoreService,
        },
      ],
    }).compile();

    processor = module.get<MetricCollectorProcessor>(MetricCollectorProcessor);
  });

  it('should be defined', () => {
    expect(processor).toBeDefined();
  });

  describe('process', () => {
    it('should process metrics collection job successfully', async () => {
      const jobData = {
        nodeId: 1,
        nodeName: 'test-node',
        host: 'test.example.com',
        apiPort: 8088,
      };

      const mockJob = {
        data: jobData,
      } as Job;

      const mockMetrics = {
        node_id: 1,
        collected_at: new Date(),
        cpu_pct: 25.5,
        mem_pct: 60.2,
        nic_out_mbps: 100,
        nic_in_mbps: 50,
        disk_iowait_pct: 5,
        live_streams: 5,
        vod_sessions: 0,
        http_sessions: 10,
        rtmp_sessions: 3,
        health: 'ok',
        raw_json: {},
      };

      mockMetricCollectorService.collectNodeMetrics.mockResolvedValue(mockMetrics);
      mockRouterScoreService.recalculateRouterScores.mockResolvedValue();

      const result = await processor.process(mockJob);

      expect(result).toEqual({
        success: true,
        node_id: 1,
        node_name: 'test-node',
        metrics: mockMetrics,
      });
      expect(mockMetricCollectorService.collectNodeMetrics).toHaveBeenCalledWith(jobData);
      expect(mockRouterScoreService.recalculateRouterScores).toHaveBeenCalled();
    });

    it('should handle metrics collection failure', async () => {
      const jobData = {
        nodeId: 1,
        nodeName: 'test-node',
        host: 'test.example.com',
        apiPort: 8088,
      };

      const mockJob = {
        data: jobData,
      } as Job;

      mockMetricCollectorService.collectNodeMetrics.mockResolvedValue(null);

      const result = await processor.process(mockJob);

      expect(result).toEqual({
        success: false,
        node_id: 1,
        node_name: 'test-node',
        error: 'Collection failed',
      });
      expect(mockRouterScoreService.recalculateRouterScores).not.toHaveBeenCalled();
    });

    it('should handle processing errors', async () => {
      const jobData = {
        nodeId: 1,
        nodeName: 'test-node',
        host: 'test.example.com',
        apiPort: 8088,
      };

      const mockJob = {
        data: jobData,
      } as Job;

      const error = new Error('Processing error');
      mockMetricCollectorService.collectNodeMetrics.mockRejectedValue(error);

      await expect(processor.process(mockJob)).rejects.toThrow('Processing error');
    });
  });
});
