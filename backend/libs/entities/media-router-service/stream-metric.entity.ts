import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

@Entity('stream_metrics')
@Index(['streamId'])
@Index(['timestamp'])
export class StreamMetric {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'stream_id', type: 'uuid' })
  @Index()
  streamId: string;

  @Column({ name: 'timestamp', type: 'timestamp' })
  @Index()
  timestamp: Date;

  @Column({ name: 'bitrate', type: 'integer' })
  bitrate: number;

  @Column({ name: 'framerate', type: 'integer' })
  framerate: number;

  @Column({ name: 'resolution', type: 'varchar', length: 50 })
  resolution: string;

  @Column({ name: 'quality', type: 'varchar', length: 50 })
  quality: string;

  @Column({ name: 'viewers', type: 'integer', default: 0 })
  viewers: number;

  @Column({ name: 'uptime', type: 'bigint', default: 0 })
  uptime: number;

  @Column({ name: 'last_activity', type: 'timestamp' })
  lastActivity: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne('MediaStream', 'metrics')
  @JoinColumn({ name: 'stream_id' })
  stream: any;
}
