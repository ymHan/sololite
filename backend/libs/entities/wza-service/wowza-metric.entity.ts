import {
  Entity,
  Column,
  Index
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';

@Entity('wowza_metric')
@Index(['nodeId', 'collectedAt'], { where: 'node_id IS NOT NULL' })
@Index(['health'], { where: 'health IS DISTINCT FROM \'ok\'' })
export class WowzaMetricEntity extends BaseEntity {
    @Column({ type: 'bigint' })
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

  @Column({ type: 'jsonb', nullable: true })
  rawJson: any;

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
