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

export class CreatePermissionDto {
  @ApiProperty({ description: 'Permission code', example: 'user.create' })
  @IsString()
  @MaxLength(100, { message: 'Permission code must not exceed 100 characters' })
  code: string;

  @ApiProperty({ description: 'Permission name', example: 'Create User' })
  @IsString()
  @MaxLength(100, { message: 'Permission name must not exceed 100 characters' })
  name: string;

  @ApiPropertyOptional({
    description: 'Permission description',
    example: 'Create new user accounts',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Description must not exceed 500 characters' })
  description?: string;

  @ApiProperty({ description: 'Permission category', example: 'user' })
  @IsString()
  @MaxLength(50, { message: 'Category must not exceed 50 characters' })
  category: string;

  @ApiPropertyOptional({ description: 'Is system permission', example: false })
  @IsOptional()
  @IsBoolean()
  isSystemPermission?: boolean;
}

export class UpdatePermissionDto {
  @ApiProperty({ description: 'Permission ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  id: string;

  @ApiPropertyOptional({ description: 'Permission name', example: 'Create User' })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Permission name must not exceed 100 characters' })
  name?: string;

  @ApiPropertyOptional({
    description: 'Permission description',
    example: 'Create new user accounts',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Description must not exceed 500 characters' })
  description?: string;

  @ApiPropertyOptional({ description: 'Permission category', example: 'user' })
  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'Category must not exceed 50 characters' })
  category?: string;
}

export class PermissionListDto {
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

  @ApiPropertyOptional({ description: 'Search term', example: 'user' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Category filter', example: 'user' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: 'System permission filter', example: false })
  @IsOptional()
  @IsBoolean()
  isSystemPermission?: boolean;
}
