import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Device } from './device.entity';

@Entity('health_checks')
export class HealthCheck {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'device_id', type: 'uuid' })
  deviceId: string;

  @Column({ name: 'checked_at', type: 'timestamptz' })
  checkedAt: Date;

  @Column({ type: 'boolean', nullable: true })
  reachable: boolean | null;

  @Column({ name: 'rtt_ms', type: 'integer', nullable: true })
  rttMs: number | null;

  @Column({ name: 'temperature_c', type: 'numeric', precision: 5, scale: 2, nullable: true })
  temperatureC: number | null;

  @Column({ name: 'sd_health', type: 'text', nullable: true })
  sdHealth: string | null;

  @Column({ name: 'last_alarm_code', type: 'text', nullable: true })
  lastAlarmCode: string | null;

  @Column({ type: 'jsonb', nullable: true })
  extra: Record<string, any> | null;

  @Column({ type: 'boolean', default: false })
  isHealthy: boolean;

  @Column({ type: 'text', nullable: true })
  status: string | null;

  @Column({ name: 'response_time', type: 'integer', nullable: true })
  responseTime: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;

  // Relations
  @ManyToOne(() => Device, (device) => device.healthChecks)
  @JoinColumn({ name: 'device_id' })
  device: Device;
}
