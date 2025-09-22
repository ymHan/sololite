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

export enum PublishProtocol {
  RTMP = 'rtmp',
  RTSP = 'rtsp',
  SRT = 'srt',
  RIST = 'rist',
}

@Entity('publish_targets')
export class PublishTarget {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'device_id' })
  @Index()
  deviceId: string;

  @Column({ name: 'target_name' })
  targetName: string;

  @Column({ name: 'protocol', type: 'enum', enum: PublishProtocol })
  protocol: PublishProtocol;

  @Column({ name: 'server_url' })
  serverUrl: string;

  @Column({ name: 'stream_key', nullable: true })
  streamKey: string;

  @Column({ name: 'username', nullable: true })
  username: string;

  @Column({ name: 'password', nullable: true })
  password: string;

  @Column({ name: 'port', nullable: true })
  port: number;

  @Column({ name: 'path', nullable: true })
  path: string;

  @Column({ name: 'is_enabled', default: true })
  isEnabled: boolean;

  @Column({ name: 'is_primary', default: false })
  isPrimary: boolean;

  @Column({ name: 'retry_count', default: 3 })
  retryCount: number;

  @Column({ name: 'timeout_seconds', default: 30 })
  timeoutSeconds: number;

  @Column({ name: 'last_connected_at', nullable: true })
  lastConnectedAt: Date;

  @Column({ name: 'connection_status', default: 'disconnected' })
  connectionStatus: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;

  // Relations
  @ManyToOne('Device', 'publishTargets', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  device: any;
}