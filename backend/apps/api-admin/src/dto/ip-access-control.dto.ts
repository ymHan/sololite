import { IsString, IsOptional, IsEnum, IsDateString, IsBoolean } from 'class-validator';

export enum AccessType {
  WHITELIST = 'whitelist',
  BLACKLIST = 'blacklist',
}

export class CreateIpAccessControlDto {
  @IsString()
  ipAddress: string;

  @IsOptional()
  @IsString()
  ipRange?: string;

  @IsEnum(AccessType)
  accessType: AccessType;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateIpAccessControlDto {
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @IsOptional()
  @IsString()
  ipRange?: string;

  @IsOptional()
  @IsEnum(AccessType)
  accessType?: AccessType;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListIpAccessControlDto {
  page: number = 1;
  pageSize: number = 20;

  @IsOptional()
  @IsEnum(AccessType)
  accessType?: AccessType;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  search?: string;
}

export class CheckIpAccessDto {
  @IsString()
  ipAddress: string;
}
