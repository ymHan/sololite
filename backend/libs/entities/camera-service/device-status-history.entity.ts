import {
  Entity,
  Column,
  ManyToOne,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
// import { Device } from './device.entity';

@Entity('device_status_history', { schema: 'monitoring' })
export class DeviceStatusHistory extends BaseEntity {
    @Column({ name: 'device_id' })
    deviceId: string;

  @Column({ name: 'status' })
    status: string;

  @Column({ name: 'previous_status', nullable: true })
  previousStatus: string;

  @Column({ name: 'reason', nullable: true })
  reason: string;

  @Column({ name: 'message', nullable: true })
  message: string;

  @Column({ name: 'metadata', type: 'jsonb', nullable: true })
  metadata: any;

  @Column({ name: 'duration_seconds', nullable: true })
  durationSeconds: number;

  @Column({ name: 'changed_at' })
    changedAt: Date;

        // Relations
  @ManyToOne('Device', 'statusHistory', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  device: any;
}