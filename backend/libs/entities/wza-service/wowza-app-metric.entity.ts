import {
  Entity,
  PrimaryColumn,
  Column
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

@Entity('wowza_app_metric')
export class WowzaAppMetricEntity extends BaseEntity {
  @PrimaryColumn({ type: 'bigint' })
  nodeId: number;

  @PrimaryColumn({ type: 'text' })
  appName: string;

  @PrimaryColumn({ type: 'timestamptz' })
  collectedAt: Date;

  @Column({ type: 'int', nullable: true })
  liveStreams: number;

  @Column({ type: 'int', nullable: true })
  hlsSessions: number;

  @Column({ type: 'int', nullable: true })
  rtmpSessions: number;

  @Column({ type: 'int', nullable: true })
  dvrBacklogSec: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  egressMbps: number;

  @Column({ type: 'int', nullable: true })
  errors5m: number;
}
