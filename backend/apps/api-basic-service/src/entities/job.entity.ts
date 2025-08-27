import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { JobType, JobStatus, OverlayPolicy } from '../enums/job.enum';

@Entity('jobs', { schema: 'basic' })
@Index(['partnerId'])
@Index(['cameraId'])
@Index(['status'])
@Index(['scheduledAt'])
@Index(['priority', 'scheduledAt'])
@Index(['deletedAt'])
export class Job {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'partner_id', type: 'uuid', nullable: true })
  partnerId: string;

  @Column({ name: 'camera_id', type: 'uuid', nullable: true })
  cameraId: string;

  @Column({ name: 'intake_source', type: 'text', default: 'PIXELLOT_LIKE' })
  intakeSource: string;

  @Column({ name: 'intake_request_id', type: 'text', nullable: true })
  intakeRequestId: string;

  @Column({ name: 'intake_schema_ver', type: 'text', nullable: true })
  intakeSchemaVer: string;

  @Column({ name: 'intake_payload', type: 'jsonb' })
  intakePayload: Record<string, any>;

  @Column({ type: 'enum', enum: JobType })
  type: JobType;

  @Column({ type: 'enum', enum: JobStatus, default: JobStatus.PENDING })
  status: JobStatus;

  @Column({ type: 'int', default: 100 })
  priority: number;

  @Column({ name: 'retry_count', type: 'int', default: 0 })
  retryCount: number;

  @Column({ name: 'max_retries', type: 'int', default: 3 })
  maxRetries: number;

  @Column({ type: 'text', default: 'Asia/Seoul' })
  tz: string;

  @Column({ name: 'scheduled_at', type: 'timestamptz', nullable: true })
  scheduledAt: Date;

  @Column({ name: 'scheduled_date', type: 'date', generatedType: 'STORED', asExpression: "date_trunc('day', scheduled_at)::date" })
  scheduledDate: Date;

  @Column({ name: 'started_at', type: 'timestamptz', nullable: true })
  startedAt: Date;

  @Column({ name: 'ended_at', type: 'timestamptz', nullable: true })
  endedAt: Date;

  @Column({ type: 'enum', enum: OverlayPolicy, default: OverlayPolicy.AUTO })
  overlay: OverlayPolicy;

  @Column({ name: 'overlay_url', type: 'text', nullable: true })
  overlayUrl: string;

  @Column({ name: 'overlay_meta', type: 'jsonb', nullable: true })
  overlayMeta: Record<string, any>;

  @Column({ name: 'source_url', type: 'text', nullable: true })
  sourceUrl: string;

  @Column({ name: 'target_cluster_hint', type: 'text', nullable: true })
  targetClusterHint: string;

  @Column({ name: 'output_profile', type: 'text', nullable: true })
  outputProfile: string;

  @Column({ name: 'output_primary_url', type: 'text', nullable: true })
  outputPrimaryUrl: string;

  @Column({ name: 'output_meta', type: 'jsonb', nullable: true })
  outputMeta: Record<string, any>;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string;

  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date;
}
