import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

export enum AlertLevel {
  INFO = 'info',
  WARNING = 'warning',
  ERROR = 'error',
  CRITICAL = 'critical',
}

@Entity('alerts')
@Index(['serverId'])
@Index(['streamId'])
@Index(['level'])
@Index(['isResolved'])
@Index(['createdAt'])
export class Alert {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'server_id', type: 'uuid', nullable: true })
  serverId: string;

  @Column({ name: 'stream_id', type: 'uuid', nullable: true })
  streamId: string;

  @Column({
    type: 'enum',
    enum: AlertLevel,
  })
  level: AlertLevel;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ name: 'metric_type', type: 'varchar', length: 100, nullable: true })
  metricType: string;

  @Column({ name: 'threshold_value', type: 'decimal', precision: 10, scale: 4, nullable: true })
  thresholdValue: number;

  @Column({ name: 'actual_value', type: 'decimal', precision: 10, scale: 4, nullable: true })
  actualValue: number;

  @Column({ name: 'is_resolved', type: 'boolean', default: false })
  isResolved: boolean;

  @Column({ name: 'resolved_at', type: 'timestamp', nullable: true })
  resolvedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne('WowzaServer', 'alerts')
  @JoinColumn({ name: 'server_id' })
  server: any;

  @ManyToOne('Stream', 'alerts')
  @JoinColumn({ name: 'stream_id' })
  stream: any;
}
