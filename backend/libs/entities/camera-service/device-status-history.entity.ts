import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Device } from './device.entity';
import { CameraStatus } from './device.entity';

@Entity('device_status_history', { schema: 'camera' })
export class DeviceStatusHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'device_id', type: 'uuid' })
  deviceId: string;

  @Column({ name: 'previous_status', type: 'enum', enum: CameraStatus })
  previousStatus: CameraStatus;

  @Column({ name: 'new_status', type: 'enum', enum: CameraStatus })
  newStatus: CameraStatus;

  @CreateDateColumn({ name: 'changed_at' })
  changedAt: Date;

  @Column({ name: 'changed_by', type: 'text', nullable: true })
  changedBy: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  // Relations
  @ManyToOne(() => Device, device => device.statusHistory)
  @JoinColumn({ name: 'device_id' })
  device: Device;
}
