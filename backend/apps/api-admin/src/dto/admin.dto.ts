import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsUUID,
  IsEmail,
  MinLength,
  IsEnum,
} from 'class-validator';

/**
 * 관리자 상태 Enum
 */
export enum AdminStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  LOCKED = 'locked',
  SUSPENDED = 'suspended',
  PENDING = 'pending',
}

/**
 * 관리자 생성 DTO (RBAC)
 */
export class CreateAdminDto {
  @ApiProperty({
    description: '이메일 (로그인 ID)',
    example: 'admin@example.com',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: '비밀번호',
    example: 'SecurePassword123!',
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({
    description: '관리자 이름',
    example: '홍길동',
  })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty({
    description: '전화번호',
    example: '010-1234-5678',
    required: false,
  })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({
    description: '계정 상태',
    enum: AdminStatus,
    example: AdminStatus.ACTIVE,
    required: false,
    default: AdminStatus.ACTIVE,
  })
  @IsEnum(AdminStatus)
  @IsOptional()
  status?: AdminStatus;

  @ApiProperty({
    description: '생성자 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  createdBy?: string;

  @ApiProperty({
    description: '메모',
    required: false,
  })
  @IsString()
  @IsOptional()
  notes?: string;
}

/**
 * 관리자 수정 DTO
 */
export class UpdateAdminDto {
  @ApiProperty({
    description: '관리자 이름',
    example: '홍길동',
    required: false,
  })
  @IsString()
  @MinLength(1)
  @IsOptional()
  name?: string;

  @ApiProperty({
    description: '전화번호',
    example: '010-1234-5678',
    required: false,
  })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({
    description: '계정 상태',
    enum: AdminStatus,
    required: false,
  })
  @IsEnum(AdminStatus)
  @IsOptional()
  status?: AdminStatus;

  @ApiProperty({
    description: '비밀번호 변경 강제',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  mustChangePassword?: boolean;

  @ApiProperty({
    description: '메모',
    required: false,
  })
  @IsString()
  @IsOptional()
  notes?: string;
}

/**
 * 관리자 목록 조회 DTO
 */
export class ListAdminsDto {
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
    description: '검색어 (이름, 이메일 검색)',
    example: 'hong',
    required: false,
  })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiProperty({
    description: '상태 필터',
    enum: AdminStatus,
    required: false,
  })
  @IsEnum(AdminStatus)
  @IsOptional()
  status?: AdminStatus;
}
