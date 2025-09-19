import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';

@Entity('saga_states')
@Index(['sagaId'], { unique: true })
@Index(['status'], { where: 'deleted_at IS NULL' })
@Index(['createdAt'], { where: 'deleted_at IS NULL' })
export class SagaStateEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  sagaId: string;

  @Column({
    type: 'enum',
    enum: ['pending', 'running', 'completed', 'failed', 'cancelled'],
    default: 'pending',
  })
  status: string;

  @Column({ type: 'int', default: 0 })
  currentStep: number;

  @Column({ type: 'jsonb', nullable: true })
  data: any;

  @Column({ type: 'text', array: true, default: [] })
  executedSteps: string[];

  @Column({ type: 'text', nullable: true })
  error: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;
}
