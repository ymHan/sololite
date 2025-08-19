import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, OneToOne, JoinColumn } from 'typeorm';
import { CameraModel } from './camera-model.entity';

@Entity('model_capabilities', { schema: 'camera' })
export class ModelCapability {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'model_id', type: 'uuid', unique: true })
  modelId: string;

  @Column({ type: 'jsonb' })
  capabilities: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;

  // Relations
  @OneToOne(() => CameraModel, model => model.capabilities)
  @JoinColumn({ name: 'model_id' })
  model: CameraModel;
}
