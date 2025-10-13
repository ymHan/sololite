import { IsString, IsEmail, IsOptional, IsArray, IsEnum, IsNumber } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  phone?: string;
}

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}

export class RefreshTokenDto {
  @IsString()
  refreshToken: string;
}

export class LogoutDto {
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class CreateApiKeyDto {
  @IsEnum(['SYSTEM', 'ADMIN', 'USER', 'PARTNER'])
  ownerType: 'SYSTEM' | 'ADMIN' | 'USER' | 'PARTNER';

  @IsOptional()
  @IsString()
  ownerId?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  scopes?: string[];

  @IsOptional()
  @IsString()
  expiresAt?: string;

  @IsOptional()
  @IsNumber()
  rateLimitPerHour?: number;
}

export class GetApiKeysQueryDto {
  @IsOptional()
  @IsString()
  ownerType?: string;

  @IsOptional()
  @IsString()
  ownerId?: string;

  @IsOptional()
  isActive?: boolean;

  @IsOptional()
  page?: string;

  @IsOptional()
  limit?: string;
}

export class ValidateApiKeyDto {
  @IsString()
  apiKey: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requiredScopes?: string[];
}

export class ValidatePartnerApiKeyDto {
  @IsString()
  apiKey: string;
}

export class CreatePartnerApiKeyDto {
  @IsString()
  name: string;

  @IsArray()
  @IsString({ each: true })
  scopes: string[];
}

export class UpdateApiKeyDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  scopes?: string[];

  @IsOptional()
  @IsNumber()
  rateLimitPerHour?: number;
}

export class GetApiKeyStatsQueryDto {
  @IsOptional()
  @IsString()
  ownerType?: string;

  @IsOptional()
  @IsString()
  ownerId?: string;

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;

  @IsOptional()
  includeInactive?: string;
}

export class GetApiKeyUsageQueryDto {
  @IsOptional()
  @IsString()
  keyId?: string;

  @IsOptional()
  @IsString()
  ownerType?: string;

  @IsOptional()
  @IsString()
  ownerId?: string;

  @IsOptional()
  @IsString()
  days?: string;

  @IsOptional()
  @IsString()
  limit?: string;

  @IsOptional()
  @IsString()
  offset?: string;
}

export class GetApiKeyUsageTrendsQueryDto {
  @IsOptional()
  @IsString()
  days?: string;

  @IsOptional()
  @IsString()
  keyId?: string;
}

export class GetApiKeyAlertsQueryDto {
  @IsOptional()
  @IsString()
  severity?: string;
}

export class GetApiKeyPerformanceQueryDto {
  @IsOptional()
  @IsString()
  timeWindow?: string;
}
