import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DataSource } from 'typeorm';
import axios from 'axios';

export interface WowzaMetric {
  node_id: number;
  collected_at: Date;
  cpu_pct: number;
  mem_pct: number;
  nic_out_mbps: number;
  nic_in_mbps: number;
  disk_iowait_pct: number;
  live_streams: number;
  vod_sessions: number;
  http_sessions: number;
  rtmp_sessions: number;
  health: string;
  raw_json: any;
  // 확장된 메트릭 필드들
  disk_used_pct?: number;
  fs_free_gb?: number;
  heap_used_pct?: number;
  gc_pause_ms?: number;
  jvm_uptime_sec?: number;
  hls_segment_latency_ms?: number;
}

@Injectable()
export class MetricCollectorService {
  private readonly logger = new Logger(MetricCollectorService.name);

  constructor(
    @InjectQueue('wowza-metrics') private metricsQueue: Queue,
    private readonly db: DataSource,
  ) {}

  /**
   * 10초마다 메트릭 수집 작업을 큐에 추가
   */
  @Cron(CronExpression.EVERY_10_SECONDS)
  async scheduleMetricCollection() {
    try {
      // 활성화된 모든 노드 조회
      const nodes = await this.db.query(`
        SELECT id, name, host, api_port 
        FROM wowza_node 
        WHERE enabled = true
      `);

      // 각 노드별로 메트릭 수집 작업 추가
      for (const node of nodes) {
        await this.metricsQueue.add(
          'collect-metrics',
          { nodeId: node.id, nodeName: node.name, host: node.host, apiPort: node.api_port },
          {
            removeOnComplete: 10,
            removeOnFail: 5,
            attempts: 3,
            backoff: {
              type: 'exponential',
              delay: 2000,
            },
          },
        );
      }

      this.logger.debug(`Scheduled metric collection for ${nodes.length} nodes`);
    } catch (error) {
      this.logger.error('Failed to schedule metric collection:', error);
    }
  }

  /**
   * 개별 노드의 메트릭 수집
   */
  async collectNodeMetrics(nodeData: {
    nodeId: number;
    nodeName: string;
    host: string;
    apiPort: number;
  }): Promise<WowzaMetric | null> {
    const { nodeId, nodeName, host, apiPort } = nodeData;
    
    try {
      // Wowza REST API 호출
      const response = await axios.get(`http://${host}:${apiPort}/v2/servers/_defaultServer_/status`, {
        timeout: 5000,
        auth: {
          username: process.env.WOWZA_API_USER || 'admin',
          password: process.env.WOWZA_API_PASS || 'admin',
        },
      });

      const data = response.data;
      const collectedAt = new Date();

      // 메트릭 데이터 파싱
      const metric: WowzaMetric = {
        node_id: nodeId,
        collected_at: collectedAt,
        cpu_pct: this.extractCpuUsage(data),
        mem_pct: this.extractMemoryUsage(data),
        nic_out_mbps: this.extractNetworkOut(data),
        nic_in_mbps: this.extractNetworkIn(data),
        disk_iowait_pct: this.extractDiskIoWait(data),
        live_streams: this.extractLiveStreams(data),
        vod_sessions: this.extractVodSessions(data),
        http_sessions: this.extractHttpSessions(data),
        rtmp_sessions: this.extractRtmpSessions(data),
        health: this.determineHealth(data),
        raw_json: data,
        // 확장된 메트릭 필드들
        disk_used_pct: this.extractDiskUsedPct(data),
        fs_free_gb: this.extractFsFreeGb(data),
        heap_used_pct: this.extractHeapUsedPct(data),
        gc_pause_ms: this.extractGcPauseMs(data),
        jvm_uptime_sec: this.extractJvmUptimeSec(data),
        hls_segment_latency_ms: this.extractHlsSegmentLatencyMs(data),
      };

      // DB에 저장
      await this.saveMetric(metric);
      
      this.logger.debug(`Collected metrics for node ${nodeName}: CPU=${metric.cpu_pct}%, Streams=${metric.live_streams}`);
      return metric;

    } catch (error) {
      this.logger.error(`Failed to collect metrics for node ${nodeName}:`, error.message);
      
      // 실패 시에도 기본 메트릭 저장 (health = 'down')
      const failedMetric: WowzaMetric = {
        node_id: nodeId,
        collected_at: new Date(),
        cpu_pct: null,
        mem_pct: null,
        nic_out_mbps: null,
        nic_in_mbps: null,
        disk_iowait_pct: null,
        live_streams: 0,
        vod_sessions: 0,
        http_sessions: 0,
        rtmp_sessions: 0,
        health: 'down',
        raw_json: { error: error.message },
      };

      await this.saveMetric(failedMetric);
      return null;
    }
  }

  /**
   * 메트릭을 DB에 저장하고 최신 테이블 업데이트
   */
  private async saveMetric(metric: WowzaMetric) {
    const queryRunner = this.db.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // wowza_metric 테이블에 저장 (트리거가 자동으로 wowza_metric_latest 업데이트)
      await queryRunner.query(`
        INSERT INTO wowza_metric (
          node_id, collected_at, cpu_pct, mem_pct, nic_out_mbps, nic_in_mbps,
          disk_iowait_pct, live_streams, vod_sessions, http_sessions, rtmp_sessions,
          health, raw_json, disk_used_pct, fs_free_gb, heap_used_pct, gc_pause_ms,
          jvm_uptime_sec, hls_segment_latency_ms
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
        ON CONFLICT (node_id, collected_at) DO UPDATE SET
          cpu_pct = EXCLUDED.cpu_pct,
          mem_pct = EXCLUDED.mem_pct,
          nic_out_mbps = EXCLUDED.nic_out_mbps,
          nic_in_mbps = EXCLUDED.nic_in_mbps,
          disk_iowait_pct = EXCLUDED.disk_iowait_pct,
          live_streams = EXCLUDED.live_streams,
          vod_sessions = EXCLUDED.vod_sessions,
          http_sessions = EXCLUDED.http_sessions,
          rtmp_sessions = EXCLUDED.rtmp_sessions,
          health = EXCLUDED.health,
          raw_json = EXCLUDED.raw_json,
          disk_used_pct = EXCLUDED.disk_used_pct,
          fs_free_gb = EXCLUDED.fs_free_gb,
          heap_used_pct = EXCLUDED.heap_used_pct,
          gc_pause_ms = EXCLUDED.gc_pause_ms,
          jvm_uptime_sec = EXCLUDED.jvm_uptime_sec,
          hls_segment_latency_ms = EXCLUDED.hls_segment_latency_ms
      `, [
        metric.node_id, metric.collected_at, metric.cpu_pct, metric.mem_pct,
        metric.nic_out_mbps, metric.nic_in_mbps, metric.disk_iowait_pct,
        metric.live_streams, metric.vod_sessions, metric.http_sessions,
        metric.rtmp_sessions, metric.health, JSON.stringify(metric.raw_json),
        metric.disk_used_pct, metric.fs_free_gb, metric.heap_used_pct,
        metric.gc_pause_ms, metric.jvm_uptime_sec, metric.hls_segment_latency_ms
      ]);

      // 트리거가 자동으로 wowza_metric_latest를 업데이트하므로 별도 처리 불필요

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // Wowza API 응답에서 메트릭 추출 메서드들
  private extractCpuUsage(data: any): number {
    return data?.systemInfo?.cpuUsage || 0;
  }

  private extractMemoryUsage(data: any): number {
    return data?.systemInfo?.memoryUsage || 0;
  }

  private extractNetworkOut(data: any): number {
    return data?.systemInfo?.networkOutMbps || 0;
  }

  private extractNetworkIn(data: any): number {
    return data?.systemInfo?.networkInMbps || 0;
  }

  private extractDiskIoWait(data: any): number {
    return data?.systemInfo?.diskIoWait || 0;
  }

  private extractLiveStreams(data: any): number {
    return data?.applications?.live?.instances?.length || 0;
  }

  private extractVodSessions(data: any): number {
    return data?.applications?.vod?.instances?.length || 0;
  }

  private extractHttpSessions(data: any): number {
    return data?.applications?.http?.instances?.length || 0;
  }

  private extractRtmpSessions(data: any): number {
    return data?.applications?.rtmp?.instances?.length || 0;
  }

  private determineHealth(data: any): string {
    const cpu = this.extractCpuUsage(data);
    const mem = this.extractMemoryUsage(data);
    const diskUsed = this.extractDiskUsedPct(data);
    const heapUsed = this.extractHeapUsedPct(data);
    
    if (cpu > 95 || mem > 95 || diskUsed > 95 || heapUsed > 95) return 'down';
    if (cpu > 90 || mem > 90 || diskUsed > 90 || heapUsed > 90) return 'degraded';
    return 'ok';
  }

  // 확장된 메트릭 추출 메서드들
  private extractDiskUsedPct(data: any): number {
    return data?.systemInfo?.diskUsage?.usedPercent || 0;
  }

  private extractFsFreeGb(data: any): number {
    return data?.systemInfo?.diskUsage?.freeGb || 0;
  }

  private extractHeapUsedPct(data: any): number {
    return data?.jvmInfo?.heapUsage?.usedPercent || 0;
  }

  private extractGcPauseMs(data: any): number {
    return data?.jvmInfo?.gcInfo?.pauseTimeMs || 0;
  }

  private extractJvmUptimeSec(data: any): number {
    return data?.jvmInfo?.uptimeSeconds || 0;
  }

  private extractHlsSegmentLatencyMs(data: any): number {
    return data?.applications?.live?.hlsSegmentLatencyMs || 0;
  }
}
