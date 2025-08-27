import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import { VideoStatus } from '../enums/media.enum';

@Entity('videos')
@Index(['partnerId'])
@Index(['status'])
@Index(['deletedAt'])
@Index(['channelKey'])
@Index(['cameraId'])
export class Video {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'partner_id', type: 'uuid' })
  partnerId: string;

  @Column({ name: 'channel_key', type: 'varchar', length: 100, nullable: true })
  channelKey: string;

  @Column({ name: 'camera_id', type: 'uuid', nullable: true })
  cameraId: string;

  @Column({ name: 'file_path', type: 'text' })
  filePath: string;

  @Column({ name: 'file_name', type: 'text', nullable: true })
  fileName: string;

  @Column({ type: 'varchar', length: 16, nullable: true })
  format: string;

  @Column({ name: 'duration_seconds', type: 'int', nullable: true })
  durationSeconds: number;

  @Column({ type: 'varchar', length: 32, nullable: true })
  resolution: string;

  @Column({ type: 'enum', enum: VideoStatus, default: VideoStatus.INGEST })
  status: VideoStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string;

  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy: string;
}
