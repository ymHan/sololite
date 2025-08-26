import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index, ManyToOne, JoinColumn } from 'typeorm';
import { Admin } from './admin.entity';

@Entity('audit_logs')
@Index(['actorAdminId'])
@Index(['action'])
@Index(['createdAt'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'actor_admin_id', type: 'uuid', nullable: true })
  actorAdminId: string;

  @Column({ length: 128 })
  action: string;

  @Column({ name: 'resource_type', length: 64 })
  resourceType: string;

  @Column({ name: 'resource_id', type: 'uuid', nullable: true })
  resourceId: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ name: 'old_value', type: 'jsonb', nullable: true })
  oldValue: any;

  @Column({ name: 'new_value', type: 'jsonb', nullable: true })
  newValue: any;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any;

  // Relations
  @ManyToOne(() => Admin, admin => admin.auditLogs)
  @JoinColumn({ name: 'actor_admin_id' })
  actorAdmin: Admin;
}
