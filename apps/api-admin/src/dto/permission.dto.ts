import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsUUID, MinLength } from 'class-validator';

/**
 * 권한 생성 DTO
 */
export class CreatePermissionDto {
  @ApiProperty({
    description: '권한 코드 (예: camera:read, partner:write)',
    example: 'camera:read',
    minLength: 1,
  })
  @IsString()
  @MinLength(1)
  code: string;

  @ApiProperty({
    description: '권한 이름',
    example: '카메라 조회',
  })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty({
    description: '권한 설명',
    example: '카메라 정보를 조회할 수 있는 권한',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: '리소스 (예: camera, partner, user)',
    example: 'camera',
    required: false,
  })
  @IsString()
  @IsOptional()
  resource?: string;

  @ApiProperty({
    description: '액션 (예: read, write, delete)',
    example: 'read',
    required: false,
  })
  @IsString()
  @IsOptional()
  action?: string;

  @ApiProperty({
    description: '시스템 기본 권한 여부',
    example: false,
    required: false,
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  isSystem?: boolean;

  @ApiProperty({
    description: '생성자 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  createdBy?: string;
}

/**
 * 권한 수정 DTO
 */
export class UpdatePermissionDto {
  @ApiProperty({
    description: '권한 이름',
    example: '카메라 조회',
    required: false,
  })
  @IsString()
  @MinLength(1)
  @IsOptional()
  name?: string;

  @ApiProperty({
    description: '권한 설명',
    example: '카메라 정보를 조회할 수 있는 권한',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: '리소스',
    example: 'camera',
    required: false,
  })
  @IsString()
  @IsOptional()
  resource?: string;

  @ApiProperty({
    description: '액션',
    example: 'read',
    required: false,
  })
  @IsString()
  @IsOptional()
  action?: string;
}

/**
 * 권한 목록 조회 DTO
 */
export class ListPermissionsDto {
  @ApiProperty({
    description: '페이지 번호',
    example: 1,
    required: false,
    default: 1,
  })
  @IsOptional()
  page?: number;

  @ApiProperty({
    description: '페이지당 개수',
    example: 20,
    required: false,
    default: 20,
  })
  @IsOptional()
  limit?: number;

  @ApiProperty({
    description: '검색어 (code, name, description 검색)',
    example: 'camera',
    required: false,
  })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiProperty({
    description: '리소스 필터',
    example: 'camera',
    required: false,
  })
  @IsString()
  @IsOptional()
  resource?: string;

  @ApiProperty({
    description: '액션 필터',
    example: 'read',
    required: false,
  })
  @IsString()
  @IsOptional()
  action?: string;

  @ApiProperty({
    description: '시스템 권한만 조회',
    example: false,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isSystem?: boolean;
}
