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

@Entity('route_logs', { schema: 'monitoring' })
@Index(['routeId'])
@Index(['level'])
@Index(['timestamp'])
export class RouteLog extends BaseEntity {
    @Column({ name: 'route_id', type: 'uuid' })
    routeId: string;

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
  @ManyToOne('MediaRoute', 'logs')
  @JoinColumn({ name: 'route_id' })
  route: any;
}
