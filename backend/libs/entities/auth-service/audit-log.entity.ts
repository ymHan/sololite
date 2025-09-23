import {
  Entity,
  Column
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';

@Entity('audit_logs')
export class AuditLog extends BaseEntity {

  @Column({ name: 'actor_type', type: 'text' })
  actorType: string;

  @Column({ name: 'actor_id', type: 'text', nullable: true })
  actorId: string | null;

  @Column({ type: 'text' })
  action: string;

  @Column({ name: 'target_type', type: 'text', nullable: true })
  targetType: string | null;

  @Column({ name: 'target_id', type: 'text', nullable: true })
  targetId: string | null;

  @Column({ type: 'jsonb', nullable: true })
  meta: Record<string, any> | null;

      }
