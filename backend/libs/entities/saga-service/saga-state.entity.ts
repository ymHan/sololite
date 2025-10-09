import {
  Entity,
  Column,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

@Entity('saga_states', { schema: 'saga' })
@Index(['sagaId'], { unique: true })
@Index(['status'])
@Index(['createdAt'])
export class SagaStateEntity extends BaseEntity {
    @Column({ name: 'saga_id', type: 'varchar', length: 255, unique: true })
  sagaId: string;

  @Column({
    type: 'enum',
    enum: ['pending', 'running', 'completed', 'failed', 'cancelled'],
    default: 'pending',
  })
  status: string;

  @Column({ name: 'current_step', type: 'int', default: 0 })
  currentStep: number;

  @Column({ type: 'jsonb', nullable: true })
  data: any;

  @Column({ name: 'executed_steps', type: 'text', array: true, default: [] })
  executedSteps: string[];

  @Column({ type: 'text', nullable: true })
  error: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any;

      }
