import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Model } from './model.entity';
import { NetworkInterface } from './network-interface.entity';
import { StreamProfile } from './stream-profile.entity';
import { PublishTarget } from './publish-target.entity';
import { Firmware } from './firmware.entity';
import { HealthCheck } from './health-check.entity';

export enum CameraStatus {
  PROVISIONED = 'provisioned',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  DECOMMISSIONED = 'decommissioned',
}

@Entity('devices')
export class Device {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'partner_id', type: 'uuid' })
  partnerId: string;

  @Column({ name: 'model_id', type: 'uuid' })
  modelId: string;

  @Column({ name: 'camera_key', type: 'text', unique: true })
  cameraKey: string;

  @Column({ type: 'text', nullable: true })
  name: string | null;

  @Column({ type: 'enum', enum: CameraStatus, default: CameraStatus.PROVISIONED })
  status: CameraStatus;

  @Column({ name: 'credential_username', type: 'text', nullable: true })
  credentialUsername: string | null;

  @Column({ name: 'location_label', type: 'text', nullable: true })
  locationLabel: string | null;

  @Column({ type: 'numeric', precision: 9, scale: 6, nullable: true })
  latitude: number | null;

  @Column({ type: 'numeric', precision: 9, scale: 6, nullable: true })
  longitude: number | null;

  @Column({ name: 'install_height_m', type: 'numeric', precision: 5, scale: 2, nullable: true })
  installHeightM: number | null;

  @Column({ name: 'orientation_deg', type: 'numeric', precision: 6, scale: 2, nullable: true })
  orientationDeg: number | null;

  @Column({ type: 'text', array: true, nullable: true })
  tags: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  meta: Record<string, any> | null;

  @Column({ name: 'model_code', type: 'text', nullable: true })
  modelCode: string | null;

  @Column({ name: 'firmware_version', type: 'text', nullable: true })
  firmwareVersion: string | null;

  @Column({ name: 'firmware_id', type: 'uuid', nullable: true })
  firmwareId: string | null;

  @Column({ type: 'text', nullable: true })
  location: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;

  // Relations
  @ManyToOne(() => Model, (model) => model.devices)
  @JoinColumn({ name: 'model_id' })
  model: Model;

  @OneToMany(() => NetworkInterface, (nic) => nic.device)
  networkInterfaces: NetworkInterface[];

  @OneToMany(() => StreamProfile, (profile) => profile.device)
  streamProfiles: StreamProfile[];

  @OneToMany(() => PublishTarget, (target) => target.device)
  publishTargets: PublishTarget[];

  @OneToMany(() => Firmware, (firmware) => firmware.device)
  firmwares: Firmware[];

  @OneToMany(() => HealthCheck, (health) => health.device)
  healthChecks: HealthCheck[];
}
