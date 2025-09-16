import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';

@Entity('queue_settings')
export class QueueSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'queue_name', type: 'varchar', length: 100, unique: true })
  queueName: string;

  @Column({ name: 'max_concurrency', type: 'integer', default: 1 })
  maxConcurrency: number;

  @Column({ name: 'retry_attempts', type: 'integer', default: 3 })
  retryAttempts: number;

  @Column({ name: 'retry_delay_ms', type: 'integer', default: 2000 })
  retryDelayMs: number;

  @Column({ name: 'remove_on_complete', type: 'integer', default: 100 })
  removeOnComplete: number;

  @Column({ name: 'remove_on_fail', type: 'integer', default: 50 })
  removeOnFail: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;
}
