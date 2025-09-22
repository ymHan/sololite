import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

export enum MetricType {
  CPU_USAGE = 'cpu_usage',
  MEMORY_USAGE = 'memory_usage',
  DISK_USAGE = 'disk_usage',
  NETWORK_IN = 'network_in',
  NETWORK_OUT = 'network_out',
  CONNECTIONS = 'connections',
  BANDWIDTH = 'bandwidth',
  LATENCY = 'latency',
  FRAME_RATE = 'frame_rate',
  BITRATE = 'bitrate',
}

@Entity('metrics')
@Index(['serverId'])
@Index(['streamId'])
@Index(['type'])
@Index(['timestamp'])
@Index(['createdAt'])
export class Metric {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'server_id', type: 'uuid', nullable: true })
  serverId: string;

  @Column({ name: 'stream_id', type: 'uuid', nullable: true })
  streamId: string;

  @Column({
    type: 'enum',
    enum: MetricType,
  })
  type: MetricType;

  @Column({ type: 'decimal', precision: 10, scale: 4 })
  value: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  unit: string;

  @Column({ type: 'timestamp' })
  timestamp: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne('WowzaServer', 'metrics')
  @JoinColumn({ name: 'server_id' })
  server: any;

  @ManyToOne('Stream', 'metrics')
  @JoinColumn({ name: 'stream_id' })
  stream: any;
}
