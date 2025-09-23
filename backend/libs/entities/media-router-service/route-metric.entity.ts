import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

@Entity('route_metrics')
@Index(['routeId'])
@Index(['timestamp'])
export class RouteMetric {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'route_id', type: 'uuid' })
  @Index()
  routeId: string;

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
  @ManyToOne('MediaRoute', 'metrics')
  @JoinColumn({ name: 'route_id' })
  route: any;
}
