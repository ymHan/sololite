import {
  Entity,
  Column
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

@Entity('queue_settings', { schema: 'bullmq_service' })
export class QueueSettings extends BaseEntity {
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

      }
