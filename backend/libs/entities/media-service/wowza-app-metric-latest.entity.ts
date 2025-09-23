import {
  Entity, PrimaryColumn, Column, ManyToOne, JoinColumn
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
import { WowzaNode } from './wowza-node.entity';

@Entity('wowza_app_metric_latest')
export class WowzaAppMetricLatest extends BaseEntity {
  @PrimaryColumn({ type: 'bigint' })
  node_id: number;

  @PrimaryColumn({ type: 'text' })
  app_name: string;

  @Column({ type: 'timestamp with time zone' })
  collected_at: Date;

  @Column({ type: 'integer', nullable: true })
  live_streams: number;

  @Column({ type: 'integer', nullable: true })
  hls_sessions: number;

  @Column({ type: 'integer', nullable: true })
  rtmp_sessions: number;

  @Column({ type: 'integer', nullable: true })
  dvr_backlog_sec: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  egress_mbps: number;

  @Column({ type: 'integer', nullable: true })
  errors_5m: number;

  // Relations
  @ManyToOne(() => WowzaNode, node => node.app_metrics_latest)
  @JoinColumn({ name: 'node_id' })
  node: WowzaNode;
}
