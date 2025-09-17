// 임시 Mock 엔티티 - 실제로는 @libs/entities/auth-service에서 import해야 함
export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  LOCKED = 'locked',
  SUSPENDED = 'suspended',
  PENDING = 'pending',
}

export class User {
  id: string;
  partnerId: string;
  email: string;
  phone: string;
  passwordHash: string;
  passwordAlgo: string;
  mfaSecret: string;
  mfaEnabled: boolean;
  status: UserStatus;
  displayName: string;
  isSystem: boolean;
  failedLoginAttempts: number;
  lockedUntil: Date;
  passwordChangedAt: Date;
  passwordExpiresAt: Date;
  lastLoginAt: Date;
  lastLoginIp: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date;
  userRoles: any[];
  sessions: any[];
  loginAttempts: any[];
  apiKeys: any[];
  auditLogs: any[];
}
