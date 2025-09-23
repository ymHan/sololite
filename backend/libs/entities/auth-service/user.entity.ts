import {
  Entity,
  Column,
  OneToMany,
  ManyToMany,
  JoinTable,
  Index
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  LOCKED = 'locked',
  SUSPENDED = 'suspended',
  PENDING = 'pending',
}

@Entity('users')
@Index(['partner_id'], { where: 'deletedAt IS NULL' })
@Index(['status'], { where: 'deletedAt IS NULL' })
@Index(['email'], { where: 'deletedAt IS NULL' })
@Index(['last_login_at'], { where: 'deletedAt IS NULL' })
@Index(['locked_until'], { where: 'locked_until IS NOT NULL AND deletedAt IS NULL' })
@Index(['password_expires_at'], { where: 'password_expires_at IS NOT NULL AND deletedAt IS NULL' })
export class User extends BaseEntity {
    @Column({ type: 'uuid', nullable: true })
  partnerId: string;

  @Column({ type: 'citext', unique: true })
  email: string;

  @Column({ type: 'text', nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  passwordHash: string;

  @Column({ type: 'text', default: 'bcrypt' })
  passwordAlgo: string;

  @Column({ type: 'text', nullable: true })
  mfaSecret: string;

  @Column({ type: 'boolean', default: false })
  mfaEnabled: boolean;

  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.ACTIVE,
  })
  status: UserStatus;

  @Column({ type: 'text', nullable: true })
  displayName: string;

  @Column({ type: 'boolean', default: false })
  isSystem: boolean;

  @Column({ type: 'int', default: 0 })
  failedLoginAttempts: number;

  @Column({ type: 'timestamptz', nullable: true })
  lockedUntil: Date;

  @Column({ type: 'timestamptz', nullable: true })
  passwordChangedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  passwordExpiresAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  lastLoginAt: Date;

  @Column({ type: 'inet', nullable: true })
  lastLoginIp: string;

        // Relations - Forward references to avoid circular dependencies
  @ManyToMany('Role', 'users')
  @JoinTable({
    name: 'user_roles',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'role_id', referencedColumnName: 'id' },
  })
  roles: any[];

  @OneToMany('UserRole', 'user')
  userRoles: any[];

  @OneToMany('UserSession', 'user')
  sessions: any[];

  @OneToMany('LoginAttempt', 'user')
  loginAttempts: any[];

  @OneToMany('ApiKey', 'user')
  apiKeys: any[];

  @OneToMany('AuditLog', 'user')
  auditLogs: any[];
}

// Alias for backward compatibility
export const UserEntity = User;