import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsUUID,
  IsInt,
  MinLength,
  IsArray,
} from 'class-validator';

/**
 * 역할 생성 DTO
 */
export class CreateRoleDto {
  @ApiProperty({
    description: '역할 코드 (예: SUPER_ADMIN, ADMIN)',
    example: 'CAMERA_MANAGER',
    minLength: 1,
  })
  @IsString()
  @MinLength(1)
  code: string;

  @ApiProperty({
    description: '역할 이름',
    example: '카메라 관리자',
  })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty({
    description: '역할 설명',
    example: '카메라 장치 및 펌웨어를 관리할 수 있는 역할',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: '시스템 기본 역할 여부',
    example: false,
    required: false,
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  isSystem?: boolean;

  @ApiProperty({
    description: '역할 레벨 (높을수록 강력한 권한)',
    example: 50,
    required: false,
    default: 0,
  })
  @IsInt()
  @IsOptional()
  level?: number;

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
 * 역할 수정 DTO
 */
export class UpdateRoleDto {
  @ApiProperty({
    description: '역할 이름',
    example: '카메라 관리자',
    required: false,
  })
  @IsString()
  @MinLength(1)
  @IsOptional()
  name?: string;

  @ApiProperty({
    description: '역할 설명',
    example: '카메라 장치 및 펌웨어를 관리할 수 있는 역할',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: '역할 레벨',
    example: 50,
    required: false,
  })
  @IsInt()
  @IsOptional()
  level?: number;
}

/**
 * 역할 목록 조회 DTO
 */
export class ListRolesDto {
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
    example: 'admin',
    required: false,
  })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiProperty({
    description: '시스템 역할만 조회',
    example: false,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isSystem?: boolean;
}

/**
 * 역할에 권한 추가 DTO
 */
export class AddPermissionsToRoleDto {
  @ApiProperty({
    description: '추가할 권한 ID 목록',
    example: ['123e4567-e89b-12d3-a456-426614174000'],
    type: [String],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  permissionIds: string[];

  @ApiProperty({
    description: '부여자 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  grantedBy?: string;
}

/**
 * 관리자에 역할 할당 DTO
 */
export class AssignRolesToAdminDto {
  @ApiProperty({
    description: '할당할 역할 ID 목록',
    example: ['123e4567-e89b-12d3-a456-426614174000'],
    type: [String],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  roleIds: string[];

  @ApiProperty({
    description: '할당자 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  assignedBy?: string;
}
