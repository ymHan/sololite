import {
  Entity,
  Column,
  Index,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

@Entity('monitoring_configs', { schema: 'wza_monitor_service' })
@Index(['serverId'])
@Index(['createdAt'])
export class MonitoringConfig extends BaseEntity {
    @Column({ name: 'server_id', type: 'uuid' })
  serverId: string;

  @Column({ name: 'check_interval', type: 'int', default: 60 })
  checkInterval: number;

  @Column({ name: 'cpu_threshold', type: 'decimal', precision: 5, scale: 2, default: 80 })
  cpuThreshold: number;

  @Column({ name: 'memory_threshold', type: 'decimal', precision: 5, scale: 2, default: 80 })
  memoryThreshold: number;

  @Column({ name: 'disk_threshold', type: 'decimal', precision: 5, scale: 2, default: 90 })
  diskThreshold: number;

  @Column({ name: 'bandwidth_threshold', type: 'decimal', precision: 10, scale: 2, default: 1000 })
  bandwidthThreshold: number;

  @Column({ name: 'latency_threshold', type: 'decimal', precision: 8, scale: 3, default: 1000 })
  latencyThreshold: number;

  @Column({ name: 'enable_alerts', type: 'boolean', default: true })
  enableAlerts: boolean;

  @Column({ name: 'alert_email', type: 'varchar', length: 255, nullable: true })
  alertEmail: string;

  @Column({ name: 'alert_webhook', type: 'varchar', length: 500, nullable: true })
  alertWebhook: string;

      // Relations
  @ManyToOne('WowzaServer', 'configs')
  @JoinColumn({ name: 'server_id' })
  server: any;
}
