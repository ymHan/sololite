// libs/entities/queue-service/saga/saga_step.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';
import { JsonValue } from '@type/json';

@Entity({ name: 'saga_steps' })
export class SagaStepEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column('uuid')
  sagaInstanceId!: string;

  @Column({ length: 64 })
  step!: string; // '01.validatePartner' ...

  @Column({ length: 16 })
  status!: 'pending' | 'success' | 'failed' | 'compensated';

  @Column({ type: 'jsonb', nullable: true })
  input?: JsonValue;

  @Column({ type: 'jsonb', nullable: true })
  output?: JsonValue;

  @Column({ type: 'text', nullable: true })
  error?: string;

  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
}
