import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('queue_statistics')
@Index(['queueName', 'date'], { unique: true })
export class QueueStatistics {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'queue_name', type: 'varchar', length: 100 })
  queueName: string;

  @Column({ type: 'date', default: () => 'CURRENT_DATE' })
  date: Date;

  @Column({ name: 'total_jobs', type: 'integer', default: 0 })
  totalJobs: number;

  @Column({ name: 'completed_jobs', type: 'integer', default: 0 })
  completedJobs: number;

  @Column({ name: 'failed_jobs', type: 'integer', default: 0 })
  failedJobs: number;

  @Column({ name: 'cancelled_jobs', type: 'integer', default: 0 })
  cancelledJobs: number;

  @Column({ name: 'avg_processing_time_ms', type: 'integer', default: 0 })
  avgProcessingTimeMs: number;

  @Column({ name: 'max_processing_time_ms', type: 'integer', default: 0 })
  maxProcessingTimeMs: number;

  @Column({ name: 'min_processing_time_ms', type: 'integer', default: 0 })
  minProcessingTimeMs: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
