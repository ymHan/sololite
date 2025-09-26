import {
  Entity,
  Column,
  Index,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

export enum LogLevel {
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
  DEBUG = 'debug',
}

@Entity('stream_logs', { schema: 'monitoring' })
@Index(['streamId'])
@Index(['level'])
@Index(['timestamp'])
export class StreamLog extends BaseEntity {
    @Column({ name: 'stream_id', type: 'uuid' })
    streamId: string;

  @Column({ 
    name: 'level', 
    type: 'enum', 
    enum: LogLevel 
  })
    level: LogLevel;

  @Column({ name: 'message', type: 'text' })
  message: string;

  @Column({ name: 'timestamp', type: 'timestamp' })
    timestamp: Date;

  @Column({ name: 'metadata', type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

    // Relations
  @ManyToOne('MediaStream', 'logs')
  @JoinColumn({ name: 'stream_id' })
  stream: any;
}
