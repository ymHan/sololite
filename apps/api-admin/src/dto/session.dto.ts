import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsBoolean, IsUUID } from 'class-validator';

/**
 * 세션 목록 조회 DTO
 */
export class ListSessionsDto {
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
    description: '관리자 ID 필터',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  adminId?: string;

  @ApiProperty({
    description: '활성 세션만 조회',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

/**
 * 로그인 시도 목록 조회 DTO
 */
export class ListLoginAttemptsDto {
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
    description: '이메일 필터',
    required: false,
  })
  @IsOptional()
  email?: string;

  @ApiProperty({
    description: '관리자 ID 필터',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  adminId?: string;

  @ApiProperty({
    description: '성공 여부 필터',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  success?: boolean;
}
