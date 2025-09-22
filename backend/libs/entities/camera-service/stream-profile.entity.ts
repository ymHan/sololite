import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';
// import { Device } from './device.entity';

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

  @Column({ name: 'device_id' })
  @Index()
  deviceId: string;

  @Column({ name: 'profile_name' })
  profileName: string;

  @Column({ name: 'stream_role', type: 'enum', enum: StreamRole })
  streamRole: StreamRole;

  @Column({ name: 'resolution_width' })
  resolutionWidth: number;

  @Column({ name: 'resolution_height' })
  resolutionHeight: number;

  @Column({ name: 'frame_rate' })
  frameRate: number;

  @Column({ name: 'bitrate_kbps' })
  bitrateKbps: number;

  @Column({ name: 'codec', default: 'H264' })
  codec: string;

  @Column({ name: 'quality_level', default: 'medium' })
  qualityLevel: string;

  @Column({ name: 'is_enabled', default: true })
  isEnabled: boolean;

  @Column({ name: 'is_default', default: false })
  isDefault: boolean;

  @Column({ name: 'stream_url', nullable: true })
  streamUrl: string;

  @Column({ name: 'rtsp_path', nullable: true })
  rtspPath: string;

  @Column({ name: 'authentication_required', default: false })
  authenticationRequired: boolean;

  @Column({ name: 'username', nullable: true })
  username: string;

  @Column({ name: 'password', nullable: true })
  password: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;

  // Relations
  @ManyToOne('Device', 'streamProfiles', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  device: any;
}