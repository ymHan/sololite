import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { MetricCollectorService } from '../services/metric-collector.service';
import { RouterScoreService } from '../services/router-score.service';

@Injectable()
@Processor('wowza-metrics')
export class MetricCollectorProcessor extends WorkerHost {
  private readonly logger = new Logger(MetricCollectorProcessor.name);

  constructor(
    private readonly metricCollectorService: MetricCollectorService,
    private readonly routerScoreService: RouterScoreService,
  ) {
    super();
  }

  async process(job: Job<{ nodeId: number; nodeName: string; host: string; apiPort: number }>): Promise<any> {
    const { nodeId, nodeName, host, apiPort } = job.data;
    
    this.logger.debug(`Processing metric collection for node ${nodeName} (${host}:${apiPort})`);
    
    try {
      const result = await this.metricCollectorService.collectNodeMetrics({
        nodeId,
        nodeName,
        host,
        apiPort,
      });

      if (result) {
        // 트리거가 자동으로 wowza_metric_latest를 업데이트하므로
        // 별도의 라우터 점수 재계산은 주기적으로만 수행
        this.logger.debug(`Successfully collected metrics for node ${nodeName}`);
        return { success: true, nodeId, nodeName, metrics: result };
      } else {
        this.logger.warn(`Failed to collect metrics for node ${nodeName}`);
        return { success: false, nodeId, nodeName, error: 'Collection failed' };
      }
    } catch (error) {
      this.logger.error(`Error processing metrics for node ${nodeName}:`, error);
      throw error;
    }
  }
}
