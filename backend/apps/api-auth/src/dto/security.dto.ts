import {
  IsString,
  IsOptional,
  IsBoolean,
  IsUUID,
  MaxLength,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSecurityPolicyDto {
  @ApiProperty({ description: 'Policy name', example: 'Default Password Policy' })
  @IsString()
  @MaxLength(100, { message: 'Policy name must not exceed 100 characters' })
  name: string;

  @ApiProperty({ description: 'Policy type', example: 'password' })
  @IsString()
  @MaxLength(50, { message: 'Policy type must not exceed 50 characters' })
  type: string;

  @ApiProperty({
    description: 'Policy configuration',
    example: { min_length: 8, require_uppercase: true },
  })
  config: Record<string, any>;
}

export class UpdateSecurityPolicyDto {
  @ApiProperty({ description: 'Policy ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  id: string;

  @ApiPropertyOptional({ description: 'Policy name', example: 'Default Password Policy' })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Policy name must not exceed 100 characters' })
  name?: string;

  @ApiPropertyOptional({
    description: 'Policy configuration',
    example: { min_length: 8, require_uppercase: true },
  })
  @IsOptional()
  config?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Is active', example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class SecurityPolicyListDto {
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

  @ApiPropertyOptional({ description: 'Policy type filter', example: 'password' })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ description: 'Active filter', example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ValidatePasswordDto {
  @ApiProperty({ description: 'Password to validate', example: 'SecurePassword123!' })
  @IsString()
  password: string;

  @ApiPropertyOptional({ description: 'Policy name', example: 'Default Password Policy' })
  @IsOptional()
  @IsString()
  policyName?: string;
}

export class CreateIpAccessControlDto {
  @ApiProperty({ description: 'Rule name', example: 'Office Network' })
  @IsString()
  @MaxLength(100, { message: 'Rule name must not exceed 100 characters' })
  name: string;

  @ApiPropertyOptional({ description: 'IP address', example: '192.168.1.1' })
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @ApiPropertyOptional({ description: 'IP range (CIDR)', example: '192.168.1.0/24' })
  @IsOptional()
  @IsString()
  ipRange?: string;

  @ApiProperty({ description: 'Access type', example: 'whitelist' })
  @IsString()
  type: string;

  @ApiPropertyOptional({ description: 'Description', example: 'Allow office network access' })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Description must not exceed 500 characters' })
  description?: string;
}

export class UpdateIpAccessControlDto {
  @ApiProperty({ description: 'Rule ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  id: string;

  @ApiPropertyOptional({ description: 'Rule name', example: 'Office Network' })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Rule name must not exceed 100 characters' })
  name?: string;

  @ApiPropertyOptional({ description: 'IP address', example: '192.168.1.1' })
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @ApiPropertyOptional({ description: 'IP range (CIDR)', example: '192.168.1.0/24' })
  @IsOptional()
  @IsString()
  ipRange?: string;

  @ApiPropertyOptional({ description: 'Access type', example: 'whitelist' })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ description: 'Is active', example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Description', example: 'Allow office network access' })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Description must not exceed 500 characters' })
  description?: string;
}

export class IpAccessControlListDto {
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

  @ApiPropertyOptional({ description: 'Access type filter', example: 'whitelist' })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ description: 'Active filter', example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CheckIpAccessDto {
  @ApiProperty({ description: 'IP address to check', example: '192.168.1.1' })
  @IsString()
  ipAddress: string;
}
