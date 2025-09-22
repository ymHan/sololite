import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';

export enum AuditAction {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LOGIN = 'login',
  LOGOUT = 'logout',
  CONFIG_CHANGE = 'config_change',
  FIRMWARE_UPDATE = 'firmware_update',
  STATUS_CHANGE = 'status_change',
  ALARM_TRIGGER = 'alarm_trigger',
  HEALTH_CHECK = 'health_check',
}

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'entity_type' })
  @Index()
  entityType: string; // 'device', 'model', 'firmware', etc.

  @Column({ name: 'entity_id' })
  @Index()
  entityId: string;

  @Column({ name: 'action', type: 'enum', enum: AuditAction })
  @Index()
  action: AuditAction;

  @Column({ name: 'user_id', nullable: true })
  @Index()
  userId: string;

  @Column({ name: 'user_name', nullable: true })
  userName: string;

  @Column({ name: 'ip_address', nullable: true })
  ipAddress: string;

  @Column({ name: 'user_agent', nullable: true })
  userAgent: string;

  @Column({ name: 'old_values', type: 'jsonb', nullable: true })
  oldValues: any;

  @Column({ name: 'new_values', type: 'jsonb', nullable: true })
  newValues: any;

  @Column({ name: 'message', nullable: true })
  message: string;

  @Column({ name: 'severity', default: 'info' })
  severity: string; // 'info', 'warning', 'error', 'critical'

  @Column({ name: 'metadata', type: 'jsonb', nullable: true })
  metadata: any;

  @CreateDateColumn({ name: 'created_at' })
  @Index()
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}