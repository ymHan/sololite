import {
  Entity,
  Column,
  Index,
  OneToMany
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

export enum ServerStatus {
  ONLINE = 'online',
  OFFLINE = 'offline',
  MAINTENANCE = 'maintenance',
  ERROR = 'error',
}

@Entity('wowza_servers', { schema: 'wza_monitor_service' })
@Index(['status'])
@Index(['isActive'])
@Index(['createdAt'])
export class WowzaServer extends BaseEntity {
    @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255 })
  host: string;

  @Column({ type: 'int' })
  port: number;

  @Column({ type: 'varchar', length: 255 })
  username: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({
    type: 'enum',
    enum: ServerStatus,
    default: ServerStatus.OFFLINE,
  })
  status: ServerStatus;

  @Column({ type: 'varchar', length: 100, nullable: true })
  version: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  location: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

        // Relations
  @OneToMany('Stream', 'server')
  streams: any[];

  @OneToMany('ServerHealth', 'server')
  healthRecords: any[];

  @OneToMany('Metric', 'server')
  metrics: any[];

  @OneToMany('Alert', 'server')
  alerts: any[];

  @OneToMany('MonitoringConfig', 'server')
  configs: any[];
}
