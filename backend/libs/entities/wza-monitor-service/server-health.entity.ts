import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ServerStatus } from './wowza-server.entity';

@Entity('server_health')
@Index(['serverId'])
@Index(['status'])
@Index(['lastCheck'])
@Index(['createdAt'])
export class ServerHealth {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'server_id', type: 'uuid' })
  serverId: string;

  @Column({
    type: 'enum',
    enum: ServerStatus,
  })
  status: ServerStatus;

  @Column({ name: 'cpu_usage', type: 'decimal', precision: 5, scale: 2, default: 0 })
  cpuUsage: number;

  @Column({ name: 'memory_usage', type: 'decimal', precision: 5, scale: 2, default: 0 })
  memoryUsage: number;

  @Column({ name: 'disk_usage', type: 'decimal', precision: 5, scale: 2, default: 0 })
  diskUsage: number;

  @Column({ name: 'network_in', type: 'int', default: 0 })
  networkIn: number;

  @Column({ name: 'network_out', type: 'int', default: 0 })
  networkOut: number;

  @Column({ name: 'active_connections', type: 'int', default: 0 })
  activeConnections: number;

  @Column({ name: 'response_time', type: 'decimal', precision: 8, scale: 3, default: 0 })
  responseTime: number;

  @Column({ name: 'last_check', type: 'timestamp' })
  lastCheck: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne('WowzaServer', 'healthRecords')
  @JoinColumn({ name: 'server_id' })
  server: any;
}
