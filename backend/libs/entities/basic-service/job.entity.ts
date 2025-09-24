import {
  Entity,
  Column,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

export enum JobType {
  RECORDING = 'recording',
  CLIP = 'clip',
  THUMBNAIL = 'thumbnail',
  TRANSCODE = 'transcode',
}

export enum JobStatus {
  PENDING = 'pending',
  QUEUED = 'queued',
  RUNNING = 'running',
  SUCCEEDED = 'succeeded',
  FAILED = 'failed',
  CANCELED = 'canceled',
}

export enum OverlayPolicy {
  AUTO = 'auto',
  REQUIRED = 'required',
  NONE = 'none',
}

@Entity('jobs', { schema: 'basic' })
@Index(['partnerId'], { where: 'deletedAt IS NULL' })
@Index(['cameraId'], { where: 'deletedAt IS NULL' })
@Index(['status'], { where: 'deletedAt IS NULL' })
@Index(['scheduledAt'], { where: 'deletedAt IS NULL' })
@Index(['priority', 'scheduledAt'], { where: 'deletedAt IS NULL' })
@Index(['deletedAt'], { where: 'deletedAt IS NULL' })
export class JobEntity extends BaseEntity {
    @Column({ type: 'uuid', nullable: true })
  partnerId: string;

  @Column({ type: 'uuid', nullable: true })
  cameraId: string;

  @Column({ type: 'text', default: 'PIXELLOT_LIKE' })
  intakeSource: string;

  @Column({ type: 'text', nullable: true })
  intakeRequestId: string;

  @Column({ type: 'text', nullable: true })
  intakeSchemaVer: string;

  @Column({ type: 'jsonb' })
  intakePayload: any;

  @Column({
    type: 'enum',
    enum: JobType,
  })
  type: JobType;

  @Column({
    type: 'enum',
    enum: JobStatus,
    default: JobStatus.PENDING,
  })
  status: JobStatus;

  @Column({ type: 'int', default: 100 })
  priority: number;

  @Column({ type: 'int', default: 0 })
  retryCount: number;

  @Column({ type: 'int', default: 3 })
  maxRetries: number;

  @Column({ type: 'text', default: 'Asia/Seoul' })
  tz: string;

  @Column({ type: 'timestamptz', nullable: true })
  scheduledAt: Date;

  @Column({ type: 'date', nullable: true })
  scheduledDate: Date;

  @Column({ type: 'timestamptz', nullable: true })
  startedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  endedAt: Date;

  @Column({
    type: 'enum',
    enum: OverlayPolicy,
    default: OverlayPolicy.AUTO,
  })
  overlay: OverlayPolicy;

  @Column({ type: 'text', nullable: true })
  overlayUrl: string;

  @Column({ type: 'jsonb', nullable: true })
  overlayMeta: any;

  @Column({ type: 'text', nullable: true })
  sourceUrl: string;

  @Column({ type: 'text', nullable: true })
  targetClusterHint: string;

  @Column({ type: 'text', nullable: true })
  outputProfile: string;

  @Column({ type: 'text', nullable: true })
  outputPrimaryUrl: string;

  @Column({ type: 'jsonb', nullable: true })
  outputMeta: any;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string;

  @Column({ type: 'uuid', nullable: true })
  updatedBy: string;

      }
