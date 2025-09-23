import {
  Entity,
  Column,
  Index,
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';

@Entity('partners')
@Index(['apiKey'])
@Index(['isActive'])
export class Partner extends BaseEntity {

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'char', length: 64, unique: true, name: 'api_key' })
  apiKey: string;

  @Column({ type: 'timestamptz', nullable: true, name: 'api_key_expires_at' })
  apiKeyExpiresAt: Date;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ type: 'uuid', nullable: true, name: 'created_by' })
  createdBy: string;

  @Column({ type: 'uuid', nullable: true, name: 'updated_by' })
  updatedBy: string;
}