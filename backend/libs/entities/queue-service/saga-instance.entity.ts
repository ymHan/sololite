// libs/entities/queue-service/saga/saga_instance.entity.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { JsonValue } from '@type/json';

@Entity({ name: 'saga_instances' })
export class SagaInstanceEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ length: 64 })
  name!: string; // e.g., 'CreateReservation'

  @Index()
  @Column({ length: 64 })
  requestId!: string; // 멱등성 키

  @Column({ type: 'jsonb' })
  payload!: JsonValue;

  @Column({ length: 32 })
  status!: 'running' | 'completed' | 'failed' | 'compensating' | 'compensated';

  @Column({ type: 'text', nullable: true })
  error?: string;

  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date;
}
