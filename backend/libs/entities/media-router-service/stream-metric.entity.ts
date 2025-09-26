import {
  Entity,
  Column,
  Index,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

@Entity('stream_metrics', { schema: 'monitoring' })
@Index(['streamId'])
@Index(['timestamp'])
export class StreamMetric extends BaseEntity {
    @Column({ name: 'stream_id', type: 'uuid' })
    streamId: string;

  @Column({ name: 'timestamp', type: 'timestamp' })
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

    // Relations
  @ManyToOne('MediaStream', 'metrics')
  @JoinColumn({ name: 'stream_id' })
  stream: any;
}
