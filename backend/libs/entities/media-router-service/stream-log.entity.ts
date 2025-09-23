import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

export enum LogLevel {
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
  DEBUG = 'debug',
}

@Entity('stream_logs')
@Index(['streamId'])
@Index(['level'])
@Index(['timestamp'])
export class StreamLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'stream_id', type: 'uuid' })
  @Index()
  streamId: string;

  @Column({ 
    name: 'level', 
    type: 'enum', 
    enum: LogLevel 
  })
  @Index()
  level: LogLevel;

  @Column({ name: 'message', type: 'text' })
  message: string;

  @Column({ name: 'timestamp', type: 'timestamp' })
  @Index()
  timestamp: Date;

  @Column({ name: 'metadata', type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne('MediaStream', 'logs')
  @JoinColumn({ name: 'stream_id' })
  stream: any;
}
