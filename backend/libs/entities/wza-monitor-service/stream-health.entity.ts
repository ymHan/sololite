import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { StreamStatus } from './stream.entity';

@Entity('stream_health')
@Index(['streamId'])
@Index(['status'])
@Index(['lastCheck'])
@Index(['createdAt'])
export class StreamHealth {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'stream_id', type: 'uuid' })
  streamId: string;

  @Column({
    type: 'enum',
    enum: StreamStatus,
  })
  status: StreamStatus;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  bitrate: number;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: 0 })
  framerate: number;

  @Column({ name: 'dropped_frames', type: 'int', default: 0 })
  droppedFrames: number;

  @Column({ type: 'decimal', precision: 8, scale: 3, default: 0 })
  latency: number;

  @Column({ type: 'int', default: 0 })
  connections: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  bandwidth: number;

  @Column({ name: 'last_check', type: 'timestamp' })
  lastCheck: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne('Stream', 'healthRecords')
  @JoinColumn({ name: 'stream_id' })
  stream: any;
}
