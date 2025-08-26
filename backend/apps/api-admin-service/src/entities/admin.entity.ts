import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, Index, OneToMany, ManyToMany, JoinTable } from 'typeorm';
import { AdminRole } from './admin-role.entity';
import { AdminApiKey } from './admin-api-key.entity';
import { AdminSession } from './admin-session.entity';
import { AdminLoginAttempt } from './admin-login-attempt.entity';
import { AuditLog } from './audit-log.entity';

export enum AdminStatus {
  ACTIVE = 'active',
  LOCKED = 'locked',
  SUSPENDED = 'suspended'
}

@Entity('admins')
@Index(['status'])
@Index(['lastLoginAt'])
@Index(['deletedAt'])
export class Admin {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'citext', unique: true })
  email: string;

  @Column({ name: 'display_name', length: 100 })
  displayName: string;

  @Column({ type: 'enum', enum: AdminStatus, default: AdminStatus.ACTIVE })
  status: AdminStatus;

  @Column({ name: 'password_hash' })
  passwordHash: string;

  @Column({ name: 'password_algo', length: 32 })
  passwordAlgo: string;

  @Column({ name: 'password_updated_at', type: 'timestamptz' })
  passwordUpdatedAt: Date;

  @Column({ name: 'last_login_at', type: 'timestamptz', nullable: true })
  lastLoginAt: Date;

  @Column({ name: 'mfa_secret', nullable: true })
  mfaSecret: string;

  @Column({ name: 'is_super_admin', default: false })
  isSuperAdmin: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz' })
  deletedAt: Date;

  // Relations
  @OneToMany(() => AdminRole, adminRole => adminRole.admin)
  adminRoles: AdminRole[];

  @OneToMany(() => AdminApiKey, apiKey => apiKey.admin)
  apiKeys: AdminApiKey[];

  @OneToMany(() => AdminSession, session => session.admin)
  sessions: AdminSession[];

  @OneToMany(() => AdminLoginAttempt, attempt => attempt.admin)
  loginAttempts: AdminLoginAttempt[];

  @OneToMany(() => AuditLog, log => log.actorAdmin)
  auditLogs: AuditLog[];
}
