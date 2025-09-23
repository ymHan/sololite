import {
  Entity,
  Column,
  ManyToOne,
  Index
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
// import { Device } from './device.entity';

export enum HealthCheckType {
  REACHABILITY = 'reachability',
  RTT = 'rtt',
  TEMPERATURE = 'temperature',
  SD_CARD = 'sd_card',
  ALARM = 'alarm',
  STREAM_QUALITY = 'stream_quality',
  DISK_SPACE = 'disk_space',
}

@Entity('health_checks')
export class HealthCheck extends BaseEntity {
    @Column({ name: 'device_id' })
    deviceId: string;

  @Column({ name: 'check_type', type: 'enum', enum: HealthCheckType })
  checkType: HealthCheckType;

  @Column({ name: 'status' })
  status: string; // 'healthy', 'warning', 'critical', 'unknown'

  @Column({ name: 'value', nullable: true })
  value: string;

  @Column({ name: 'unit', nullable: true })
  unit: string;

  @Column({ name: 'threshold_warning', nullable: true })
  thresholdWarning: number;

  @Column({ name: 'threshold_critical', nullable: true })
  thresholdCritical: number;

  @Column({ name: 'message', nullable: true })
  message: string;

  @Column({ name: 'details', type: 'jsonb', nullable: true })
  details: any;

  @Column({ name: 'checked_at' })
  checkedAt: Date;

  @Column({ name: 'next_check_at', nullable: true })
  nextCheckAt: Date;

  @Column({ name: 'is_enabled', default: true })
  isEnabled: boolean;

        // Relations
  @ManyToOne('Device', 'healthChecks', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  device: any;
}