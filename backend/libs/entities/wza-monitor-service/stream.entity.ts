import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';

export enum StreamStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  ERROR = 'error',
  BUFFERING = 'buffering',
}

@Entity('streams')
@Index(['serverId'])
@Index(['status'])
@Index(['createdAt'])
export class Stream {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'server_id', type: 'uuid' })
  serverId: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'application_name', type: 'varchar', length: 255 })
  applicationName: string;

  @Column({ name: 'stream_name', type: 'varchar', length: 255 })
  streamName: string;

  @Column({
    type: 'enum',
    enum: StreamStatus,
    default: StreamStatus.INACTIVE,
  })
  status: StreamStatus;

  @Column({ name: 'source_url', type: 'varchar', length: 500, nullable: true })
  sourceUrl: string;

  @Column({ name: 'destination_url', type: 'varchar', length: 500, nullable: true })
  destinationUrl: string;

  @Column({ type: 'int', nullable: true })
  bitrate: number;

  @Column({ type: 'int', nullable: true })
  framerate: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  resolution: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  codec: string;

  @Column({ type: 'int', default: 0 })
  connections: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  bandwidth: number;

  @Column({ name: 'is_recording', type: 'boolean', default: false })
  isRecording: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;

  // Relations
  @ManyToOne('WowzaServer', 'streams')
  @JoinColumn({ name: 'server_id' })
  server: any;

  @OneToMany('StreamHealth', 'stream')
  healthRecords: any[];

  @OneToMany('Metric', 'stream')
  metrics: any[];

  @OneToMany('Alert', 'stream')
  alerts: any[];
}
