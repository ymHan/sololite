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

@Entity('route_logs')
@Index(['routeId'])
@Index(['level'])
@Index(['timestamp'])
export class RouteLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'route_id', type: 'uuid' })
  @Index()
  routeId: string;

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
  @ManyToOne('MediaRoute', 'logs')
  @JoinColumn({ name: 'route_id' })
  route: any;
}
