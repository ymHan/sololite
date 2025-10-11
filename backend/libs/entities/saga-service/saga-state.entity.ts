import {
  Entity,
  Column,
  Index,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn
} from 'typeorm';

@Entity('saga_states', { schema: 'saga' })
@Index(['sagaId'], { unique: true })
@Index(['status'])
@Index(['createdAt'])
export class SagaStateEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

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

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}
