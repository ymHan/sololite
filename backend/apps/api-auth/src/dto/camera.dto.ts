import { IsString, IsOptional, IsUUID, IsEnum, MaxLength, IsInt, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum DeviceStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  REVOKED = 'revoked',
  MAINTENANCE = 'maintenance',
}

export class CreateCameraDto {
  @ApiProperty({ description: 'Partner ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  partnerId: string;

  @ApiProperty({ description: 'Camera key', example: 'CAM-001-ABC123' })
  @IsString()
  @MaxLength(100, { message: 'Camera key must not exceed 100 characters' })
  cameraKey: string;

  @ApiPropertyOptional({ description: 'Camera model', example: 'IP-CAM-2000' })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Model must not exceed 100 characters' })
  model?: string;

  @ApiPropertyOptional({ description: 'Serial number', example: 'SN123456789' })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Serial number must not exceed 100 characters' })
  serialNumber?: string;

  @ApiPropertyOptional({ description: 'Firmware version', example: 'v1.2.3' })
  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'Firmware version must not exceed 50 characters' })
  firmwareVersion?: string;

  @ApiPropertyOptional({ description: 'Note', example: 'Main entrance camera' })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Note must not exceed 500 characters' })
  note?: string;

  @ApiPropertyOptional({
    description: 'Metadata',
    example: { location: 'entrance', resolution: '1080p' },
  })
  @IsOptional()
  metadata?: Record<string, any>;
}

export class UpdateCameraDto {
  @ApiProperty({ description: 'Camera ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  id: string;

  @ApiPropertyOptional({ description: 'Camera model', example: 'IP-CAM-2000' })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Model must not exceed 100 characters' })
  model?: string;

  @ApiPropertyOptional({ description: 'Serial number', example: 'SN123456789' })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Serial number must not exceed 100 characters' })
  serialNumber?: string;

  @ApiPropertyOptional({ description: 'Firmware version', example: 'v1.2.3' })
  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'Firmware version must not exceed 50 characters' })
  firmwareVersion?: string;

  @ApiPropertyOptional({ description: 'Device status', enum: DeviceStatus })
  @IsOptional()
  @IsEnum(DeviceStatus)
  status?: DeviceStatus;

  @ApiPropertyOptional({ description: 'Note', example: 'Main entrance camera' })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Note must not exceed 500 characters' })
  note?: string;

  @ApiPropertyOptional({
    description: 'Metadata',
    example: { location: 'entrance', resolution: '1080p' },
  })
  @IsOptional()
  metadata?: Record<string, any>;
}

export class CameraListDto {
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

  @ApiPropertyOptional({ description: 'Search term', example: 'camera' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Partner ID filter',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsUUID()
  partnerId?: string;

  @ApiPropertyOptional({ description: 'Status filter', enum: DeviceStatus })
  @IsOptional()
  @IsEnum(DeviceStatus)
  status?: DeviceStatus;
}

export enum CredentialStatus {
  ACTIVE = 'active',
  ROTATING = 'rotating',
  REVOKED = 'revoked',
  EXPIRED = 'expired',
}

export class CreateCameraCredentialDto {
  @ApiProperty({ description: 'Camera ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  cameraId: string;

  @ApiProperty({ description: 'Username', example: 'admin' })
  @IsString()
  @MaxLength(100, { message: 'Username must not exceed 100 characters' })
  username: string;

  @ApiProperty({ description: 'Password', example: 'SecurePassword123!' })
  @IsString()
  password: string;

  @ApiPropertyOptional({ description: 'Active until', example: '2024-12-31T23:59:59Z' })
  @IsOptional()
  @IsString()
  activeUntil?: string;
}

export class UpdateCameraCredentialDto {
  @ApiProperty({ description: 'Credential ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  id: string;

  @ApiPropertyOptional({ description: 'Username', example: 'admin' })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Username must not exceed 100 characters' })
  username?: string;

  @ApiPropertyOptional({ description: 'Password', example: 'SecurePassword123!' })
  @IsOptional()
  @IsString()
  password?: string;

  @ApiPropertyOptional({ description: 'Credential status', enum: CredentialStatus })
  @IsOptional()
  @IsEnum(CredentialStatus)
  status?: CredentialStatus;

  @ApiPropertyOptional({ description: 'Active until', example: '2024-12-31T23:59:59Z' })
  @IsOptional()
  @IsString()
  activeUntil?: string;
}

export class CameraCredentialListDto {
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

  @ApiPropertyOptional({
    description: 'Camera ID filter',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsUUID()
  cameraId?: string;

  @ApiPropertyOptional({ description: 'Status filter', enum: CredentialStatus })
  @IsOptional()
  @IsEnum(CredentialStatus)
  status?: CredentialStatus;
}
