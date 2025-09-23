import {
  Entity,
  Column,
  Index
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';

export enum VideoStatus {
  INGEST = 'ingest',
  PROCESSING = 'processing',
  READY = 'ready',
  ERROR = 'error',
}

@Entity('videos')
@Index(['partnerId'], { where: 'deletedAt IS NULL' })
@Index(['channelKey'], { where: 'deletedAt IS NULL' })
@Index(['cameraId'], { where: 'deletedAt IS NULL' })
@Index(['status'], { where: 'deletedAt IS NULL' })
export class Video extends BaseEntity {
    @Column({ type: 'uuid' })
  partnerId: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  channelKey: string;

  @Column({ type: 'uuid', nullable: true })
  cameraId: string;

  @Column({ type: 'text' })
  filePath: string;

  @Column({ type: 'text', nullable: true })
  fileName: string;

  @Column({ type: 'varchar', length: 16, nullable: true })
  format: string;

  @Column({ type: 'int', nullable: true })
  durationSeconds: number;

  @Column({ type: 'varchar', length: 32, nullable: true })
  resolution: string;

  @Column({
    type: 'enum',
    enum: VideoStatus,
    default: VideoStatus.INGEST,
  })
  status: VideoStatus;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string;

  @Column({ type: 'uuid', nullable: true })
  updatedBy: string;

      }