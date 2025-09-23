import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
import { Model } from './model.entity';

@Entity('model_capabilities')
export class ModelCapability extends BaseEntity {
    @Column({ name: 'model_id', type: 'uuid' })
  modelId: string;

  @Column({ type: 'jsonb' })
  capabilities: Record<string, any>;

        // Relations
  @ManyToOne(() => Model, (model) => model.capabilities)
  @JoinColumn({ name: 'model_id' })
  model: Model;
}
