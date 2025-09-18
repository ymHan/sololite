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

export enum StreamRole {
  MAIN = 'main',
  SUB1 = 'sub1',
  SUB2 = 'sub2',
  SUB3 = 'sub3',
}

@Entity('stream_profiles')
export class StreamProfile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'device_id', type: 'uuid' })
  deviceId: string;

  @Column({ type: 'enum', enum: StreamRole })
  role: StreamRole;

  @Column({ type: 'text' })
  codec: string;

  @Column({ type: 'text' })
  resolution: string;

  @Column({ type: 'integer' })
  fps: number;

  @Column({ name: 'bitrate_kbps', type: 'integer', nullable: true })
  bitrateKbps: number | null;

  @Column({ type: 'integer', nullable: true })
  bitrate: number | null;

  @Column({ type: 'integer', nullable: true })
  gop: number | null;

  @Column({ name: 'profile_name', type: 'text', nullable: true })
  profileName: string | null;

  @Column({ name: 'rotation_deg', type: 'integer', nullable: true })
  rotationDeg: number | null;

  @Column({ name: 'roi_regions', type: 'jsonb', nullable: true })
  roiRegions: Record<string, any> | null;

  @Column({ name: 'dnr_3d', type: 'boolean', nullable: true })
  dnr3d: boolean | null;

  @Column({ name: 'wdr_mode', type: 'text', nullable: true })
  wdrMode: string | null;

  @Column({ name: 'ssa_enabled', type: 'boolean', nullable: true })
  ssaEnabled: boolean | null;

  @Column({ name: 'smart_codec', type: 'boolean', nullable: true })
  smartCodec: boolean | null;

  @Column({ name: 'ai_codec', type: 'boolean', nullable: true })
  aiCodec: boolean | null;

  @Column({ type: 'jsonb', nullable: true })
  extra: Record<string, any> | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;

  // Relations
  @ManyToOne(() => Device, (device) => device.streamProfiles)
  @JoinColumn({ name: 'device_id' })
  device: Device;
}
