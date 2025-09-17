import { IsEmail, IsString, IsOptional, IsEnum, IsBoolean, MinLength, IsDateString, IsNumber, IsUUID } from 'class-validator';

export enum AdminStatus {
  ACTIVE = 'active',
  LOCKED = 'locked',
  SUSPENDED = 'suspended',
  PENDING = 'pending',
  EXPIRED = 'expired',
}

export class CreateAdminDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(2)
  displayName: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsOptional()
  @IsEnum(AdminStatus)
  status?: AdminStatus;

  @IsOptional()
  @IsBoolean()
  isSuperAdmin?: boolean;

  @IsOptional()
  @IsString()
  mfaSecret?: string;

  @IsOptional()
  @IsDateString()
  passwordExpiresAt?: string;

  @IsOptional()
  @IsUUID()
  createdById?: string;
}

export class UpdateAdminDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  displayName?: string;

  @IsOptional()
  @IsEnum(AdminStatus)
  status?: AdminStatus;

  @IsOptional()
  @IsBoolean()
  isSuperAdmin?: boolean;

  @IsOptional()
  @IsString()
  mfaSecret?: string;

  @IsOptional()
  @IsBoolean()
  mfaEnabled?: boolean;

  @IsOptional()
  @IsDateString()
  passwordExpiresAt?: string;

  @IsOptional()
  @IsDateString()
  lockedUntil?: string;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(8)
  currentPassword: string;

  @IsString()
  @MinLength(8)
  newPassword: string;
}

export class ResetPasswordDto {
  @IsString()
  @MinLength(8)
  newPassword: string;

  @IsString()
  resetToken: string;
}

export class ListAdminsDto {
  page: number = 1;
  pageSize: number = 20;
  
  @IsOptional()
  @IsEnum(AdminStatus)
  status?: AdminStatus;

  @IsOptional()
  @IsBoolean()
  isSuperAdmin?: boolean;

  @IsOptional()
  @IsString()
  search?: string;
}

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;

  @IsOptional()
  @IsString()
  mfaCode?: string;

  @IsOptional()
  @IsString()
  ipAddress?: string;

  @IsOptional()
  @IsString()
  userAgent?: string;

  @IsOptional()
  @IsString()
  deviceFingerprint?: string;
}

export class ApproveAdminDto {
  @IsUUID()
  adminId: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class LockAdminDto {
  @IsUUID()
  adminId: string;

  @IsOptional()
  @IsNumber()
  durationMinutes?: number;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class UnlockAdminDto {
  @IsUUID()
  adminId: string;

  @IsOptional()
  @IsString()
  reason?: string;
}
