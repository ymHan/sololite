import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
// import { Model } from './model.entity';
// import { NetworkInterface } from './network-interface.entity';
// import { StreamProfile } from './stream-profile.entity';
// import { PublishTarget } from './publish-target.entity';
// import { HealthCheck } from './health-check.entity';
// import { DeviceStatusHistory } from './device-status-history.entity';

export enum CameraStatus {
  PROVISIONED = 'provisioned',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  MAINTENANCE = 'maintenance',
  ERROR = 'error',
}

@Entity('devices')
@Index(['partnerId'])
@Index(['status'])
@Index(['cameraKey'])
export class Device extends BaseEntity {
    @Column({ type: 'uuid' })
  partnerId: string;

  @Column({ type: 'uuid' })
  modelId: string;

  @Column({ type: 'text', unique: true })
  cameraKey: string;

  @Column({ type: 'text', nullable: true })
  name: string;

  @Column({
    type: 'enum',
    enum: CameraStatus,
    default: CameraStatus.PROVISIONED,
  })
  status: CameraStatus;

  @Column({ type: 'text', nullable: true })
  credentialUsername: string;

  @Column({ type: 'text', nullable: true })
  locationLabel: string;

  @Column({ type: 'numeric', precision: 9, scale: 6, nullable: true })
  latitude: number;

  @Column({ type: 'numeric', precision: 9, scale: 6, nullable: true })
  longitude: number;

  @Column({ type: 'numeric', precision: 5, scale: 2, nullable: true })
  installHeightM: number;

  @Column({ type: 'numeric', precision: 6, scale: 2, nullable: true })
  orientationDeg: number;

  @Column({ type: 'text', array: true, nullable: true })
  tags: string[];

  @Column({ type: 'jsonb', nullable: true })
  meta: any;

        // Relations
  @ManyToOne('Model', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'modelId' })
  model: any;

  @OneToMany('NetworkInterface', 'device')
  networkInterfaces: any[];

  @OneToMany('StreamProfile', 'device')
  streamProfiles: any[];

  @OneToMany('PublishTarget', 'device')
  publishTargets: any[];

  @OneToMany('HealthCheck', 'device')
  healthChecks: any[];

  @OneToMany('DeviceStatusHistory', 'device')
  statusHistory: any[];
}