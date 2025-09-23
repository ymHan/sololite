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

export enum StreamStatus {
  CREATED = 'created',
  STARTING = 'starting',
  ACTIVE = 'active',
  STOPPING = 'stopping',
  STOPPED = 'stopped',
  ERROR = 'error',
}

export enum StreamType {
  LIVE = 'live',
  RECORDED = 'recorded',
  VOD = 'vod',
}

@Entity('media_streams')
@Index(['cameraId'])
@Index(['routeId'])
@Index(['status'])
@Index(['type'])
@Index(['createdAt'])
export class MediaStream {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description?: string;

  @Column({ name: 'camera_id', type: 'uuid' })
  @Index()
  cameraId: string;

  @Column({ name: 'route_id', type: 'uuid', nullable: true })
  @Index()
  routeId?: string;

  @Column({ 
    name: 'type', 
    type: 'enum', 
    enum: StreamType 
  })
  type: StreamType;

  @Column({ name: 'stream_url', type: 'varchar', length: 500 })
  streamUrl: string;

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
    enum: StreamStatus,
    default: StreamStatus.CREATED 
  })
  status: StreamStatus;

  @Column({ name: 'auto_start', type: 'boolean', default: false })
  autoStart: boolean;

  @Column({ name: 'recording', type: 'boolean', default: false })
  recording: boolean;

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
  @ManyToOne('MediaRoute', 'streams')
  @JoinColumn({ name: 'route_id' })
  route?: any;

  @OneToMany('StreamMetric', 'stream')
  metrics: any[];

  @OneToMany('StreamLog', 'stream')
  logs: any[];
}
