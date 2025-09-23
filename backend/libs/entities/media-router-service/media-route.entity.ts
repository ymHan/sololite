import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';

export enum RouteStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  MAINTENANCE = 'maintenance',
  ERROR = 'error',
}

export enum RouteType {
  RTMP = 'rtmp',
  HLS = 'hls',
  DASH = 'dash',
  WEBRTC = 'webrtc',
  RTSP = 'rtsp',
}

@Entity('media_routes')
@Index(['sourceCameraId'])
@Index(['status'])
@Index(['type'])
@Index(['createdAt'])
export class MediaRoute {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description?: string;

  @Column({ name: 'source_camera_id', type: 'uuid' })
  @Index()
  sourceCameraId: string;

  @Column({ 
    name: 'type', 
    type: 'enum', 
    enum: RouteType 
  })
  type: RouteType;

  @Column({ name: 'target_url', type: 'varchar', length: 500 })
  targetUrl: string;

  @Column({ name: 'stream_key', type: 'varchar', length: 255 })
  streamKey: string;

  @Column({ name: 'bitrate', type: 'integer' })
  bitrate: number;

  @Column({ name: 'resolution', type: 'varchar', length: 50 })
  resolution: string;

  @Column({ name: 'framerate', type: 'integer' })
  framerate: number;

  @Column({ name: 'codec', type: 'varchar', length: 50 })
  codec: string;

  @Column({ name: 'quality', type: 'varchar', length: 50 })
  quality: string;

  @Column({ 
    name: 'status', 
    type: 'enum', 
    enum: RouteStatus,
    default: RouteStatus.INACTIVE 
  })
  status: RouteStatus;

  @Column({ name: 'settings', type: 'jsonb', nullable: true })
  settings?: Record<string, any>;

  @Column({ name: 'tags', type: 'text', array: true, nullable: true })
  tags?: string[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date;

  // Relations
  @OneToMany('MediaStream', 'route')
  streams: any[];

  @OneToMany('RouteMetric', 'route')
  metrics: any[];

  @OneToMany('RouteLog', 'route')
  logs: any[];
}
