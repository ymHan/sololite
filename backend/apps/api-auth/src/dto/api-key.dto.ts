import {
  IsString,
  IsOptional,
  IsBoolean,
  IsUUID,
  IsArray,
  IsInt,
  Min,
  Max,
  MaxLength,
  IsEnum,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum OwnerType {
  USER = 'user',
  SYSTEM = 'system',
  SERVICE = 'service',
  PARTNER = 'partner',
}

export class CreateApiKeyDto {
  @ApiProperty({ description: 'Owner type', enum: OwnerType })
  @IsEnum(OwnerType)
  ownerType: OwnerType;

  @ApiPropertyOptional({ description: 'Owner ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsOptional()
  @IsUUID()
  ownerId?: string;

  @ApiProperty({ description: 'API key name', example: 'My API Key' })
  @IsString()
  @MaxLength(100, { message: 'API key name must not exceed 100 characters' })
  name: string;

  @ApiPropertyOptional({ description: 'Scopes', example: ['read', 'write'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  scopes?: string[];

  @ApiPropertyOptional({ description: 'Expires at', example: '2024-12-31T23:59:59Z' })
  @IsOptional()
  @IsString()
  expiresAt?: string;

  @ApiPropertyOptional({ description: 'Rate limit per hour', example: 1000, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  rateLimitPerHour?: number;
}

export class UpdateApiKeyDto {
  @ApiProperty({ description: 'API key ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  id: string;

  @ApiPropertyOptional({ description: 'API key name', example: 'My API Key' })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'API key name must not exceed 100 characters' })
  name?: string;

  @ApiPropertyOptional({ description: 'Scopes', example: ['read', 'write'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  scopes?: string[];

  @ApiPropertyOptional({ description: 'Is active', example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Expires at', example: '2024-12-31T23:59:59Z' })
  @IsOptional()
  @IsString()
  expiresAt?: string;

  @ApiPropertyOptional({ description: 'Rate limit per hour', example: 1000, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  rateLimitPerHour?: number;
}

export class ApiKeyListDto {
  @ApiPropertyOptional({ description: 'Page number', example: 1, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page', example: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({ description: 'Owner type filter', enum: OwnerType })
  @IsOptional()
  @IsEnum(OwnerType)
  ownerType?: OwnerType;

  @ApiPropertyOptional({
    description: 'Owner ID filter',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsUUID()
  ownerId?: string;

  @ApiPropertyOptional({ description: 'Active filter', example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ValidateApiKeyDto {
  @ApiProperty({ description: 'Key ID', example: 'ak_1234567890abcdef' })
  @IsString()
  keyId: string;

  @ApiProperty({ description: 'Key secret', example: 'sk_abcdef1234567890' })
  @IsString()
  keySecret: string;

  @ApiPropertyOptional({ description: 'IP address', example: '192.168.1.1' })
  @IsOptional()
  @IsString()
  ipAddress?: string;
}
