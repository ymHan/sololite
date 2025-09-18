import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  OneToMany,
  ManyToMany,
  JoinColumn,
  JoinTable,
  Index,
} from 'typeorm';

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  LOCKED = 'locked',
  SUSPENDED = 'suspended',
  PENDING = 'pending',
}

@Entity('users')
@Index(['partner_id'], { where: 'deleted_at IS NULL' })
@Index(['status'], { where: 'deleted_at IS NULL' })
@Index(['email'], { where: 'deleted_at IS NULL' })
@Index(['last_login_at'], { where: 'deleted_at IS NULL' })
@Index(['locked_until'], { where: 'locked_until IS NOT NULL AND deleted_at IS NULL' })
@Index(['password_expires_at'], { where: 'password_expires_at IS NOT NULL AND deleted_at IS NULL' })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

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

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  // Relations
  @ManyToMany('Role', 'users')
  @JoinTable({
    name: 'user_roles',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'role_id', referencedColumnName: 'id' },
  })
  roles: any[];

  @OneToMany(() => UserRole, userRole => userRole.user)
  userRoles: UserRole[];

  @OneToMany(() => UserSession, session => session.user)
  sessions: UserSession[];

  @OneToMany(() => LoginAttempt, loginAttempt => loginAttempt.user)
  loginAttempts: LoginAttempt[];

  @OneToMany(() => ApiKey, apiKey => apiKey.user)
  apiKeys: ApiKey[];

  @OneToMany(() => AuditLog, auditLog => auditLog.user)
  auditLogs: AuditLog[];
}

@Entity('roles')
@Index(['code'], { where: 'deleted_at IS NULL' })
@Index(['is_system_role'], { where: 'deleted_at IS NULL' })
@Index(['priority'], { where: 'deleted_at IS NULL' })
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text', unique: true })
  code: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'boolean', default: false })
  isSystemRole: boolean;

  @Column({ type: 'int', default: 0 })
  priority: number;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  // Relations
  @OneToMany(() => UserRole, userRole => userRole.role)
  userRoles: UserRole[];

  @OneToMany(() => RolePermission, rolePermission => rolePermission.role)
  rolePermissions: RolePermission[];

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'createdBy' })
  creator: User;
}

@Entity('permissions')
@Index(['code'], { where: 'deleted_at IS NULL' })
@Index(['category'], { where: 'deleted_at IS NULL' })
@Index(['is_system_permission'], { where: 'deleted_at IS NULL' })
export class Permission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text', unique: true })
  code: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text' })
  category: string;

  @Column({ type: 'boolean', default: false })
  isSystemPermission: boolean;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  // Relations
  @OneToMany(() => RolePermission, rolePermission => rolePermission.permission)
  rolePermissions: RolePermission[];

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'createdBy' })
  creator: User;
}

@Entity('role_permissions')
export class RolePermission {
  @Column({ type: 'uuid' })
  roleId: string;

  @Column({ type: 'uuid' })
  permissionId: string;

  @Column({ type: 'uuid', nullable: true })
  grantedBy: string;

  @CreateDateColumn()
  grantedAt: Date;

  // Relations
  @ManyToOne(() => Role, role => role.rolePermissions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'roleId' })
  role: Role;

  @ManyToOne(() => Permission, permission => permission.rolePermissions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'permissionId' })
  permission: Permission;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'grantedBy' })
  granter: User;
}

@Entity('user_roles')
@Index(['expires_at'], { where: 'expires_at IS NOT NULL' })
export class UserRole {
  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'uuid' })
  roleId: string;

  @Column({ type: 'uuid', nullable: true })
  grantedBy: string;

  @CreateDateColumn()
  grantedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt: Date;

  // Relations
  @ManyToOne(() => User, user => user.userRoles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => Role, role => role.userRoles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'roleId' })
  role: Role;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'grantedBy' })
  granter: User;
}

@Entity('cameras')
@Index(['partner_id'], { where: 'deleted_at IS NULL' })
@Index(['status'], { where: 'deleted_at IS NULL' })
@Index(['camera_key'], { where: 'deleted_at IS NULL' })
@Index(['last_seen_at'], { where: 'deleted_at IS NULL' })
export class Camera {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  partnerId: string;

  @Column({ type: 'text', unique: true })
  cameraKey: string;

  @Column({ type: 'text', nullable: true })
  model: string;

  @Column({ type: 'text', nullable: true })
  serialNumber: string;

  @Column({ type: 'text', nullable: true })
  firmwareVersion: string;

  @Column({
    type: 'enum',
    enum: ['active', 'inactive', 'revoked', 'maintenance'],
    default: 'active',
  })
  status: string;

  @Column({ type: 'timestamptz', nullable: true })
  lastSeenAt: Date;

  @Column({ type: 'text', nullable: true })
  note: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  // Relations
  @OneToMany(() => CameraCredential, credential => credential.camera)
  credentials: CameraCredential[];
}

@Entity('camera_credentials')
@Index(['camera_id'], { where: 'deleted_at IS NULL' })
@Index(['status'], { where: 'deleted_at IS NULL' })
@Index(['active_until'], { where: 'active_until IS NOT NULL AND deleted_at IS NULL' })
@Index(['last_used_at'], { where: 'deleted_at IS NULL' })
export class CameraCredential {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  cameraId: string;

  @Column({ type: 'text' })
  username: string;

  @Column({ type: 'text' })
  passwordHash: string;

  @Column({
    type: 'enum',
    enum: ['active', 'rotating', 'revoked', 'expired'],
    default: 'active',
  })
  status: string;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  activeFrom: Date;

  @Column({ type: 'timestamptz', nullable: true })
  activeUntil: Date;

  @Column({ type: 'timestamptz', nullable: true })
  wowzaSyncedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  lastUsedAt: Date;

  @Column({ type: 'int', default: 0 })
  usageCount: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  // Relations
  @ManyToOne(() => Camera, camera => camera.credentials, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cameraId' })
  camera: Camera;
}

@Entity('api_keys')
@Index(['owner_type', 'owner_id'], { where: 'deleted_at IS NULL' })
@Index(['is_active'], { where: 'deleted_at IS NULL' })
@Index(['expires_at'], { where: 'expires_at IS NOT NULL AND deleted_at IS NULL' })
@Index(['last_used_at'], { where: 'deleted_at IS NULL' })
export class ApiKey {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: ['user', 'system', 'service', 'partner'],
  })
  ownerType: string;

  @Column({ type: 'uuid', nullable: true })
  ownerId: string;

  @Column({ type: 'text', unique: true })
  keyId: string;

  @Column({ type: 'text' })
  keySecretHash: string;

  @Column({ type: 'text', nullable: true })
  name: string;

  @Column({ type: 'text', array: true, default: [] })
  scopes: string[];

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  lastUsedAt: Date;

  @Column({ type: 'inet', nullable: true })
  lastUsedIp: string;

  @Column({ type: 'bigint', default: 0 })
  usageCount: number;

  @Column({ type: 'int', nullable: true })
  rateLimitPerHour: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  // Relations
  @ManyToOne(() => User, user => user.apiKeys)
  @JoinColumn({ name: 'ownerId' })
  user: User;
}

@Entity('revoked_tokens')
@Index(['subject_id', 'subject_type'])
@Index(['revoked_at'])
@Index(['expires_at'], { where: 'expires_at IS NOT NULL' })
@Index(['reason'])
export class RevokedToken {
  @Column({ type: 'text', primary: true })
  jti: string;

  @Column({ type: 'uuid', nullable: true })
  subjectId: string;

  @Column({ type: 'text' })
  subjectType: string;

  @Column({
    type: 'enum',
    enum: ['logout', 'security_breach', 'expired', 'admin_revoke', 'suspicious_activity'],
  })
  reason: string;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  revokedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt: Date;

  @Column({ type: 'uuid', nullable: true })
  revokedBy: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  // Relations
  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'revokedBy' })
  revoker: User;
}

@Entity('audit_logs')
@Index(['created_at'])
@Index(['actor_type', 'actor_id'])
@Index(['action'])
@Index(['target_type', 'target_id'])
@Index(['success'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: ['user', 'system', 'service', 'partner', 'api_key'],
  })
  actorType: string;

  @Column({ type: 'text', nullable: true })
  actorId: string;

  @Column({
    type: 'enum',
    enum: ['login', 'logout', 'create', 'update', 'delete', 'grant', 'revoke', 'rotate'],
  })
  action: string;

  @Column({ type: 'text', nullable: true })
  targetType: string;

  @Column({ type: 'text', nullable: true })
  targetId: string;

  @Column({ type: 'text', nullable: true })
  resourceType: string;

  @Column({ type: 'text', nullable: true })
  resourceId: string;

  @Column({ type: 'inet', nullable: true })
  ipAddress: string;

  @Column({ type: 'text', nullable: true })
  userAgent: string;

  @Column({ type: 'boolean', default: true })
  success: boolean;

  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  @Column({ type: 'jsonb', nullable: true })
  meta: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  // Relations
  @ManyToOne(() => User, user => user.auditLogs)
  @JoinColumn({ name: 'actorId' })
  user: User;
}

@Entity('security_policies')
@Index(['type'], { where: 'deleted_at IS NULL' })
@Index(['is_active'], { where: 'deleted_at IS NULL' })
export class SecurityPolicy {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text', unique: true })
  name: string;

  @Column({ type: 'text' })
  type: string;

  @Column({ type: 'jsonb' })
  config: Record<string, any>;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  // Relations
  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'createdBy' })
  creator: User;
}

@Entity('ip_access_control')
@Index(['ip_address'], { where: 'deleted_at IS NULL' })
@Index(['ip_range'], { where: 'deleted_at IS NULL' })
@Index(['type'], { where: 'deleted_at IS NULL' })
@Index(['is_active'], { where: 'deleted_at IS NULL' })
export class IpAccessControl {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'inet', nullable: true })
  ipAddress: string;

  @Column({ type: 'inet', nullable: true })
  ipRange: string;

  @Column({
    type: 'enum',
    enum: ['whitelist', 'blacklist'],
  })
  type: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  // Relations
  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'createdBy' })
  creator: User;
}

@Entity('user_sessions')
@Index(['user_id'], { where: 'deleted_at IS NULL' })
@Index(['session_token_hash'], { where: 'deleted_at IS NULL' })
@Index(['expires_at'], { where: 'deleted_at IS NULL' })
@Index(['last_accessed_at'], { where: 'deleted_at IS NULL' })
export class UserSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'text' })
  sessionTokenHash: string;

  @Column({ type: 'text', nullable: true })
  refreshTokenHash: string;

  @Column({ type: 'inet', nullable: true })
  ipAddress: string;

  @Column({ type: 'text', nullable: true })
  userAgent: string;

  @Column({ type: 'text', nullable: true })
  deviceFingerprint: string;

  @Column({ type: 'char', length: 2, nullable: true })
  countryCode: string;

  @Column({ type: 'text', nullable: true })
  city: string;

  @Column({ type: 'boolean', default: false })
  isMobile: boolean;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  lastAccessedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  // Relations
  @ManyToOne(() => User, user => user.sessions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;
}

@Entity('login_attempts')
@Index(['user_id'], { where: 'user_id IS NOT NULL' })
@Index(['email'], { where: 'email IS NOT NULL' })
@Index(['ip_address'])
@Index(['success'])
@Index(['created_at'])
@Index(['risk_score'])
export class LoginAttempt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: true })
  userId: string;

  @Column({ type: 'citext', nullable: true })
  email: string;

  @Column({ type: 'inet' })
  ipAddress: string;

  @Column({ type: 'text', nullable: true })
  userAgent: string;

  @Column({ type: 'boolean' })
  success: boolean;

  @Column({ type: 'text', nullable: true })
  failureReason: string;

  @Column({ type: 'boolean', default: false })
  mfaAttempted: boolean;

  @Column({ type: 'boolean', nullable: true })
  mfaSuccess: boolean;

  @Column({ type: 'char', length: 2, nullable: true })
  countryCode: string;

  @Column({ type: 'text', nullable: true })
  city: string;

  @Column({ type: 'int', default: 0 })
  riskScore: number;

  @CreateDateColumn()
  createdAt: Date;

  // Relations
  @ManyToOne(() => User, user => user.loginAttempts, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'userId' })
  user: User;
}