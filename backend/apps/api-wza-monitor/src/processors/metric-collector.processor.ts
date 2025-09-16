import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { MetricCollectorService, WowzaMetric } from '../services/metric-collector.service';
import { RouterScoreService } from '../services/router-score.service';

@Injectable()
@Processor('wowza-metrics')
export class MetricCollectorProcessor extends WorkerHost {
  private readonly logger = new Logger(MetricCollectorProcessor.name);

  constructor(
    private readonly _metricCollectorService: MetricCollectorService,
    private readonly _routerScoreService: RouterScoreService,
  ) {
    super();
    // TODO: 실제 구현에서 _metricCollectorService와 _routerScoreService 사용
  }

  async process(
    job: Job<{ nodeId: number; nodeName: string; host: string; apiPort: number }>,
  ): Promise<{
    success: boolean;
    node_id: number;
    node_name: string;
    metrics?: WowzaMetric;
    error?: string;
  }> {
    const { nodeId, nodeName, host, apiPort } = job.data;

    this.logger.debug(`Processing metric collection for node ${nodeName} (${host}:${apiPort})`);

    try {
      const result = await this._metricCollectorService.collectNodeMetrics({
        nodeId,
        nodeName,
        host,
        apiPort,
      });

      if (result) {
        // 메트릭 수집 후 라우터 점수 재계산
        await this._routerScoreService.recalculateRouterScores();
        this.logger.debug(`Successfully collected metrics for node ${nodeName}`);
        return { success: true, node_id: nodeId, node_name: nodeName, metrics: result };
      } else {
        this.logger.warn(`Failed to collect metrics for node ${nodeName}`);
        return { success: false, node_id: nodeId, node_name: nodeName, error: 'Collection failed' };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error(`Error processing metrics for node ${nodeName}:`, {
        error: errorMessage,
        stack: error instanceof Error ? error.stack : undefined,
        nodeId,
        nodeName,
        host,
        apiPort,
      });
      throw error;
    }
  }
}
