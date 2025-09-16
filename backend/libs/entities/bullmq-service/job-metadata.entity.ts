import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { RecordingReservation } from './recording-reservation.entity';

export enum JobType {
  RECORDING = 'recording',
  PROCESSING = 'processing',
  UPLOAD = 'upload',
  NOTIFICATION = 'notification',
}

@Entity('job_metadata')
export class JobMetadata {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'job_id', type: 'varchar', length: 100, unique: true })
  jobId: string;

  @Column({ name: 'reservation_id', type: 'uuid' })
  reservationId: string;

  @Column({ name: 'queue_name', type: 'varchar', length: 100 })
  queueName: string;

  @Column({ 
    name: 'job_type', 
    type: 'enum', 
    enum: JobType, 
    default: JobType.RECORDING 
  })
  jobType: JobType;

  @Column({ type: 'integer', default: 0 })
  priority: number;

  @Column({ name: 'delay_ms', type: 'integer', default: 0 })
  delayMs: number;

  @Column({ name: 'job_data', type: 'jsonb', default: {} })
  jobData: Record<string, any>;

  @Column({ type: 'integer', default: 0 })
  progress: number;

  @Column({ name: 'result_data', type: 'jsonb', nullable: true })
  resultData: Record<string, any> | null;

  @Column({ name: 'error_data', type: 'jsonb', nullable: true })
  errorData: Record<string, any> | null;

  @Column({ name: 'started_at', type: 'timestamptz', nullable: true })
  startedAt: Date | null;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;

  // Relations
  @ManyToOne(() => RecordingReservation, { nullable: false })
  @JoinColumn({ name: 'reservation_id' })
  reservation: RecordingReservation;
}
