import { IsString, IsOptional, IsBoolean, IsDateString } from 'class-validator';

export class CreateAdminApiKeyDto {
  @IsString()
  adminId: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

export class UpdateAdminApiKeyDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

export class ListAdminApiKeysDto {
  page: number = 1;
  pageSize: number = 20;

  @IsString()
  adminId: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class RegenerateApiKeyDto {
  @IsString()
  adminId: string;

  @IsString()
  name: string;
}
