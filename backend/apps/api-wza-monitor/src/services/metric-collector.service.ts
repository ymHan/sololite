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
  raw_json: Record<string, unknown>;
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
    @InjectQueue('wowza-metrics') private readonly _metricsQueue: Queue,
    private readonly _db: DataSource,
  ) {
    // TODO: 실제 구현에서 _metricsQueue와 _db 사용
  }

  /**
   * 10초마다 메트릭 수집 작업을 큐에 추가
   */
  @Cron(CronExpression.EVERY_10_SECONDS)
  async scheduleMetricCollection() {
    try {
      // 활성화된 모든 노드 조회
      const nodes = await this._db.query(`
        SELECT id, name, host, api_port 
        FROM wowza_node 
        WHERE enabled = true
      `);

      // 각 노드별로 메트릭 수집 작업 추가
      for (const node of nodes) {
        await this._metricsQueue.add(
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
      this.logger.error('Failed to schedule metric collection:', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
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
      const auth = {
        username: process.env.WOWZA_API_USER || 'solo',
        password: process.env.WOWZA_API_PASS || 'solo@.12',
      };

      // 기본 서버 상태만 수집 (안정적인 엔드포인트)
      const statusResponse = await axios.get(
        `http://${host}:${apiPort}/v2/servers/_defaultServer_/status`,
        {
          timeout: 5000,
          auth,
        },
      );

      const statusData = statusResponse.data;

      const collectedAt = new Date();

      // 메트릭 데이터 파싱
      const metric: WowzaMetric = {
        node_id: nodeId,
        collected_at: collectedAt,
        cpu_pct: this.extractCpuUsage(statusData),
        mem_pct: this.extractMemoryUsage(statusData),
        nic_out_mbps: this.extractNetworkOut(statusData),
        nic_in_mbps: this.extractNetworkIn(statusData),
        disk_iowait_pct: this.extractDiskIoWait(statusData),
        live_streams: this.extractLiveStreams(statusData),
        vod_sessions: this.extractVodSessions(statusData),
        http_sessions: this.extractHttpSessions(statusData),
        rtmp_sessions: this.extractRtmpSessions(statusData),
        health: this.determineHealth(statusData),
        raw_json: statusData,
        // 확장된 메트릭 필드들
        disk_used_pct: this.extractDiskUsedPct(statusData),
        fs_free_gb: this.extractFsFreeGb(statusData),
        heap_used_pct: this.extractHeapUsedPct(statusData),
        gc_pause_ms: this.extractGcPauseMs(statusData),
        jvm_uptime_sec: this.extractJvmUptimeSec(statusData),
        hls_segment_latency_ms: this.extractHlsSegmentLatencyMs(statusData),
      };

      // DB에 저장
      await this.saveMetric(metric);

      this.logger.debug(
        `Collected metrics for node ${nodeName}: CPU=${metric.cpu_pct}%, Streams=${metric.live_streams}`,
      );
      return metric;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;

      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNREFUSED') {
          this.logger.warn(`Connection refused for node ${nodeName} (${host}:${apiPort})`);
        } else if (error.code === 'ETIMEDOUT') {
          this.logger.warn(`Timeout connecting to node ${nodeName} (${host}:${apiPort})`);
        } else if (error.response?.status === 401) {
          this.logger.error(`Authentication failed for node ${nodeName} (${host}:${apiPort})`);
        } else if (error.response?.status === 404) {
          this.logger.warn(`API endpoint not found for node ${nodeName} (${host}:${apiPort})`);
        } else {
          this.logger.error(
            `HTTP error ${error.response?.status} for node ${nodeName}: ${errorMessage}`,
          );
        }
      } else {
        this.logger.error(`Unexpected error collecting metrics for node ${nodeName}:`, {
          error: errorMessage,
          stack: errorStack,
        });
      }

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
        raw_json: { error: errorMessage, timestamp: new Date().toISOString() },
      };

      try {
        await this.saveMetric(failedMetric);
      } catch (saveError) {
        this.logger.error(`Failed to save failed metric for node ${nodeName}:`, saveError);
      }

      return null;
    }
  }

  /**
   * 메트릭을 DB에 저장하고 최신 테이블 업데이트
   */
  private async saveMetric(metric: WowzaMetric) {
    const queryRunner = this._db.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // wowza_metric 테이블에 저장 (트리거가 자동으로 wowza_metric_latest 업데이트)
      await queryRunner.query(
        `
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
      `,
        [
          metric.node_id,
          metric.collected_at,
          metric.cpu_pct,
          metric.mem_pct,
          metric.nic_out_mbps,
          metric.nic_in_mbps,
          metric.disk_iowait_pct,
          metric.live_streams,
          metric.vod_sessions,
          metric.http_sessions,
          metric.rtmp_sessions,
          metric.health,
          JSON.stringify(metric.raw_json),
          metric.disk_used_pct,
          metric.fs_free_gb,
          metric.heap_used_pct,
          metric.gc_pause_ms,
          metric.jvm_uptime_sec,
          metric.hls_segment_latency_ms,
        ],
      );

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
  private extractCpuUsage(_data: Record<string, unknown>): number {
    // Wowza API 응답에는 CPU 사용률이 없으므로 시스템 명령어로 수집 필요
    // 임시로 0 반환 (실제 구현 시 별도 시스템 메트릭 수집 필요)

    return 0;
  }

  private extractMemoryUsage(_data: Record<string, unknown>): number {
    // 메모리 사용률 계산: (totalMemory - availableMemory) / totalMemory * 100
    const totalMemory = Number(_data?.totalMemory) || 0;
    const availableMemory = Number(_data?.availableMemory) || 0;
    if (totalMemory === 0) return 0;
    // 소수점 둘째자리까지 반올림한 number 타입 반환
    return Math.round(((totalMemory - availableMemory) / totalMemory) * 100 * 100) / 100;
  }

  private extractNetworkOut(_data: Record<string, unknown>): number {
    // 네트워크 송신 대역폭 - Wowza API에서 직접 제공하지 않음
    // 시스템 명령어로 수집 필요
    return 0;
  }

  private extractNetworkIn(_data: Record<string, unknown>): number {
    // 네트워크 수신 대역폭 - Wowza API에서 직접 제공하지 않음
    // 시스템 명령어로 수집 필요
    return 0;
  }

  private extractDiskIoWait(_data: Record<string, unknown>): number {
    // 디스크 I/O 대기 시간 - Wowza API에서 직접 제공하지 않음
    // 시스템 명령어로 수집 필요
    return 0;
  }

  private extractLiveStreams(_data: Record<string, unknown>): number {
    // 현재 연결 수를 라이브 스트림으로 간주 (실제 구현 시 더 정확한 로직 필요)
    return Number(_data?.currentConnections) || 0;
  }

  private extractVodSessions(_data: Record<string, unknown>): number {
    // VOD 세션 수 - 현재 API 응답에서 직접 제공하지 않음
    return 0;
  }

  private extractHttpSessions(_data: Record<string, unknown>): number {
    // HTTP 세션 수 - 현재 API 응답에서 직접 제공하지 않음
    // 실제 구현 시 별도 API 호출 필요
    return 0;
  }

  private extractRtmpSessions(_data: Record<string, unknown>): number {
    // RTMP 세션 수 - 현재 API 응답에서 직접 제공하지 않음
    // 실제 구현 시 별도 API 호출 필요
    return 0;
  }

  private determineHealth(_data: Record<string, unknown>): string {
    // 현재 사용 가능한 메트릭으로 헬스 상태 판단
    const mem = this.extractMemoryUsage(_data);
    const heapUsed = this.extractHeapUsedPct(_data);

    // 메모리 사용률이 95% 이상이면 down
    if (mem > 95 || heapUsed > 95) return 'down';

    // 메모리 사용률이 90% 이상이면 degraded
    if (mem > 90 || heapUsed > 90) return 'degraded';

    // 서버가 응답하고 있으면 ok
    if (_data?.serverName && _data?.serverVersion) return 'ok';

    return 'unknown';
  }

  // 확장된 메트릭 추출 메서드들
  private extractDiskUsedPct(_data: Record<string, unknown>): number {
    // 디스크 사용률 - Wowza API에서 직접 제공하지 않음
    // 시스템 명령어로 수집 필요
    return 0;
  }

  private extractFsFreeGb(_data: Record<string, unknown>): number {
    // 파일시스템 여유 공간 - Wowza API에서 직접 제공하지 않음
    // 시스템 명령어로 수집 필요
    return 0;
  }

  private extractHeapUsedPct(_data: Record<string, unknown>): number {
    // JVM 힙 사용률 계산: (totalMemory - availableMemory) / totalMemory * 100
    const totalMemory = Number(_data?.totalMemory) || 0;
    const availableMemory = Number(_data?.availableMemory) || 0;
    if (totalMemory === 0) return 0;
    // 소수점 둘째자리까지 반올림한 number 타입 반환
    return Math.round(((totalMemory - availableMemory) / totalMemory) * 100 * 100) / 100;
  }

  private extractGcPauseMs(_data: Record<string, unknown>): number {
    // GC 일시정지 시간 - Wowza API에서 직접 제공하지 않음
    // JVM 메트릭 수집 필요
    return 0;
  }

  private extractJvmUptimeSec(_data: Record<string, unknown>): number {
    // JVM 가동 시간 (초)
    return Number(_data?.timeRunning) || 0;
  }

  private extractHlsSegmentLatencyMs(_data: Record<string, unknown>): number {
    // HLS 세그먼트 지연 시간 - Wowza API에서 직접 제공하지 않음
    // 애플리케이션별 메트릭 수집 필요
    return 0;
  }
}
