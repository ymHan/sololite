import { IsString, IsOptional, IsDateString } from 'class-validator';

export class CreateAdminSessionDto {
  @IsString()
  adminId: string;

  @IsOptional()
  @IsString()
  userAgent?: string;

  @IsOptional()
  @IsString()
  ipAddress?: string;

  @IsOptional()
  @IsString()
  deviceFingerprint?: string;
}

export class UpdateAdminSessionDto {
  @IsOptional()
  @IsDateString()
  lastSeenAt?: string;

  @IsOptional()
  @IsString()
  userAgent?: string;

  @IsOptional()
  @IsString()
  ipAddress?: string;
}

export class ListAdminSessionsDto {
  page: number = 1;
  pageSize: number = 20;

  @IsString()
  adminId: string;

  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @IsOptional()
  @IsDateString()
  toDate?: string;
}

export class TerminateSessionDto {
  @IsString()
  sessionId: string;
}

export class TerminateAllSessionsDto {
  @IsString()
  adminId: string;
}
