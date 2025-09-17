// Mock 엔티티들 - 실제로는 @libs/entities/auth-service에서 import해야 함
export class UserSession {
  id: string;
  userId: string;
  sessionTokenHash: string;
  refreshTokenHash: string;
  ipAddress: string;
  userAgent: string;
  deviceFingerprint: string;
  countryCode: string;
  city: string;
  isMobile: boolean;
  expiresAt: Date;
  lastAccessedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date;
}

export class LoginAttempt {
  id: string;
  userId: string;
  email: string;
  ipAddress: string;
  userAgent: string;
  success: boolean;
  failureReason: string;
  mfaAttempted: boolean;
  mfaSuccess: boolean;
  countryCode: string;
  city: string;
  riskScore: number;
  createdAt: Date;
}

export class SecurityPolicy {
  id: string;
  name: string;
  type: string;
  config: Record<string, any>;
  isActive: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date;
}

export class IpAccessControl {
  id: string;
  name: string;
  ipAddress: string;
  ipRange: string;
  type: string;
  isActive: boolean;
  description: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date;
}
