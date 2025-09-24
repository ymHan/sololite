import {
  Entity,
  PrimaryColumn,
  Column,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

@Entity('wowza_metric_latest')
@Index(['collectedAt'], { where: 'collected_at IS NOT NULL' })
@Index(['routerScore', 'collectedAt'], { where: 'router_score IS NOT NULL' })
export class WowzaMetricLatestEntity extends BaseEntity {
  @PrimaryColumn({ type: 'bigint' })
  nodeId: number;

  @Column({ type: 'timestamptz' })
  collectedAt: Date;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  cpuPct: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  memPct: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  nicOutMbps: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  nicInMbps: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  diskIowaitPct: number;

  @Column({ type: 'int', nullable: true })
  liveStreams: number;

  @Column({ type: 'int', nullable: true })
  vodSessions: number;

  @Column({ type: 'int', nullable: true })
  httpSessions: number;

  @Column({ type: 'int', nullable: true })
  rtmpSessions: number;

  @Column({ type: 'text', nullable: true })
  health: string;

  @Column({ type: 'decimal', precision: 8, scale: 3, nullable: true })
  routerScore: number;

    @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  diskUsedPct: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  fsFreeGb: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  heapUsedPct: number;

  @Column({ type: 'int', nullable: true })
  gcPauseMs: number;

  @Column({ type: 'bigint', nullable: true })
  jvmUptimeSec: number;

  @Column({ type: 'int', nullable: true })
  hlsSegmentLatencyMs: number;
}
