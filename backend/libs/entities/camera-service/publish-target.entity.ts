import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Device } from './device.entity';

export enum PublishProtocol {
  RTMP = 'rtmp',
  RTSP = 'rtsp',
  SRT = 'srt',
  RIST = 'rist'
}

@Entity('publish_targets', { schema: 'camera' })
export class PublishTarget {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'device_id', type: 'uuid' })
  deviceId: string;

  @Column({ type: 'enum', enum: PublishProtocol, default: PublishProtocol.RTMP })
  protocol: PublishProtocol;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text' })
  host: string;

  @Column({ type: 'integer', nullable: true })
  port: number | null;

  @Column({ type: 'text', nullable: true })
  app: string | null;

  @Column({ name: 'stream_key', type: 'text', nullable: true })
  streamKey: string | null;

  @Column({ name: 'username_ref', type: 'text', nullable: true })
  usernameRef: string | null;

  @Column({ type: 'text', nullable: true })
  querystring: string | null;

  @Column({ name: 'is_primary', type: 'boolean', default: false })
  isPrimary: boolean;

  @Column({ type: 'boolean', default: true })
  enabled: boolean;

  @Column({ type: 'integer', default: 100 })
  priority: number;

  @Column({ type: 'jsonb', nullable: true })
  extra: Record<string, any> | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;

  // Relations
  @ManyToOne(() => Device, device => device.publishTargets)
  @JoinColumn({ name: 'device_id' })
  device: Device;
}
