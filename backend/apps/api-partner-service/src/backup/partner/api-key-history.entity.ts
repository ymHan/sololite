import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ApiKey } from './api-key.entity';

@Entity('api_key_history')
export class ApiKeyHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ApiKey, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'api_key_id' })
  apiKey: ApiKey;

  @Column({ type: 'uuid' })
  api_key_id: string;

  @Column({ length: 50 })
  action: string; // issued / revoked / rotated

  @Column({ type: 'uuid', nullable: true })
  acted_by: string;

  @CreateDateColumn({ type: 'timestamptz' })
  acted_at: Date;
}
