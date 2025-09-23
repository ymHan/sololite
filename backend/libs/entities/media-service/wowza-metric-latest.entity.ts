import {
  Entity, PrimaryColumn, Column, ManyToOne, JoinColumn
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
import { WowzaNode } from './wowza-node.entity';

@Entity('wowza_metric_latest')
export class WowzaMetricLatest extends BaseEntity {
  @PrimaryColumn({ type: 'bigint' })
  node_id: number;

  @Column({ type: 'timestamp with time zone' })
  collected_at: Date;

  @Column({ type: 'numeric', precision: 5, scale: 2, nullable: true })
  cpu_pct: number;

  @Column({ type: 'numeric', precision: 5, scale: 2, nullable: true })
  mem_pct: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  nic_out_mbps: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  nic_in_mbps: number;

  @Column({ type: 'numeric', precision: 5, scale: 2, nullable: true })
  disk_iowait_pct: number;

  @Column({ type: 'integer', nullable: true })
  live_streams: number;

  @Column({ type: 'integer', nullable: true })
  vod_sessions: number;

  @Column({ type: 'integer', nullable: true })
  http_sessions: number;

  @Column({ type: 'integer', nullable: true })
  rtmp_sessions: number;

  @Column({ type: 'text', nullable: true })
  health: string;

  @Column({ type: 'numeric', precision: 8, scale: 3, nullable: true })
  router_score: number;

  @Column({ type: 'timestamp with time zone', default: () => 'now()' })
  updatedAt: Date;

  // 확장된 메트릭 필드들
  @Column({ type: 'numeric', precision: 5, scale: 2, nullable: true })
  disk_used_pct: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  fs_free_gb: number;

  @Column({ type: 'numeric', precision: 5, scale: 2, nullable: true })
  heap_used_pct: number;

  @Column({ type: 'integer', nullable: true })
  gc_pause_ms: number;

  @Column({ type: 'bigint', nullable: true })
  jvm_uptime_sec: number;

  @Column({ type: 'integer', nullable: true })
  hls_segment_latency_ms: number;

  // Relations
  @ManyToOne(() => WowzaNode, node => node.metrics_latest)
  @JoinColumn({ name: 'node_id' })
  node: WowzaNode;
}
