import { IsString, IsOptional, IsBoolean, IsDateString } from 'class-validator';

export class CreateAdminLoginAttemptDto {
  @IsOptional()
  @IsString()
  adminId?: string;

  @IsString()
  email: string;

  @IsBoolean()
  success: boolean;

  @IsOptional()
  @IsString()
  ipAddress?: string;

  @IsOptional()
  @IsString()
  userAgent?: string;

  @IsOptional()
  @IsString()
  errorCode?: string;
}

export class ListAdminLoginAttemptsDto {
  page: number = 1;
  pageSize: number = 20;

  @IsOptional()
  @IsString()
  adminId?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsBoolean()
  success?: boolean;

  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @IsOptional()
  @IsDateString()
  toDate?: string;
}
