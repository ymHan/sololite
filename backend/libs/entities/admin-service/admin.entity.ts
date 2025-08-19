import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, ManyToMany, JoinTable, OneToMany } from 'typeorm';
import { Role } from './role.entity';
import { AdminApiKey } from './admin-api-key.entity';
import { AdminSession } from './admin-session.entity';
import { AdminLoginAttempt } from './admin-login-attempt.entity';
import { AuditLog } from './audit-log.entity';

export enum AdminStatus {
  ACTIVE = 'active',
  LOCKED = 'locked',
  SUSPENDED = 'suspended'
}

@Entity('admins', { schema: 'admin' })
export class Admin {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'citext', unique: true })
  email: string;

  @Column({ name: 'display_name', type: 'varchar', length: 100 })
  displayName: string;

  @Column({ type: 'enum', enum: AdminStatus, default: AdminStatus.ACTIVE })
  status: AdminStatus;

  @Column({ name: 'password_hash', type: 'text' })
  passwordHash: string;

  @Column({ name: 'password_algo', type: 'varchar', length: 32 })
  passwordAlgo: string;

  @Column({ name: 'password_updated_at', type: 'timestamptz', default: () => 'now()' })
  passwordUpdatedAt: Date;

  @Column({ name: 'last_login_at', type: 'timestamptz', nullable: true })
  lastLoginAt: Date | null;

  @Column({ name: 'mfa_secret', type: 'text', nullable: true })
  mfaSecret: string | null;

  @Column({ name: 'is_super_admin', type: 'boolean', default: false })
  isSuperAdmin: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;

  // Relations
  @ManyToMany(() => Role)
  @JoinTable({
    name: 'admin_roles',
    schema: 'admin',
    joinColumn: { name: 'admin_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'role_id', referencedColumnName: 'id' }
  })
  roles: Role[];

  @OneToMany(() => AdminApiKey, apiKey => apiKey.admin)
  apiKeys: AdminApiKey[];

  @OneToMany(() => AdminSession, session => session.admin)
  sessions: AdminSession[];

  @OneToMany(() => AdminLoginAttempt, attempt => attempt.admin)
  loginAttempts: AdminLoginAttempt[];

  @OneToMany(() => AuditLog, log => log.actorAdmin)
  auditLogs: AuditLog[];
}
